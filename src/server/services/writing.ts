/**
 * Writing Lab: the learner writes, asks for a check, fixes the problems on their own, and only
 * then submits. The point is to learn to recognise and correct errors, not to receive a
 * rewritten text.
 *
 *  1. check  — LanguageTool (always, when configured) + the AI review (first check only, when an
 *              AI provider is configured). The learner sees WHERE each problem is, its category
 *              and a hint; corrections stay on the server.
 *  2. revise — the learner edits and checks again; problems that disappear count as self-corrected.
 *              A single correction can be revealed on request (it then no longer counts as such).
 *  3. submit — final check and review: per-criterion scores, remaining errors with corrections and
 *              explanations, the model answer. Results feed the learner model.
 *
 * Without an AI provider the review is honest about what it cannot judge (task, coherence,
 * register): those criteria are reported as "not assessed" and the score uses only measurable
 * criteria (accuracy, length, lexical variety, connectors).
 */
import { createHash } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import type { Cefr, WritingIssue, WritingReview } from "@/server/db/schema";
import { AiError, getTutorProvider, type TutorProvider } from "@/server/ai";
import { checkGrammar, grammarCheckerConfigured, GrammarCheckError, CATEGORY_LABELS, type GrammarIssue, type WritingErrorCategory } from "@/server/language/grammar";
import { textMetrics, type TextMetrics } from "@/server/language/text-metrics";
import { cefrIndex } from "@/content/cefr";
import { CEFR_LEVELS } from "@/content/types";
import { LearningError, getEnrollment, getLanguage } from "./learning";
import { syncCourseLevel } from "./level";
import { trackWords } from "./word-tracking";
import { addActivity, recordError, updateSkill, recordEvidence, EVIDENCE_WEIGHT, updateTopics } from "./learner-model";
import { readingFit, type ReadingFit } from "./reading";
import { hasAiBudget, recordAiUsage } from "./ai-usage";

type User = typeof s.users.$inferSelect;
type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

export const MAX_TEXT = 6000;
export const MAX_CHECKS = 8;
export const XP_WRITING = 15;

const CATEGORIES = ["grammar", "lexical", "syntax", "spelling", "punctuation", "register", "coherence", "style"] as const satisfies readonly WritingErrorCategory[];

/** Italian hints for LanguageTool issues: they point at the problem without giving the fix. */
const CATEGORY_HINT: Record<WritingErrorCategory, string> = {
  grammar: "C'è un problema grammaticale: controlla accordi, forme verbali, casi o articoli.",
  lexical: "La parola scelta non sembra quella giusta in questo contesto.",
  syntax: "Controlla l'ordine delle parole o la struttura della frase.",
  spelling: "Controlla come si scrive questa parola.",
  punctuation: "Controlla la punteggiatura o gli spazi in questo punto.",
  register: "Il registro non è adatto: pensa a chi stai scrivendo.",
  coherence: "Il collegamento con il resto del testo non è chiaro.",
  style: "Si può dire in modo più chiaro o meno ripetitivo.",
};

/** What counts as one error when computing accuracy (spelling slips weigh less than grammar). */
const WEIGHT: Record<WritingErrorCategory, number> = { grammar: 1, lexical: 1, syntax: 1, register: 0.75, coherence: 0.75, spelling: 0.5, punctuation: 0.25, style: 0.25 };

const ERROR_TYPE: Record<WritingErrorCategory, s.ErrorType> = {
  grammar: "grammar",
  lexical: "lexical",
  syntax: "syntax",
  spelling: "spelling",
  punctuation: "punctuation",
  register: "register",
  coherence: "coherence",
  style: "naturalness",
};

/* ───────────── AI review ───────────── */

