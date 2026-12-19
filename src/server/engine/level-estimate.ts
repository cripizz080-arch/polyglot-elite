/**
 * Dynamic CEFR estimate, skill by skill, from level-tagged evidence.
 *
 * Every graded activity leaves a piece of evidence: the skill, the CEFR level of the material,
 * the score and a weight (an exam section weighs more than a single question). The estimate
 * does not count activities: a level counts as demonstrated in a skill only when
 *
 *   - there is enough evidence at that level (effective weight ≥ MIN_WEIGHT, recent evidence
 *     weighing more: half-life HALF_LIFE_DAYS),
 *   - the weighted mean score is at least PASS (70%),
 *   - the evidence comes from at least MIN_DAYS different days (stability over time),
 *   - and the results are not erratic (weighted standard deviation ≤ MAX_SPREAD),
 *
 * or when an exam section at that level was passed and lab work at the level does not
 * contradict it. Success at a level implies the levels below, unless the learner clearly fails
 * one of them (mean < FAIL): then the estimate stops below the failed level and is marked
 * unstable. Without evidence, the placement test gives a low-confidence prior.
 *
 * The overall level is the one reached by at least three quarters of the measured core skills
 * (reading, listening, writing, speaking): a balanced profile, not the best skill.
 */
import type { Cefr, Skill } from "@/server/db/schema";
import { CEFR_ORDER, cefrIndex } from "@/content/cefr";

export interface Evidence {
  skill: Skill;
  cefr: Cefr;
  /** 0..1 */
  score: number;
  weight: number;
  source: "lesson" | "reading" | "listening" | "writing" | "speaking" | "exam";
  at: Date;
}

export const PASS = 0.7;
export const FAIL = 0.5;
export const MIN_WEIGHT = 3;
export const MIN_DAYS = 2;
export const MAX_SPREAD = 0.3;
export const HALF_LIFE_DAYS = 90;
export const EXAM_PASS = 0.6;
export const CORE_SKILLS: Skill[] = ["reading", "listening", "writing", "speaking"];

export type Confidence = "high" | "medium" | "low";

export interface LevelStats {
  cefr: Cefr;
  weight: number;
  mean: number;
  spread: number;
  days: number;
  n: number;
  examPassed: boolean;
  status: "demonstrated" | "failing" | "in_progress";
}

export interface SkillEstimate {
  skill: Skill;
  level: Cefr | null;
  confidence: Confidence;
  /** The estimate comes from the placement test only. */
  fromPlacement: boolean;
  /** A lower level was failed after a higher one was demonstrated. */
  unstable: boolean;
  /** The next level, with how far the evidence is from demonstrating it. */
  next: { cefr: Cefr; weight: number; mean: number | null; days: number; missing: string[] } | null;
  levels: LevelStats[];
  reason: string;
}

export interface LevelProfile {
  overall: Cefr | null;
  confidence: Confidence;
  measuredCore: number;
  skills: SkillEstimate[];
  reason: string;
}

const DAY = 86_400_000;
const SKILL_IT: Record<Skill, string> = { reading: "lettura", listening: "ascolto", writing: "scrittura", speaking: "parlato", grammar: "grammatica", vocabulary: "lessico" };
const pct = (x: number) => `${Math.round(x * 100)}%`;

function stats(ev: Evidence[], now: Date): Omit<LevelStats, "cefr" | "status"> {
  let w = 0;
  let sum = 0;
  for (const e of ev) {
    const d = e.weight * 0.5 ** ((now.getTime() - e.at.getTime()) / DAY / HALF_LIFE_DAYS);
    w += d;
    sum += d * e.score;
  }
  const mean = w ? sum / w : 0;
  let v = 0;
  for (const e of ev) {
    const d = e.weight * 0.5 ** ((now.getTime() - e.at.getTime()) / DAY / HALF_LIFE_DAYS);
    v += d * (e.score - mean) ** 2;
  }
  const days = new Set(ev.map((e) => e.at.toISOString().slice(0, 10))).size;
  const examPassed = ev.some((e) => e.source === "exam" && e.score >= EXAM_PASS);
  return { weight: Math.round(w * 100) / 100, mean: Math.round(mean * 1000) / 1000, spread: w ? Math.round(Math.sqrt(v / w) * 1000) / 1000 : 0, days, n: ev.length, examPassed };
}

function classify(st: Omit<LevelStats, "cefr" | "status">, labOnlyMean: number | null): LevelStats["status"] {
  const steady = st.weight >= MIN_WEIGHT && st.mean >= PASS && st.days >= MIN_DAYS && st.spread <= MAX_SPREAD;
  if (steady) return "demonstrated";
  if (st.examPassed && (labOnlyMean === null || labOnlyMean >= FAIL)) return "demonstrated";
  if (st.weight >= 2 && st.mean < FAIL) return "failing";
  return "in_progress";
}

