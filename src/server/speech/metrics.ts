/**
 * Measurable indicators of oral production, computed from the recogniser's word timings and
 * confidence. They are transparent, deterministic and documented (docs/AI_SYSTEM.md): the
 * Speaking Studio shows the raw numbers next to the indicator so the learner can see where a
 * judgement comes from. They are indicators, not a phonetic analysis: a low confidence on a word
 * means the recogniser struggled with it, which is often (not always) a pronunciation problem.
 */
import { normalizeAnswer, similarity, stripDiacritics } from "@/lib/text";
import type { Transcript, TranscriptWord } from "./stt";

/** Gap between words counted as a silent pause, and as a long (hesitation) pause, in seconds. */
export const PAUSE_MIN = 0.3;
export const LONG_PAUSE = 1.0;
/** Below this recogniser confidence a word is reported as "unclear". */
export const UNCLEAR_P = 0.5;

const FILLERS: Record<string, string[]> = {
  en: ["um", "uh", "er", "erm", "hmm", "mm", "ah"],
  es: ["eh", "ehm", "em", "mmm", "este"],
  de: ["äh", "ähm", "öh", "öhm", "hm", "hmm", "mh"],
  ru: ["э", "ээ", "эээ", "эм", "мм", "хм"],
};

export interface FluencyMetrics {
  words: number;
  /** Seconds from the first to the last word. */
  speakingTime: number;
  /** Words per minute over the speaking time (pauses included). */
  speechRate: number;
  /** Words per minute while actually speaking (pauses excluded). */
  articulationRate: number;
  pauses: number;
  longPauses: number;
  /** Mean number of words between two pauses: the most robust single fluency measure. */
  meanLengthOfRun: number;
  /** Share of the speaking time spent producing speech. */
  phonationRatio: number;
  fillers: number;
  /** 0..1 indicator combining mean length of run, phonation ratio and long pauses. */
  score: number;
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
const norm = (w: string) => normalizeAnswer(w);

export function fluencyMetrics(t: Pick<Transcript, "words">, languageCode: string): FluencyMetrics {
  const words = t.words.filter((w) => norm(w.w) !== "");
  const fillerSet = new Set(FILLERS[languageCode] ?? []);
  const fillers = words.filter((w) => fillerSet.has(norm(w.w))).length;
  if (words.length < 2) {
    return { words: words.length, speakingTime: 0, speechRate: 0, articulationRate: 0, pauses: 0, longPauses: 0, meanLengthOfRun: words.length, phonationRatio: 0, fillers, score: 0 };
  }
  const speakingTime = Math.max(0.01, words.at(-1)!.end - words[0]!.start);
  let pauseTime = 0;
  let pauses = 0;
  let longPauses = 0;
  const runs: number[] = [];
  let run = 1;
  for (let i = 1; i < words.length; i++) {
    const gap = words[i]!.start - words[i - 1]!.end;
    if (gap >= PAUSE_MIN) {
      pauses++;
      pauseTime += gap;
      if (gap >= LONG_PAUSE) longPauses++;
      runs.push(run);
      run = 1;
    } else run++;
  }
  runs.push(run);
  const content = words.length - fillers;
  const mlr = runs.reduce((a, b) => a + b, 0) / runs.length;
  const phonation = clamp((speakingTime - pauseTime) / speakingTime);
  const longPerMin = longPauses / (speakingTime / 60);
  const score = clamp(0.5 * clamp(mlr / 8) + 0.3 * phonation + 0.2 * (1 - clamp(longPerMin / 6)) - 0.02 * fillers);
  return {
    words: content,
    speakingTime: round(speakingTime, 1),
    speechRate: Math.round((content / speakingTime) * 60),
    articulationRate: Math.round((content / Math.max(0.01, speakingTime - pauseTime)) * 60),
    pauses,
    longPauses,
    meanLengthOfRun: round(mlr, 1),
    phonationRatio: round(phonation),
    fillers,
    score: round(score),
  };
}

export interface ClarityMetrics {
  /** Mean recogniser confidence over the words, or null when the provider gives none. */
  meanConfidence: number | null;
  unclearWords: { word: string; p: number; start: number }[];
  /** 0..1 indicator, null without confidence data. */
  score: number | null;
}

export function clarityMetrics(t: Pick<Transcript, "words">): ClarityMetrics {
  const scored = t.words.filter((w): w is TranscriptWord & { p: number } => w.p !== null && norm(w.w) !== "");
  if (scored.length === 0) return { meanConfidence: null, unclearWords: [], score: null };
  const mean = scored.reduce((a, w) => a + w.p, 0) / scored.length;
  const unclear = scored.filter((w) => w.p < UNCLEAR_P);
  return {
    meanConfidence: round(mean),
    // Whisper attaches punctuation and a leading space to words: show the bare word.
    unclearWords: unclear.map((w) => ({ word: w.w.trim().replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, ""), p: w.p, start: w.start })),
    score: round(clamp(0.6 * mean + 0.4 * (1 - unclear.length / scored.length))),
  };
}

