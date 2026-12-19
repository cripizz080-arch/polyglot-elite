/**
 * Deterministic answer evaluation.
 *
 * Every answer is graded on the server against the authored solution. The result
 * does not just say right/wrong: it classifies the error (grammar, lexical, syntax,
 * spelling, accent, comprehension, pronunciation), returns the targeted feedback for
 * known mistakes and the general linguistic reasoning behind the correct answer.
 */
import { z } from "zod";
import type { ExercisePayload, LocalizedText } from "@/content/types";
import type { ErrorType, Skill, Verdict } from "@/server/db/schema";
import { diffTokens, normalizeAnswer, similarity, stripDiacritics, tokenize, type WordDiff } from "@/lib/text";

export interface EvalContext {
  nativeLanguage: string;
  usesSpaces: boolean;
  diacritics: boolean;
  extraIgnoredChars?: string;
  skill: Skill;
}

export interface EvaluationResult {
  verdict: Verdict;
  /** 0..1, partial credit for "almost" answers and partially correct matches. */
  score: number;
  errorType: ErrorType | null;
  /** Targeted feedback about THIS answer (may be empty when correct). */
  feedback: string | null;
  /** General explanation of the rule (always present). */
  explanation: string;
  /** Canonical correct answer, for display. */
  expected: string;
  /** The expected answer is in the learner's language, not the target language. */
  expectedIsNative?: boolean;
  diff?: WordDiff[];
  /** For match exercises: which pairs were right. */
  pairResults?: boolean[];
  /** For select exercises: options (solution indexes) chosen rightly, missed, and chosen wrongly. */
  optionResults?: { correct: number[]; missed: number[]; wrong: number[] };
  /** For dictations: word-by-word analysis of what was heard and written. */
  dictation?: DictationAnalysis;
}

/** Word-level analysis of a dictation, against the closest accepted transcript. */
export interface DictationAnalysis {
  /** Words of the expected transcript and how many were written exactly. */
  total: number;
  correct: number;
  /** Right word, wrong or missing accent / diacritic. */
  accent: { given: string; expected: string }[];
  /** Right word heard, misspelled (one or two letters off). */
  spelling: { given: string; expected: string }[];
  /** A different word written in its place: misheard or confused. */
  misheard: { given: string; expected: string }[];
  /** Words not written at all, and words written that were not said. */
  missing: string[];
  extra: string[];
}

export const answerSchemas = {
  choice: z.object({ index: z.number().int().min(0) }),
  cloze: z.object({ text: z.string().max(200) }),
  translate: z.object({ text: z.string().max(500) }),
  dictation: z.object({ text: z.string().max(500) }),
  select: z.object({ indices: z.array(z.number().int().min(0)).max(12) }),
  order: z.object({ tokens: z.array(z.string().max(60)).max(40) }),
  match: z.object({ pairs: z.array(z.tuple([z.number().int(), z.number().int()])).max(10) }),
  speak: z.union([
    z.object({ transcript: z.string().max(500), confidence: z.number().min(0).max(1).optional() }),
    z.object({ skipped: z.literal(true) }),
  ]),
} as const;

export const t = (text: LocalizedText | undefined, lang: string): string =>
  text ? (text[lang] ?? text.it) : "";

const defaultErrorType = (skill: Skill): ErrorType => {
  switch (skill) {
    case "reading":
    case "listening":
      return "comprehension";
    case "vocabulary":
      return "lexical";
    case "speaking":
      return "pronunciation";
    case "writing":
    case "grammar":
    default:
      return "grammar";
  }
};