const aiIssueSchema = z.object({
  fragment: z.string().describe("The problematic fragment, copied EXACTLY from the learner's text (character by character, shortest span that shows the problem)."),
  category: z.enum(CATEGORIES),
  hint: z.string().describe("Italian. Helps the learner find the fix by themselves: name the area or ask a guiding question. NEVER give the correct form."),
  explanation: z.string().describe("Italian. What is wrong and why, naming the rule or mechanism."),
  correction: z.string().describe("The corrected fragment (same span)."),
});
const criterionSchema = z.object({ score: z.number().int().describe("0-5, against the expectations of the task's CEFR level"), comment: z.string().describe("Italian, one or two sentences") });

export const checkReviewSchema = z.object({
  issues: z.array(aiIssueSchema).describe("Real errors NOT already in the automatic checker's list. Empty if none."),
});
export const finalReviewSchema = z.object({
  issues: z.array(aiIssueSchema).describe("Every real error still in the text, including those of the automatic checker's list that are real."),
  criteria: z.object({ task: criterionSchema, coherence: criterionSchema, vocabulary: criterionSchema, grammar: criterionSchema, register: criterionSchema }),
  pointsCovered: z.array(z.object({ point: z.string(), covered: z.boolean() })).describe("One entry per content point of the task, in the given order."),
  strengths: z.array(z.string()).describe("Italian, 1-3 concrete strengths."),
  priorities: z.array(z.string()).describe("Italian, 1-3 concrete things to work on next, most important first."),
  levelShown: z.enum(CEFR_LEVELS.filter((l) => l !== "A0") as [Exclude<Cefr, "A0">, ...Exclude<Cefr, "A0">[]]).describe("CEFR level this text demonstrates (an estimate)."),
});

function reviewSystemPrompt(ctx: { language: string; level: Cefr; task: s.WritingTaskRow["data"] }, final: boolean): string {
  const t = ctx.task;
  return [
    `You are an experienced ${ctx.language} writing teacher and CEFR examiner reviewing a text written by an Italian-speaking learner (estimated level ${ctx.level}).`,
    `Task (CEFR ${t.cefr}, genre ${t.genre}, register ${t.register}, ${t.words.min}-${t.words.max} words): ${t.prompt}`,
    t.points.length ? `Content points the text must cover: ${t.points.map((p, i) => `(${i + 1}) ${p}`).join(" ")}` : "",
    t.sourceText ? `Source text the task refers to:\n${t.sourceText}` : "",
    "",
    "Rules:",
    "- Report only real errors. Correct regional variants, and acceptable choices a native speaker could make, are not errors. Never invent errors.",
    "- Categories: grammar (agreement, verb forms, tense/mood, case, articles), lexical (wrong or unidiomatic word, false friend, collocation), syntax (word order, sentence structure), spelling, punctuation, register (inappropriate formality for this task), coherence (unclear link between ideas, missing or wrong connector, contradiction), style (repetition, clumsy but correct).",
    "- Quote each fragment exactly as written by the learner, so it can be found in the text.",
    "- Hints must teach: they guide the learner to the fix without revealing it.",
    final
      ? `- Score each criterion 0-5 against what the task's level (${t.cefr}) requires: 5 = fully meets it, 3 = adequate with clear weaknesses, 1 = far below. task = content points and genre conventions; coherence = organisation and linking; vocabulary = range and precision; grammar = range and accuracy; register = appropriateness to reader and purpose. Comments in Italian.`
      : "- This is a first check while the learner is still revising: list only errors, no scores.",
    "- Never claim to issue an official certification.",
  ]
    .filter((l) => l !== "")
    .join("\n");
}

/* ───────────── Issues ───────────── */

function issueId(source: string, rule: string, fragment: string, occurrence: number): string {
  return createHash("sha1").update(`${source}|${rule}|${fragment}|${occurrence}`).digest("hex").slice(0, 12);
}

