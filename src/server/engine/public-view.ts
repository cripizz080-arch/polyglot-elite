/**
 * Client-safe projection of an exercise: solutions are removed and option order is
 * shuffled deterministically per attempt, so the browser never receives the answer key
 * (except the text spoken by browser TTS in listening items — see docs/ARCHITECTURE.md).
 */
import type { ExercisePayload } from "@/content/types";
import { seededRandom, shuffle } from "@/lib/text";
import { t } from "./evaluate";

export type PublicExercise =
  | { type: "choice"; instruction: string; prompt: string; promptIsNative: boolean; optionsNative: boolean; passage?: string; audio?: string; options: { id: number; text: string }[] }
  | { type: "select"; instruction: string; prompt: string; promptIsNative: boolean; optionsNative: boolean; options: { id: number; text: string }[] }
  | { type: "cloze"; instruction: string; before: string; after: string; translation?: string; hint?: string }
  | { type: "translate"; instruction: string; source: string }
  | { type: "order"; instruction: string; tokens: { id: number; text: string }[]; translation: string }
  | { type: "match"; instruction: string; left: { id: number; text: string }[]; right: { id: number; text: string }[] }
  /** `clip`: a stretch of a recorded audio file (Listening Lab); `audio` is then empty, so the text stays secret. */
  | { type: "dictation"; instruction: string; audio: string; translation?: string; clip?: { src: string; start: number; end: number } }
  | { type: "speak"; instruction: string; text: string; reading?: string; translation: string };

export function toPublic(p: ExercisePayload, seed: string, lang: string): PublicExercise {
  const rand = seededRandom(seed);
  const instruction = t(p.instruction, lang);
  switch (p.type) {
    case "choice":
      return {
        type: "choice",
        instruction,
        prompt: p.prompt,
        promptIsNative: p.promptIsNative,
        optionsNative: p.optionsNative,
        passage: p.passage,
        audio: p.audio,
        options: shuffle(p.options.map((text, id) => ({ id, text })), rand),
      };
    case "select":
      return {
        type: "select",
        instruction,
        prompt: p.prompt,
        promptIsNative: p.promptIsNative,
        optionsNative: p.optionsNative,
        options: shuffle(p.options.map((text, id) => ({ id, text })), rand),
      };
    case "cloze": {
      const [before, after] = p.text.split("___") as [string, string];
      return { type: "cloze", instruction, before, after, translation: p.translation ? t(p.translation, lang) : undefined, hint: p.hint ? t(p.hint, lang) : undefined };
    }
    case "translate":
      return { type: "translate", instruction, source: t(p.source, lang) };
    case "order": {
      let texts = shuffle([...p.tokens, ...p.distractors], rand);
      // never serve the tokens already in the correct order
      if (texts.slice(0, p.tokens.length).every((tk, i) => tk === p.tokens[i])) texts = [...texts.slice(1), texts[0]!];
      // ids are positions in the shuffled list: they carry no information about the solution
      return { type: "order", instruction, tokens: texts.map((text, id) => ({ id, text })), translation: t(p.translation, lang) };
    }
    case "match":
      return {
        type: "match",
        instruction,
        left: p.pairs.map((x, id) => ({ id, text: x.left })),
        // right ids are shuffled positions; decodeAnswer() maps them back server-side
        right: matchOrder(seed, p.pairs.length).map((orig, id) => ({ id, text: t(p.pairs[orig]!.right, lang) })),
      };
    case "dictation":
      return { type: "dictation", instruction, audio: p.audio, translation: p.translation ? t(p.translation, lang) : undefined };
    case "speak":
      return { type: "speak", instruction, text: p.text, reading: p.reading, translation: t(p.translation, lang) };
  }
}

/** Secret, per-attempt order of the right-hand column of a match exercise. */
function matchOrder(seed: string, n: number): number[] {
  return shuffle(
    Array.from({ length: n }, (_, i) => i),
    seededRandom(`${seed}:match`),
  );
}

/**
 * Converts an answer expressed with public ids back to solution indices.
 * Only match exercises use opaque ids; every other answer is returned unchanged.
 */
export function decodeAnswer(p: ExercisePayload, seed: string, answer: unknown): unknown {
  if (p.type !== "match" || !answer || typeof answer !== "object") return answer;
  const pairs = (answer as { pairs?: unknown }).pairs;
  if (!Array.isArray(pairs)) return answer;
  const order = matchOrder(seed, p.pairs.length);
  return {
    pairs: pairs.map((pair) =>
      Array.isArray(pair) && typeof pair[1] === "number" && Number.isInteger(pair[1]) && pair[1] >= 0 && pair[1] < order.length ? [pair[0], order[pair[1]]] : [pair?.[0], -1],
    ),
  };
}