const MSG = {
  dontKnow: { it: "Nessuna risposta: ecco la forma corretta e il ragionamento che porta a sceglierla." },
  accent: { it: "Quasi! Controlla gli accenti/diacritici: in questa lingua cambiano la grafia (e spesso il significato)." },
  spelling: { it: "Quasi! C'è un piccolo errore di ortografia." },
  order: { it: "Le parole sono giuste ma l'ordine no: rivedi la struttura della frase." },
  missing: { it: "Mancano alcune parole rispetto alla risposta attesa." },
  selectMissed: { it: "Non hai selezionato:" },
  selectWrong: { it: "Hai selezionato per errore:" },
  dictationAlmost: { it: "Quasi tutto giusto: guarda le parole segnate qui sotto." },
  dictationWritten: { it: "Hai sentito tutte le parole: restano solo errori di scrittura, segnati qui sotto." },
  dictationWrong: { it: "Diverse parole non corrispondono: riascolta la frase, anche più lentamente, prima di guardare la soluzione." },
  speakAlmost: { it: "Comprensibile, ma alcune parole non sono state riconosciute: riascolta il modello e riprova." },
  speakBad: { it: "Il riconoscimento vocale non ha capito la frase: ascolta il modello, rallenta e articola ogni parola." },
  empty: { it: "Nessuna risposta." },
} satisfies Record<string, LocalizedText>;

/** Grades a free-text answer against a list of accepted answers. */
export function gradeText(
  given: string,
  accepted: string[],
  ctx: EvalContext,
  commonErrors: { answer: string; errorType: ErrorType; feedback: LocalizedText }[] = [],
  opts: { singleWord?: boolean } = {},
): Omit<EvaluationResult, "explanation" | "expected"> {
  const lang = ctx.nativeLanguage;
  const norm = (s: string) => normalizeAnswer(s, ctx.extraIgnoredChars);
  const g = norm(given);
  if (!g) return { verdict: "incorrect", score: 0, errorType: null, feedback: t(MSG.empty, lang) };

  const acc = accepted.map(norm);
  if (acc.includes(g)) return { verdict: "correct", score: 1, errorType: null, feedback: null };

  const known = commonErrors.find((e) => norm(e.answer) === g);
  if (known) {
    return {
      verdict: "incorrect",
      score: 0,
      errorType: known.errorType,
      feedback: t(known.feedback, lang),
      diff: diffTokens(tokenize(g, ctx.usesSpaces), tokenize(acc[0]!, ctx.usesSpaces)),
    };
  }

  if (ctx.diacritics) {
    const gs = stripDiacritics(g);
    const hit = acc.find((a) => stripDiacritics(a) === gs);
    if (hit) {
      return {
        verdict: "almost",
        score: 0.7,
        errorType: "accent",
        feedback: t(MSG.accent, lang),
        diff: diffTokens(tokenize(g, ctx.usesSpaces), tokenize(hit, ctx.usesSpaces)),
      };
    }
  }

  // Closest accepted answer, for typo detection and diffing.
  let best = acc[0]!;
  let bestSim = -1;
  for (const a of acc) {
    const s = similarity(g, a);
    if (s > bestSim) {
      bestSim = s;
      best = a;
    }
  }
  const gTok = tokenize(g, ctx.usesSpaces);
  const bTok = tokenize(best, ctx.usesSpaces);
  const diff = diffTokens(gTok, bTok);

  if (isTypo(gTok, bTok, ctx.usesSpaces, opts.singleWord ?? false)) {
    return { verdict: "almost", score: 0.7, errorType: "spelling", feedback: t(MSG.spelling, lang), diff };
  }

  // Same words, different order → syntax error.
  if (ctx.usesSpaces && gTok.length === bTok.length && [...gTok].sort().join(" ") === [...bTok].sort().join(" ")) {
    return { verdict: "incorrect", score: 0, errorType: "syntax", feedback: t(MSG.order, lang), diff };
  }

  const missingOnly = diff.every((d) => d.status === "ok" || d.status === "missing");
  return {
    verdict: "incorrect",
    score: 0,
    errorType: defaultErrorType(ctx.skill),
    feedback: missingOnly ? t(MSG.missing, lang) : null,
    diff,
  };
}

/**
 * A typo is a single, small slip inside an otherwise identical answer.
 * Short words (≤ 4 letters) are never treated as typos: in most languages a
 * one-letter change there is a different word or form (soy/son, is/it, la/le).
 */