/** Merges LanguageTool issues and AI issues: an AI issue on the same span enriches the LanguageTool one. */
export function mergeIssues(text: string, lt: GrammarIssue[], ai: z.infer<typeof aiIssueSchema>[]): WritingIssue[] {
  const seen = new Map<string, number>();
  const out: WritingIssue[] = lt.map((g) => {
    const k = `lt|${g.ruleId}|${g.fragment}`;
    const occ = seen.get(k) ?? 0;
    seen.set(k, occ + 1);
    return {
      id: issueId("lt", g.ruleId, g.fragment, occ),
      offset: g.offset,
      length: g.length,
      fragment: g.fragment,
      category: g.category,
      source: "languagetool",
      ruleId: g.ruleId,
      hint: CATEGORY_HINT[g.category],
      message: g.message,
      explanation: null,
      correction: g.replacements[0] ?? null,
      revealed: false,
    };
  });
  const used: [number, number][] = out.map((i) => [i.offset, i.offset + i.length]);
  for (const a of ai) {
    if (!a.fragment.trim()) continue;
    // first occurrence not already taken by another AI issue with the same fragment
    let pos = text.indexOf(a.fragment);
    while (pos >= 0 && out.some((i) => i.source === "ai" && i.offset === pos)) pos = text.indexOf(a.fragment, pos + a.fragment.length);
    if (pos < 0) continue; // the model misquoted the text: drop rather than guess
    const end = pos + a.fragment.length;
    const overlapping = out.find((i) => i.source === "languagetool" && i.offset < end && pos < i.offset + i.length);
    if (overlapping) {
      overlapping.explanation ??= a.explanation;
      if (a.correction && overlapping.length === a.fragment.length) overlapping.correction = a.correction;
      continue;
    }
    if (used.some(([s0, e0]) => s0 < end && pos < e0)) continue;
    const k = `ai|${a.category}|${a.fragment}`;
    const occ = seen.get(k) ?? 0;
    seen.set(k, occ + 1);
    out.push({
      id: issueId("ai", a.category, a.fragment, occ),
      offset: pos,
      length: a.fragment.length,
      fragment: a.fragment,
      category: a.category,
      source: "ai",
      ruleId: null,
      hint: a.hint,
      message: null,
      explanation: a.explanation,
      correction: a.correction,
      revealed: false,
    });
    used.push([pos, end]);
  }
  return out.sort((x, y) => x.offset - y.offset);
}

/** What the learner sees of an issue: the correction only once revealed or after submission. */
export function publicIssue(i: WritingIssue, submitted: boolean) {
  const open = submitted || i.revealed;
  return {
    id: i.id,
    offset: i.offset,
    length: i.length,
    fragment: i.fragment,
    category: i.category,
    categoryLabel: CATEGORY_LABELS[i.category],
    source: i.source,
    hint: i.hint,
    message: i.message,
    explanation: open ? i.explanation : null,
    correction: open ? i.correction : null,
    revealed: i.revealed,
    canReveal: !open && (i.correction !== null || i.explanation !== null),
  };
}
export type PublicWritingIssue = ReturnType<typeof publicIssue>;

/* ───────────── Scoring ───────────── */

const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** Weighted errors per 100 words. */
export function errorDensity(issues: Pick<WritingIssue, "category">[], words: number): number {
  const w = issues.reduce((a, i) => a + WEIGHT[i.category], 0);
  return words ? Math.round((w / words) * 1000) / 10 : 0;
}

/** Measurable criteria, used alone when no AI provider is configured. */
export function measuredScores(m: TextMetrics, density: number, task: { cefr: Cefr; words: { min: number; max: number } }) {
  const li = cefrIndex(task.cefr);
  const accuracy = clamp(1 - density / 12);
  const length = m.words >= task.words.min && m.words <= task.words.max * 1.2 ? 1 : m.words < task.words.min ? clamp(m.words / task.words.min) : clamp(1 - (m.words - task.words.max * 1.2) / task.words.max);
  const varietyTarget = 0.5 + 0.05 * li; // MATTR expected at the level (A1 0.55 … C2 0.8)
  const variety = clamp(m.lexicalVariety / varietyTarget);
  const connectorsTarget = Math.max(1, li); // A1 1 … C2 6 distinct connectors
  const connectors = clamp(m.connectors.length / connectorsTarget);
  return { accuracy, length, variety, connectors, total: 0.5 * accuracy + 0.2 * length + 0.15 * variety + 0.15 * connectors };
}