export function estimateSkill(skill: Skill, evidence: Evidence[], placement: Cefr | null, now = new Date()): SkillEstimate {
  const mine = evidence.filter((e) => e.skill === skill);
  const levels: LevelStats[] = [];
  for (const cefr of CEFR_ORDER) {
    const ev = mine.filter((e) => e.cefr === cefr);
    if (!ev.length) continue;
    const st = stats(ev, now);
    const lab = ev.filter((e) => e.source !== "exam");
    const labMean = lab.length ? stats(lab, now).mean : null;
    levels.push({ cefr, ...st, status: classify(st, labMean) });
  }

  const highest = [...levels].reverse().find((l) => l.status === "demonstrated") ?? null;
  let level: Cefr | null = highest?.cefr ?? null;
  let unstable = false;
  // A clearly failed lower level caps the estimate just below it.
  if (highest) {
    const failedBelow = levels.find((l) => l.status === "failing" && cefrIndex(l.cefr) < cefrIndex(highest.cefr));
    if (failedBelow) {
      unstable = true;
      const i = cefrIndex(failedBelow.cefr) - 1;
      level = i >= 0 ? CEFR_ORDER[i]! : null;
    }
  }

  let fromPlacement = false;
  let confidence: Confidence = "low";
  if (level === null && placement) {
    level = placement;
    fromPlacement = true;
  } else if (level && highest) {
    const at = levels.find((l) => l.cefr === level);
    confidence = !unstable && at && at.weight >= 2 * MIN_WEIGHT && at.days >= MIN_DAYS + 1 && at.spread <= 0.2 ? "high" : unstable ? "low" : "medium";
  }

  const nextCefr = level ? (CEFR_ORDER[cefrIndex(level) + 1] ?? null) : levels.length ? CEFR_ORDER[Math.max(1, cefrIndex(levels[0]!.cefr))]! : null;
  let next: SkillEstimate["next"] = null;
  if (nextCefr) {
    const at = levels.find((l) => l.cefr === nextCefr);
    const missing: string[] = [];
    if (!at || at.weight < MIN_WEIGHT) missing.push(`più prove al livello ${nextCefr}`);
    if (at && at.mean < PASS) missing.push(`una media di almeno ${pct(PASS)} (ora ${pct(at.mean)})`);
    if (!at || at.days < MIN_DAYS) missing.push(`risultati in almeno ${MIN_DAYS} giorni diversi`);
    if (at && at.spread > MAX_SPREAD) missing.push("risultati più costanti");
    next = { cefr: nextCefr, weight: at?.weight ?? 0, mean: at ? at.mean : null, days: at?.days ?? 0, missing };
  }

  let reason: string;
  if (fromPlacement) reason = `Nessuna prova ancora in questa competenza: vale il livello del test d'ingresso (${placement}).`;
  else if (!level) reason = levels.length ? "Le prove svolte non bastano ancora per dimostrare un livello." : "Nessuna prova ancora in questa competenza.";
  else {
    const at = levels.find((l) => l.cefr === level);
    reason = at
      ? `${level}: media ${pct(at.mean)} su ${at.n} ${at.n === 1 ? "prova" : "prove"} in ${at.days} ${at.days === 1 ? "giorno" : "giorni"}${at.examPassed ? ", con una sezione d'esame superata" : ""}.`
      : `${level}: dedotto dalle prove superate a un livello più alto.`;
    if (unstable) reason += " Un livello inferiore mostra risultati insufficienti: la stima si ferma sotto di esso finché non migliorano.";
  }
  return { skill, level, confidence, fromPlacement, unstable, next, levels, reason };
}

export function estimateProfile(evidence: Evidence[], placement: Cefr | null, now = new Date()): LevelProfile {
  const skills = (["reading", "listening", "writing", "speaking", "grammar", "vocabulary"] as Skill[]).map((k) => estimateSkill(k, evidence, placement, now));
  const core = skills.filter((s) => CORE_SKILLS.includes(s.skill) && !s.fromPlacement && s.level);
  if (core.length < 3) {
    const reason =
      core.length === 0
        ? "Servono prove in almeno tre delle quattro competenze (lettura, ascolto, scrittura, parlato) per una stima complessiva: per ora vale il livello di partenza."
        : `Hai prove sufficienti in ${core.length === 1 ? "una competenza" : "due competenze"} su quattro: la stima complessiva resta quella di partenza finché non ne aggiungi almeno ${core.length === 1 ? "altre due" : "un'altra"}.`;
    return { overall: placement, confidence: "low", measuredCore: core.length, skills, reason };
  }
  const sorted = core.map((s) => cefrIndex(s.level!)).sort((a, b) => b - a);
  const k = Math.ceil(core.length * 0.75) - 1;
  const overall = CEFR_ORDER[sorted[k]!]!;
  const conf: Confidence = core.every((s) => s.confidence === "high") && core.length === 4 ? "high" : core.some((s) => s.confidence === "low") ? "low" : "medium";
  const below = core.filter((s) => cefrIndex(s.level!) < cefrIndex(overall)).map((s) => `${SKILL_IT[s.skill]} (${s.level})`);
  return {
    overall,
    confidence: conf,
    measuredCore: core.length,
    skills,
    reason:
      `${overall} è il livello raggiunto da almeno ${k + 1} delle ${core.length} competenze misurate: la stima segue il profilo equilibrato, non la competenza migliore.` +
      (below.length ? ` Sotto questo livello: ${below.join(", ")}.` : ""),
  };
}