function isTypo(g: string[], e: string[], usesSpaces: boolean, singleWord: boolean): boolean {
  if (!usesSpaces) {
    // Character-based scripts: one wrong character in a long answer may be a slip,
    // but in kana/hanzi a single character often changes the word: be strict.
    return false;
  }
  if (g.length !== e.length) return false;
  let differing = 0;
  let ok = true;
  for (let i = 0; i < g.length; i++) {
    if (g[i] === e[i]) continue;
    differing++;
    const a = g[i]!;
    const b = e[i]!;
    const len = Math.max(Array.from(a).length, Array.from(b).length);
    const dist = Math.round((1 - similarity(a, b)) * len);
    if (len <= 4 || dist > (len >= 9 ? 2 : 1)) ok = false;
  }
  if (singleWord) return differing === 1 && ok;
  return differing === 1 && ok;
}

/** The learner's explicit "I don't know": graded as wrong, without guessing an error type. */
export const dontKnowSchema = z.object({ dontKnow: z.literal(true) });

function canonicalAnswer(payload: ExercisePayload, ctx: EvalContext): string {
  const lang = ctx.nativeLanguage;
  switch (payload.type) {
    case "choice":
      return payload.options[payload.answer]!;
    case "select":
      return payload.answers.map((i) => payload.options[i]!).join(", ");
    case "cloze":
    case "translate":
    case "dictation":
      return payload.answers[0]!;
    case "order":
      return payload.tokens.join(ctx.usesSpaces ? " " : "");
    case "match":
      return payload.pairs.map((p) => `${p.left} = ${t(p.right, lang)}`).join("; ");
    case "speak":
      return payload.text;
  }
}

/**
 * Readable version of what the learner answered (decoded answer), stored with recurring errors
 * and shown on the dashboard. Matching lists only the wrong pairings.
 */
export function describeAnswer(payload: ExercisePayload, answer: unknown, ctx: EvalContext): string {
  const a = (answer ?? {}) as Record<string, unknown>;
  if (a.dontKnow === true) return "(non lo so)";
  if (a.skipped === true) return "(saltato)";
  switch (payload.type) {
    case "choice":
      return typeof a.index === "number" ? (payload.options[a.index] ?? "") : "";
    case "select":
      return Array.isArray(a.indices) ? (a.indices as number[]).map((i) => payload.options[i] ?? "").filter(Boolean).join(", ") : "";
    case "order":
      return Array.isArray(a.tokens) ? a.tokens.join(ctx.usesSpaces ? " " : "") : "";
    case "match": {
      if (!Array.isArray(a.pairs)) return "";
      const wrong = (a.pairs as [number, number][])
        .filter(([l, r]) => l !== r && payload.pairs[l] && payload.pairs[r])
        .map(([l, r]) => `${payload.pairs[l]!.left} = ${t(payload.pairs[r]!.right, ctx.nativeLanguage)}`);
      return wrong.join("; ");
    }
    case "speak":
      return typeof a.transcript === "string" ? a.transcript : "";
    default:
      return typeof a.text === "string" ? a.text : "";
  }
}

export function evaluate(payload: ExercisePayload, rawAnswer: unknown, ctx: EvalContext): EvaluationResult {
  const result = evaluateRaw(payload, rawAnswer, ctx);
  return payload.type === "choice" && payload.optionsNative ? { ...result, expectedIsNative: true } : result;
}