/* ───────────── Queries ───────────── */

async function getTaskRow(db: DB | Tx, taskId: string) {
  const row = await db.query.writingTasks.findFirst({ where: eq(s.writingTasks.id, taskId) });
  if (!row) throw new LearningError("not_found", "Consegna non trovata.");
  return row;
}

export async function listWritingTasks(db: DB, user: User, languageCode: string) {
  const enrollment = await getEnrollment(db, user.id, languageCode);
  if (!enrollment) throw new LearningError("forbidden", "Iscriviti prima al corso di questa lingua.");
  const tasks = await db.select().from(s.writingTasks).where(eq(s.writingTasks.languageCode, languageCode)).orderBy(s.writingTasks.position);
  const subs = await db
    .select({ taskId: s.writingSubmissions.taskId, status: s.writingSubmissions.status, score: s.writingSubmissions.score, submittedAt: s.writingSubmissions.submittedAt })
    .from(s.writingSubmissions)
    .where(and(eq(s.writingSubmissions.userId, user.id), eq(s.writingSubmissions.languageCode, languageCode), eq(s.writingSubmissions.mode, "lab")))
    .orderBy(desc(s.writingSubmissions.updatedAt));
  const level = enrollment.estimatedLevel;
  return tasks.map((t) => {
    const mine = subs.filter((x) => x.taskId === t.id);
    const done = mine.filter((x) => x.status === "submitted");
    return {
      id: t.id,
      cefr: t.cefr,
      genre: t.genre,
      title: t.data.title.it,
      register: t.data.register,
      words: t.data.words,
      minutes: t.data.minutes,
      fit: readingFit(t.cefr, level) as ReadingFit,
      draft: mine.some((x) => x.status === "draft"),
      submissions: done.length,
      bestScore: done.length ? Math.max(...done.map((x) => x.score ?? 0)) : null,
    };
  });
}

async function currentSubmission(db: DB | Tx, userId: string, taskId: string, mode: s.LabMode = "lab") {
  return db.query.writingSubmissions.findFirst({
    where: and(eq(s.writingSubmissions.userId, userId), eq(s.writingSubmissions.taskId, taskId), eq(s.writingSubmissions.mode, mode), eq(s.writingSubmissions.status, "draft")),
  });
}

function publicTask(t: s.WritingTaskRow, revealModel: boolean) {
  const { modelAnswer, acceptWords: _accept, ...rest } = t.data;
  void _accept;
  return { ...rest, modelAnswer: revealModel ? modelAnswer : null };
}

function publicSubmission(sub: s.WritingSubmissionRow) {
  const submitted = sub.status === "submitted";
  return {
    id: sub.id,
    status: sub.status,
    text: sub.text,
    checks: sub.checks,
    maxChecks: MAX_CHECKS,
    issues: sub.issues.map((i) => publicIssue(i, submitted)),
    firstIssueCount: sub.firstIssues?.length ?? null,
    review: sub.review,
    score: sub.score,
    submittedAt: sub.submittedAt,
    drafts: sub.drafts.map((d) => ({ at: d.at, issues: d.issues, words: d.text.split(/\s+/).filter(Boolean).length })),
  };
}

