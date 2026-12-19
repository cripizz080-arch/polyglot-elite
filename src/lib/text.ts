/**
 * Text normalisation & comparison utilities used to grade free-text answers.
 * They are script-aware: no lower-casing assumptions for scripts without case,
 * no space-splitting for languages that do not use spaces.
 */

const PUNCTUATION = /[.,;:!?¡¿"“”«»„‚‘’'`´()[\]{}…\-–—_/\\。、！？「」『』（）・،؛؟]/g;

/** Unicode NFC + unified apostrophes + collapsed whitespace. */
export function canonical(s: string): string {
  return s
    .normalize("NFC")
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Normalisation used for grading: case-insensitive, punctuation-insensitive.
 * Apostrophes inside words are preserved as a space boundary so that
 * "I'm" ≈ "I m" but "Im" is still a spelling slip.
 */
export function normalizeAnswer(s: string, extraIgnored = ""): string {
  let out = canonical(s).toLocaleLowerCase();
  if (extraIgnored) {
    const escaped = extraIgnored.replace(/[\\^\]-]/g, "\\$&");
    out = out.replace(new RegExp(`[${escaped}]`, "g"), "");
  }
  out = out.replace(/(\p{L})'(\p{L})/gu, "$1 $2");
  out = out.replace(PUNCTUATION, " ");
  return out.replace(/\s+/g, " ").trim();
}

/** Removes combining diacritics (é → e, ñ → n) — used to detect accent-only mistakes. */
export function stripDiacritics(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .normalize("NFC");
}

/** Classic Levenshtein distance on code points. */
export function levenshtein(a: string, b: string): number {
  const A = Array.from(a);
  const B = Array.from(b);
  if (A.length === 0) return B.length;
  if (B.length === 0) return A.length;
  let prev = new Array<number>(B.length + 1);
  let cur = new Array<number>(B.length + 1);
  for (let j = 0; j <= B.length; j++) prev[j] = j;
  for (let i = 1; i <= A.length; i++) {
    cur[0] = i;
    for (let j = 1; j <= B.length; j++) {
      const cost = A[i - 1] === B[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[B.length]!;
}

/** Similarity in [0,1] based on edit distance. */
export function similarity(a: string, b: string): number {
  const max = Math.max(Array.from(a).length, Array.from(b).length);
  if (max === 0) return 1;
  return 1 - levenshtein(a, b) / max;
}

/** Splits into words (space-separated scripts) or characters (scripts without spaces). */
export function tokenize(s: string, usesSpaces: boolean): string[] {
  if (usesSpaces) return s.split(" ").filter(Boolean);
  return Array.from(s.replace(/\s+/g, ""));
}

export interface WordDiff {
  token: string;
  status: "ok" | "wrong" | "missing" | "extra";
}

/**
 * Word-level alignment (LCS) between the learner answer and the expected answer,
 * so the UI can highlight exactly which words are wrong or missing.
 */
export function diffTokens(given: string[], expected: string[]): WordDiff[] {
  const n = given.length;
  const m = expected.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i]![j] = given[i] === expected[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const out: WordDiff[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (given[i] === expected[j]) {
      out.push({ token: expected[j]!, status: "ok" });
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      out.push({ token: given[i]!, status: "extra" });
      i++;
    } else {
      out.push({ token: expected[j]!, status: "missing" });
      j++;
    }
  }
  while (i < n) out.push({ token: given[i++]!, status: "extra" });
  while (j < m) out.push({ token: expected[j++]!, status: "missing" });
  return out;
}

/** Deterministic PRNG (mulberry32) so generated exercises / shuffles are reproducible. */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