function evaluateRaw(payload: ExercisePayload, rawAnswer: unknown, ctx: EvalContext): EvaluationResult {
  const lang = ctx.nativeLanguage;
  const explanation = t(payload.explanation, lang);

  if (payload.type !== "speak" && dontKnowSchema.safeParse(rawAnswer).success) {
    return { verdict: "incorrect", score: 0, errorType: null, feedback: t(MSG.dontKnow, lang), explanation, expected: canonicalAnswer(payload, ctx) };
  }

  switch (payload.type) {
    case "choice": {
      const { index } = answerSchemas.choice.parse(rawAnswer);
      const expected = payload.options[payload.answer]!;
      if (index === payload.answer) {
        return { verdict: "correct", score: 1, errorType: null, feedback: null, explanation, expected };
      }
      const fb = payload.optionFeedback.find((f) => f.option === index);
      return {
        verdict: "incorrect",
        score: 0,
        errorType: fb?.errorType ?? defaultErrorType(ctx.skill),
        feedback: fb ? t(fb.feedback, lang) : null,
        explanation,
        expected,
      };
    }

    case "select": {
      const { indices } = answerSchemas.select.parse(rawAnswer);
      const chosen = new Set(indices.filter((i) => i < payload.options.length));
      const right = new Set(payload.answers);
      const correct = [...chosen].filter((i) => right.has(i));
      const wrong = [...chosen].filter((i) => !right.has(i));
      const missed = payload.answers.filter((i) => !chosen.has(i));
      // Each false alarm cancels one hit, so ticking every option is never rewarded.
      const score = Math.max(0, (correct.length - wrong.length) / right.size);
      const expected = canonicalAnswer(payload, ctx);
      if (score === 1) return { verdict: "correct", score: 1, errorType: null, feedback: null, explanation, expected, optionResults: { correct, missed, wrong } };
      const list = (ids: number[]) => ids.map((i) => `«${payload.options[i]}»`).join(", ");
      const feedback = [missed.length ? `${t(MSG.selectMissed, lang)} ${list(missed)}.` : "", wrong.length ? `${t(MSG.selectWrong, lang)} ${list(wrong)}.` : ""].filter(Boolean).join(" ");
      return {
        verdict: score >= 0.6 ? "almost" : "incorrect",
        score,
        errorType: defaultErrorType(ctx.skill),
        feedback,
        explanation,
        expected,
        optionResults: { correct, missed, wrong },
      };
    }

    case "cloze": {
      const { text } = answerSchemas.cloze.parse(rawAnswer);
      const r = gradeText(text, payload.answers, ctx, payload.commonErrors, { singleWord: true });
      return { ...r, explanation, expected: payload.text.replace("___", payload.answers[0]!) };
    }

    case "translate": {
      const { text } = answerSchemas.translate.parse(rawAnswer);
      const r = gradeText(text, payload.answers, ctx, payload.commonErrors);
      return { ...r, explanation, expected: payload.answers[0]! };
    }

    case "dictation": {
      const { text } = answerSchemas.dictation.parse(rawAnswer);
      const lctx = { ...ctx, skill: "listening" as const };
      const r = gradeText(text, payload.answers, lctx);
      if (r.verdict === "correct" || !normalizeAnswer(text, ctx.extraIgnoredChars)) return { ...r, explanation, expected: payload.answers[0]! };
      // Partial credit word by word, against the accepted transcript closest to the answer.
      const norm = (x: string) => normalizeAnswer(x, ctx.extraIgnoredChars);
      const g = norm(text);
      const best = payload.answers.reduce((a, b) => (similarity(g, norm(b)) > similarity(g, norm(a)) ? b : a));
      const analysis = analyzeDictation(text, best, lctx);
      const score = analysis.total ? Math.max(0, (analysis.correct + 0.5 * (analysis.accent.length + analysis.spelling.length) - 0.5 * analysis.extra.length) / analysis.total) : 0;
      // Every word was heard: only the written form is off (accents, spelling). That is "almost"
      // whatever the count, and the message must not send the learner back to listen again.
      const heardAll = analysis.misheard.length + analysis.missing.length + analysis.extra.length === 0;
      const errorType: ErrorType = !heardAll ? "comprehension" : analysis.spelling.length ? "spelling" : "accent";
      const almost = heardAll || score >= 0.85;
      return {
        verdict: almost ? "almost" : "incorrect",
        score: Math.round(score * 100) / 100,
        errorType,
        feedback: t(heardAll ? MSG.dictationWritten : almost ? MSG.dictationAlmost : MSG.dictationWrong, lang),
        explanation,
        expected: best,
        diff: r.diff,
        dictation: analysis,
      };
    }

    case "order": {
      const { tokens } = answerSchemas.order.parse(rawAnswer);
      const sep = ctx.usesSpaces ? " " : "";
      const norm = (arr: string[]) => normalizeAnswer(arr.join(sep), ctx.extraIgnoredChars);
      const given = norm(tokens);
      const candidates = [payload.tokens, ...payload.alternatives];
      const expected = payload.tokens.join(sep);
      if (candidates.some((c) => norm(c) === given)) {
        return { verdict: "correct", score: 1, errorType: null, feedback: null, explanation, expected };
      }
      const usedDistractor = tokens.some((tk) => payload.distractors.includes(tk));
      return {
        verdict: "incorrect",
        score: 0,
        errorType: usedDistractor ? defaultErrorType(ctx.skill) : "syntax",
        feedback: usedDistractor ? null : t(MSG.order, lang),
        explanation,
        expected,
        diff: diffTokens(tokens, payload.tokens),
      };
    }

    case "match": {
      const { pairs } = answerSchemas.match.parse(rawAnswer);
      const n = payload.pairs.length;
      const results = new Array<boolean>(n).fill(false);
      const seenRight = new Set<number>();
      for (const [l, r] of pairs) {
        if (l < 0 || l >= n || seenRight.has(r)) continue;
        seenRight.add(r);
        results[l] = l === r;
      }
      const correct = results.filter(Boolean).length;
      const score = correct / n;
      const expected = payload.pairs.map((p) => `${p.left} = ${t(p.right, lang)}`).join("; ");
      return {
        verdict: score === 1 ? "correct" : "incorrect",
        score,
        errorType: score === 1 ? null : "lexical",
        feedback: null,
        explanation,
        expected,
        pairResults: results,
      };
    }

    case "speak": {
      const ans = answerSchemas.speak.parse(rawAnswer);
      if ("skipped" in ans) {
        return { verdict: "skipped", score: 0, errorType: null, feedback: null, explanation, expected: payload.text };
      }
      const g = normalizeAnswer(ans.transcript, ctx.extraIgnoredChars);
      const e = normalizeAnswer(payload.text, ctx.extraIgnoredChars);
      const sim = Math.max(similarity(g, e), similarity(stripDiacritics(g), stripDiacritics(e)));
      const diff = diffTokens(tokenize(g, ctx.usesSpaces), tokenize(e, ctx.usesSpaces));
      if (sim >= 0.85) return { verdict: "correct", score: 1, errorType: null, feedback: null, explanation, expected: payload.text, diff };
      if (sim >= 0.6)
        return { verdict: "almost", score: 0.6, errorType: "pronunciation", feedback: t(MSG.speakAlmost, lang), explanation, expected: payload.text, diff };
      return { verdict: "incorrect", score: 0, errorType: "pronunciation", feedback: t(MSG.speakBad, lang), explanation, expected: payload.text, diff };
    }
  }
}