export async function getWritingTask(db: DB, user: User, taskId: string) {
  const task = await getTaskRow(db, taskId);
  const enrollment = await getEnrollment(db, user.id, task.languageCode);
  if (!enrollment) throw new LearningError("forbidden", "Iscriviti prima al corso di questa lingua.");
  const draft = await currentSubmission(db, user.id, taskId);
  const history = await db
    .select()
    .from(s.writingSubmissions)
    .where(and(eq(s.writingSubmissions.userId, user.id), eq(s.writingSubmissions.taskId, taskId), eq(s.writingSubmissions.mode, "lab"), eq(s.writingSubmissions.status, "submitted")))
    .orderBy(desc(s.writingSubmissions.submittedAt))
    .limit(10);
  return {
    task: publicTask(task, history.length > 0),
    fit: readingFit(task.cefr, enrollment.estimatedLevel),
    draft: draft ? publicSubmission(draft) : null,
    history: history.map(publicSubmission),
    services: { grammar: grammarCheckerConfigured(), ai: getTutorProvider() !== null },
  };
}

export const writingTextSchema = z.object({ text: z.string().max(MAX_TEXT, `Il testo può avere al massimo ${MAX_TEXT} caratteri.`) });

async function ensureDraft(db: DB | Tx, user: User, task: s.WritingTaskRow, mode: s.LabMode, examAttemptId: string | null = null) {
  const existing = await currentSubmission(db, user.id, task.id, mode);
  if (existing && (mode === "lab" || existing.examAttemptId === examAttemptId)) return existing;
  const [row] = await db.insert(s.writingSubmissions).values({ userId: user.id, languageCode: task.languageCode, taskId: task.id, mode, examAttemptId }).returning();
  return row!;
}

/** Autosave of the draft (no check). */
export async function saveWritingDraft(db: DB, user: User, taskId: string, text: string) {
  const task = await getTaskRow(db, taskId);
  if (!(await getEnrollment(db, user.id, task.languageCode))) throw new LearningError("forbidden", "Iscriviti prima al corso di questa lingua.");
  // An autosave that arrives after the text was submitted (it left before the submission ended)
  // must not open a new draft with the text just handed in.
  if (!(await currentSubmission(db, user.id, task.id, "lab"))) {
    const [last] = await db
      .select({ text: s.writingSubmissions.text })
      .from(s.writingSubmissions)
      .where(and(eq(s.writingSubmissions.userId, user.id), eq(s.writingSubmissions.taskId, task.id), eq(s.writingSubmissions.mode, "lab"), eq(s.writingSubmissions.status, "submitted")))
      .orderBy(desc(s.writingSubmissions.submittedAt))
      .limit(1);
    if (last && last.text.trim() === text.trim()) return { saved: false };
  }
  const sub = await ensureDraft(db, user, task, "lab");
  await db.update(s.writingSubmissions).set({ text, updatedAt: new Date() }).where(eq(s.writingSubmissions.id, sub.id));
  return { saved: true };
}