export type ReadAloudStatus = "ok" | "close" | "unclear" | "substituted" | "omitted" | "inserted";

export interface ReadAloudWord {
  expected: string | null;
  heard: string | null;
  status: ReadAloudStatus;
  p: number | null;
  start: number | null;
}

export interface ReadAloudResult {
  words: ReadAloudWord[];
  /** Share of the expected words read clearly and correctly (close = half credit). */
  accuracy: number;
}

/**
 * Word-level alignment (weighted edit distance) between the text to read and what the recogniser
 * heard. A substituted word is the strongest sign that a word was mispronounced (or misread);
 * "close" means the recogniser heard a nearly identical form (often a stress or vowel slip).
 */
export function alignReadAloud(expectedText: string, t: Pick<Transcript, "words">): ReadAloudResult {
  // Each written word ("I'm", "twenty-five,") may give several comparable tokens ("i", "m").
  const written = expectedText.split(/\s+/).filter(Boolean);
  const expected: { n: string; word: number }[] = [];
  written.forEach((w, word) => {
    for (const n of normalizeAnswer(w).split(" ")) if (n) expected.push({ n, word });
  });
  const heard = t.words.map((w) => ({ ...w, n: norm(w.w) })).filter((w) => w.n !== "");
  // Whisper may return a word with internal spaces after normalisation (e.g. "I'm" -> "i m"): split it.
  const hw: (TranscriptWord & { n: string })[] = [];
  for (const w of heard) for (const part of w.n.split(" ")) hw.push({ ...w, n: part });
  const n = expected.length;
  const m = hw.length;
  const sub = (a: string, b: string) => {
    if (a === b) return 0;
    const sim = similarity(stripDiacritics(a), stripDiacritics(b));
    return sim >= 0.75 ? 0.4 : 1;
  };
  const dp: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) dp[i]![j] = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + sub(expected[i - 1]!.n, hw[j - 1]!.n));
  const tokens: (ReadAloudWord & { word: number | null })[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && dp[i]![j] === dp[i - 1]![j - 1]! + sub(expected[i - 1]!.n, hw[j - 1]!.n)) {
      const e = expected[i - 1]!;
      const h = hw[j - 1]!;
      const cost = sub(e.n, h.n);
      const status: ReadAloudStatus = cost === 0 ? (h.p !== null && h.p < UNCLEAR_P ? "unclear" : "ok") : cost < 1 ? "close" : "substituted";
      tokens.push({ expected: e.n, heard: h.w, status, p: h.p, start: h.start, word: e.word });
      i--;
      j--;
    } else if (i > 0 && dp[i]![j] === dp[i - 1]![j]! + 1) {
      tokens.push({ expected: expected[i - 1]!.n, heard: null, status: "omitted", p: null, start: null, word: expected[i - 1]!.word });
      i--;
    } else {
      const h = hw[j - 1]!;
      tokens.push({ expected: null, heard: h.w, status: "inserted", p: h.p, start: h.start, word: null });
      j--;
    }
  }
  tokens.reverse();
  const credit = tokens.reduce((a, w) => a + (w.status === "ok" ? 1 : w.status === "close" || w.status === "unclear" ? 0.5 : 0), 0);

  // Back to the written words, as the learner saw them: the worst status of a word's tokens wins,
  // but a word only partly heard is "close", not omitted.
  const RANK: Record<ReadAloudStatus, number> = { ok: 0, unclear: 1, close: 2, substituted: 3, omitted: 4, inserted: 5 };
  const out: ReadAloudWord[] = [];
  let k = 0;
  for (let word = 0; word < written.length; word++) {
    const own: typeof tokens = [];
    while (k < tokens.length && (tokens[k]!.word === null || tokens[k]!.word! <= word)) {
      const tk = tokens[k]!;
      if (tk.word === null) out.push({ expected: null, heard: tk.heard, status: "inserted", p: tk.p, start: tk.start });
      else own.push(tk);
      k++;
    }
    if (own.length === 0) {
      out.push({ expected: written[word]!, heard: null, status: "ok", p: null, start: null }); // punctuation only, e.g. a dash
      continue;
    }
    let status = own.reduce<ReadAloudStatus>((a, x) => (RANK[x.status] > RANK[a] ? x.status : a), "ok");
    if (status === "omitted" && own.some((x) => x.status !== "omitted")) status = "close";
    const heardWords = [...new Set(own.map((x) => x.heard).filter((x): x is string => x !== null))];
    const ps = own.map((x) => x.p).filter((x): x is number => x !== null);
    out.push({ expected: written[word]!, heard: heardWords.length ? heardWords.join(" ") : null, status, p: ps.length ? Math.min(...ps) : null, start: own.find((x) => x.start !== null)?.start ?? null });
  }
  for (; k < tokens.length; k++) out.push({ expected: null, heard: tokens[k]!.heard, status: "inserted", p: tokens[k]!.p, start: tokens[k]!.start });
  return { words: out, accuracy: n === 0 ? 0 : round(credit / n) };
}