/**
 * Aligns a dictation with the expected transcript word by word and classifies every difference:
 * an unmatched written word next to an unmatched expected word is a substitution, which is an
 * accent error (same letters), a spelling error (close form) or a misheard / confused word.
 */
export function analyzeDictation(given: string, expected: string, ctx: EvalContext): DictationAnalysis {
  const g = tokenize(normalizeAnswer(given, ctx.extraIgnoredChars), ctx.usesSpaces);
  const e = tokenize(normalizeAnswer(expected, ctx.extraIgnoredChars), ctx.usesSpaces);
  const out: DictationAnalysis = { total: e.length, correct: 0, accent: [], spelling: [], misheard: [], missing: [], extra: [] };
  const diff = diffTokens(g, e);
  for (let i = 0; i < diff.length; ) {
    if (diff[i]!.status === "ok") {
      out.correct++;
      i++;
      continue;
    }
    // A run of differences: pair written and expected words in order.
    const extra: string[] = [];
    const missing: string[] = [];
    while (i < diff.length && diff[i]!.status !== "ok") {
      (diff[i]!.status === "extra" ? extra : missing).push(diff[i]!.token);
      i++;
    }
    const pairs = Math.min(extra.length, missing.length);
    for (let k = 0; k < pairs; k++) {
      const pair = { given: extra[k]!, expected: missing[k]! };
      if (ctx.diacritics && stripDiacritics(pair.given) === stripDiacritics(pair.expected)) out.accent.push(pair);
      else if (similarity(pair.given, pair.expected) >= 0.6 && Math.max(pair.given.length, pair.expected.length) > 3) out.spelling.push(pair);
      else out.misheard.push(pair);
    }
    out.extra.push(...extra.slice(pairs));
    out.missing.push(...missing.slice(pairs));
  }
  return out;
}