async function runChecks(db: DB, user: User, task: s.WritingTaskRow, text: string, ai: { provider: TutorProvider | null; final: boolean }) {
  if (!grammarCheckerConfigured() && !ai.provider) throw new LearningError("invalid", "Né il correttore automatico né l'AI sono configurati su questo server: la correzione non è disponibile.");
  let lt: GrammarIssue[] = [];
  let ltError: string | null = null;
  if (grammarCheckerConfigured()) {
    try {
      lt = await checkGrammar(text, task.languageCode, task.data.acceptWords);
    } catch (err) {
      if (!(err instanceof GrammarCheckError)) throw err;
      ltError = err.message;
      if (!ai.provider) throw new LearningError("invalid", err.message);
    }
  }
  let review: { issues: z.infer<typeof aiIssueSchema>[]; final: z.infer<typeof finalReviewSchema> | null } | null = null;
  let aiNote: string | null = null;
  if (ai.provider) {
    if (await hasAiBudget(db, user.id)) {
      const lang = (await getLanguage(db, task.languageCode))!;
      const enrollment = await getEnrollment(db, user.id, task.languageCode);
      const system = reviewSystemPrompt({ language: lang.name.it, level: enrollment?.estimatedLevel ?? task.cefr, task: task.data }, ai.final);
      const known = lt.map((g) => `- «${g.fragment}» (${g.category}): ${g.message}`).join("\n");
      const content = `Learner's text:\n"""\n${text}\n"""\n\nThe automatic checker already found:\n${known || "(nothing)"}`;
      try {
        const messages = [{ role: "user" as const, content }];
        if (ai.final) {
          const f = await ai.provider.generateStructured({ system, messages, schema: finalReviewSchema, schemaName: "writing_final_review", maxTokens: 6000 });
          review = { issues: f.issues, final: f };
        } else {
          const c = await ai.provider.generateStructured({ system, messages, schema: checkReviewSchema, schemaName: "writing_check", maxTokens: 4000 });
          review = { issues: c.issues, final: null };
        }
        await recordAiUsage(db, user.id, "writing");
      } catch (err) {
        if (!(err instanceof AiError)) throw err;
        aiNote = err.message;
      }
    } else aiNote = "Limite giornaliero di richieste AI raggiunto: revisione solo automatica.";
  }
  return { lt, review, ltError, aiNote, issues: mergeIssues(text, lt, review?.issues ?? []) };
}

/** Check of the draft: returns where the problems are, without the fixes. */
export async function checkWriting(db: DB, user: User, taskId: string, rawText: string, provider: TutorProvider | null = getTutorProvider()) {
  const { text } = writingTextSchema.parse({ text: rawText });
  if (text.trim().split(/\s+/).length < 3) throw new LearningError("invalid", "Scrivi almeno una frase prima di chiedere la correzione.");
  const task = await getTaskRow(db, taskId);
  if (!(await getEnrollment(db, user.id, task.languageCode))) throw new LearningError("forbidden", "Iscriviti prima al corso di questa lingua.");
  const sub = await ensureDraft(db, user, task, "lab");
  if (sub.checks >= MAX_CHECKS) throw new LearningError("invalid", `Hai già usato i ${MAX_CHECKS} controlli disponibili: ora consegna il testo.`);
  // AI only at the first check: later checks follow the learner's own corrections with LanguageTool.
  const first = sub.firstIssues === null;
  const r = await runChecks(db, user, task, text, { provider: first ? provider : null, final: false });
  // AI issues from earlier checks stay open while their fragment is still in the text.
  let issues = r.issues;
  if (!first) {
    const keep = sub.issues.filter((i) => i.source === "ai" && text.includes(i.fragment));
    issues = mergeIssues(text, r.lt, keep.map((i) => ({ fragment: i.fragment, category: i.category, hint: i.hint, explanation: i.explanation ?? "", correction: i.correction ?? "" })));
    // keep "revealed" flags across checks
    const revealed = new Set(sub.issues.filter((i) => i.revealed).map((i) => i.id));
    for (const i of issues) if (revealed.has(i.id)) i.revealed = true;
  }
  const drafts = [...sub.drafts, { text, at: new Date().toISOString(), issues: issues.length }];
  const [row] = await db
    .update(s.writingSubmissions)
    .set({ text, checks: sub.checks + 1, issues, firstIssues: first ? issues : sub.firstIssues, drafts, updatedAt: new Date() })
    .where(eq(s.writingSubmissions.id, sub.id))
    .returning();
  const fixed = first ? 0 : (sub.firstIssues ?? []).filter((i) => !issues.some((j) => j.id === i.id)).length;
  return { submission: publicSubmission(row!), fixedSinceFirst: fixed, notes: [r.ltError, r.aiNote].filter(Boolean) as string[], aiUsed: r.review !== null };
}

/** Reveals the correction of one issue (it then no longer counts as self-corrected). */
export async function revealWritingIssue(db: DB, user: User, taskId: string, issueId: string) {
  const sub = await currentSubmission(db, user.id, taskId);
  if (!sub) throw new LearningError("not_found", "Nessuna bozza per questa consegna.");
  const issue = sub.issues.find((i) => i.id === issueId);
  if (!issue) throw new LearningError("not_found", "Segnalazione non trovata.");
  issue.revealed = true;
  const firstIssues = (sub.firstIssues ?? []).map((i) => (i.id === issueId ? { ...i, revealed: true } : i));
  await db.update(s.writingSubmissions).set({ issues: sub.issues, firstIssues, updatedAt: new Date() }).where(eq(s.writingSubmissions.id, sub.id));
  return publicIssue(issue, false);
}

/**
 * Final submission (lab or exam). Returns the review with per-criterion scores and every
 * remaining error with its correction and explanation, plus the model answer.
 */
export async function submitWriting(
  db: DB,
  user: User,
  taskId: string,
  rawText: string,
  opts: { mode?: s.LabMode; examAttemptId?: string | null; provider?: TutorProvider | null } = {},
) {
  const mode = opts.mode ?? "lab";
  const provider = opts.provider === undefined ? getTutorProvider() : opts.provider;
  const { text } = writingTextSchema.parse({ text: rawText });
  const task = await getTaskRow(db, taskId);
  const enrollment = await getEnrollment(db, user.id, task.languageCode);
  if (!enrollment) throw new LearningError("forbidden", "Iscriviti prima al corso di questa lingua.");
  const m = textMetrics(text, task.languageCode);
  if (m.words < 3) throw new LearningError("invalid", "Il testo è troppo breve per essere valutato.");
  const sub = await ensureDraft(db, user, task, mode, opts.examAttemptId ?? null);
  const r = await runChecks(db, user, task, text, { provider, final: true });
  const final = r.review?.final ?? null;
  // Previously revealed corrections stay marked as such.
  const revealed = new Set(sub.issues.filter((i) => i.revealed).map((i) => i.id));
  for (const i of r.issues) if (revealed.has(i.id)) i.revealed = true;
  const firstIssues = sub.firstIssues ?? r.issues;
  const finalIds = new Set(r.issues.map((i) => i.id));
  const selfCorrected = sub.firstIssues ? sub.firstIssues.filter((i) => !i.revealed && !finalIds.has(i.id)).length : 0;
  const density = errorDensity(r.issues, m.words);
  const measured = measuredScores(m, density, { cefr: task.cefr, words: task.data.words });
  const crit = (c: { score: number; comment: string } | undefined) => (c ? { score: clamp(c.score / 5), comment: c.comment } : { score: null, comment: null });
  const review: WritingReview = {
    criteria: final
      ? { task: crit(final.criteria.task), coherence: crit(final.criteria.coherence), vocabulary: crit(final.criteria.vocabulary), grammar: crit(final.criteria.grammar), register: crit(final.criteria.register) }
      : {
          task: { score: null, comment: null },
          coherence: { score: null, comment: null },
          vocabulary: { score: Math.round(((measured.variety + measured.connectors) / 2) * 100) / 100, comment: "Stima automatica: varietà lessicale e connettivi usati." },
          grammar: { score: Math.round(measured.accuracy * 100) / 100, comment: "Stima automatica: errori trovati dal correttore per 100 parole." },
          register: { score: null, comment: null },
        },
    measures: { ...m, errorsPer100Words: density },
    pointsCovered: final ? final.pointsCovered : null,
    strengths: final?.strengths ?? [],
    priorities: final?.priorities ?? [],
    levelShown: final?.levelShown ?? null,
    selfCorrected,
    ai: final !== null,
  };
  const c = review.criteria;
  const score = final
    ? 0.25 * c.task.score! + 0.2 * c.coherence.score! + 0.2 * c.vocabulary.score! + 0.25 * c.grammar.score! + 0.1 * c.register.score!
    : measured.total;
  const rounded = Math.round(score * 100) / 100;
  const row = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(s.writingSubmissions)
      .set({ text, issues: r.issues, firstIssues, status: "submitted", review, score: rounded, submittedAt: new Date(), updatedAt: new Date() })
      .where(eq(s.writingSubmissions.id, sub.id))
      .returning();
    // The learner model learns from what the learner produced unaided (first check, or the text itself).
    for (const i of firstIssues) {
      await recordError(tx, user.id, task.languageCode, ERROR_TYPE[i.category], [`${task.languageCode}.writing.${i.category}`], { given: i.fragment, expected: i.correction ?? "" });
    }
    const byCat = new Map<string, number>();
    for (const i of firstIssues) byCat.set(i.category, (byCat.get(i.category) ?? 0) + 1);
    for (const cat of ["grammar", "spelling", "lexical", "syntax"] as const) {
      // outcome per category: 1 without errors, lower with more errors per 100 words
      const n = byCat.get(cat) ?? 0;
      await updateTopics(tx, user.id, task.languageCode, [`${task.languageCode}.writing.${cat}`], clamp(1 - (n / Math.max(m.words, 1)) * 100 / 5));
    }
    await updateSkill(tx, user.id, task.languageCode, "writing", rounded);
    await trackWords(tx, user.id, task.languageCode, "use", [text]);
    // In an exam the section as a whole is the evidence (recorded by the Examination Center).
    if (mode === "lab")
      await recordEvidence(tx, user.id, task.languageCode, { skill: "writing", cefr: task.cefr, score: rounded, weight: review.ai ? EVIDENCE_WEIGHT.production : EVIDENCE_WEIGHT.productionProvisional, source: "writing", refId: sub.id });
    await addActivity(tx, user.id, user.timezone, { xp: mode === "lab" ? XP_WRITING : 0 });
    return updated!;
  });
  if (mode === "lab") await syncCourseLevel(db, user.id, task.languageCode);
  return {
    submission: publicSubmission(row),
    modelAnswer: mode === "lab" ? task.data.modelAnswer : null,
    notes: [r.ltError, r.aiNote].filter(Boolean) as string[],
  };
}

/** Error categories across the learner's submitted texts (first checks), for the Writing Lab overview. */
export async function writingAnalysis(db: DB, user: User, languageCode: string) {
  const rows = await db
    .select({ firstIssues: s.writingSubmissions.firstIssues, review: s.writingSubmissions.review, score: s.writingSubmissions.score, submittedAt: s.writingSubmissions.submittedAt })
    .from(s.writingSubmissions)
    .where(and(eq(s.writingSubmissions.userId, user.id), eq(s.writingSubmissions.languageCode, languageCode), eq(s.writingSubmissions.status, "submitted")))
    .orderBy(desc(s.writingSubmissions.submittedAt))
    .limit(50);
  const byCategory: Record<string, number> = {};
  let words = 0;
  let selfCorrected = 0;
  for (const r of rows) {
    for (const i of r.firstIssues ?? []) byCategory[i.category] = (byCategory[i.category] ?? 0) + 1;
    words += r.review?.measures.words ?? 0;
    selfCorrected += r.review?.selfCorrected ?? 0;
  }
  const firstTotal = rows.reduce((a, r) => a + (r.firstIssues?.length ?? 0), 0);
  return {
    texts: rows.length,
    words,
    byCategory: Object.entries(byCategory)
      .map(([category, n]) => ({ category, label: CATEGORY_LABELS[category as WritingErrorCategory] ?? category, n, per100: words ? Math.round((n / words) * 1000) / 10 : 0 }))
      .sort((a, b) => b.n - a.n),
    selfCorrectionRate: firstTotal ? Math.round((selfCorrected / firstTotal) * 100) / 100 : null,
    scores: rows.filter((r) => r.score !== null).map((r) => ({ at: r.submittedAt, score: r.score! })).reverse(),
  };
}
