/**
 * Small authoring DSL that keeps course files readable for linguists.
 * Every helper returns plain data validated later by the zod schemas.
 */
import type { ErrorType, Skill } from "@/server/db/schema";
import type { ExerciseDef, LocalizedText, VocabDef, PlacementItemDef } from "./types";

export const T = (it: string): LocalizedText => ({ it });

type Wrong = Record<number, [ErrorType, string]>;
type Errs = [answer: string, type: ErrorType, feedback: string][];

const DEFAULT_INSTR = {
  choice: "Scegli la risposta corretta.",
  cloze: "Completa la frase.",
  translate: "Traduci nella lingua che stai imparando.",
  order: "Metti le parole nell'ordine corretto.",
  match: "Abbina le coppie.",
  dictation: "Ascolta e scrivi ciò che senti.",
  speak: "Leggi ad alta voce.",
};

export function choice(
  id: string,
  skill: Skill,
  topics: string[],
  o: { q: string; options: string[]; answer?: number; why: string; native?: boolean; nativeOptions?: boolean; instr?: string; passage?: string; audio?: string; wrong?: Wrong },
): ExerciseDef {
  return {
    id,
    skill,
    topics,
    payload: {
      type: "choice",
      instruction: T(o.instr ?? DEFAULT_INSTR.choice),
      explanation: T(o.why),
      prompt: o.q,
      promptIsNative: o.native ?? false,
      passage: o.passage,
      audio: o.audio,
      options: o.options,
      optionsNative: o.nativeOptions ?? false,
      answer: o.answer ?? 0,
      optionFeedback: Object.entries(o.wrong ?? {}).map(([k, [errorType, fb]]) => ({ option: Number(k), errorType, feedback: T(fb) })),
    },
  };
}

export function cloze(
  id: string,
  skill: Skill,
  topics: string[],
  o: { text: string; answers: string[]; why: string; tr?: string; hint?: string; instr?: string; errors?: Errs },
): ExerciseDef {
  return {
    id,
    skill,
    topics,
    payload: {
      type: "cloze",
      instruction: T(o.instr ?? DEFAULT_INSTR.cloze),
      explanation: T(o.why),
      text: o.text,
      answers: o.answers,
      translation: o.tr ? T(o.tr) : undefined,
      hint: o.hint ? T(o.hint) : undefined,
      commonErrors: (o.errors ?? []).map(([answer, errorType, fb]) => ({ answer, errorType, feedback: T(fb) })),
    },
  };
}

export function translate(
  id: string,
  skill: Skill,
  topics: string[],
  o: { src: string; answers: string[]; why: string; instr?: string; errors?: Errs },
): ExerciseDef {
  return {
    id,
    skill,
    topics,
    payload: {
      type: "translate",
      direction: "to_target",
      instruction: T(o.instr ?? DEFAULT_INSTR.translate),
      explanation: T(o.why),
      source: T(o.src),
      answers: o.answers,
      commonErrors: (o.errors ?? []).map(([answer, errorType, fb]) => ({ answer, errorType, feedback: T(fb) })),
    },
  };
}

export function order(
  id: string,
  topics: string[],
  o: { tokens: string[]; tr: string; why: string; distractors?: string[]; alt?: string[][]; skill?: Skill; instr?: string },
): ExerciseDef {
  return {
    id,
    skill: o.skill ?? "grammar",
    topics,
    payload: {
      type: "order",
      instruction: T(o.instr ?? DEFAULT_INSTR.order),
      explanation: T(o.why),
      tokens: o.tokens,
      distractors: o.distractors ?? [],
      alternatives: o.alt ?? [],
      translation: T(o.tr),
    },
  };
}

export function match(id: string, topics: string[], pairs: [string, string][], why: string, skill: Skill = "vocabulary"): ExerciseDef {
  return {
    id,
    skill,
    topics,
    payload: {
      type: "match",
      instruction: T(DEFAULT_INSTR.match),
      explanation: T(why),
      pairs: pairs.map(([left, right]) => ({ left, right: T(right) })),
    },
  };
}

export function dictation(id: string, topics: string[], o: { audio: string; why: string; tr?: string; answers?: string[] }): ExerciseDef {
  return {
    id,
    skill: "listening",
    topics,
    payload: {
      type: "dictation",
      instruction: T(DEFAULT_INSTR.dictation),
      explanation: T(o.why),
      audio: o.audio,
      answers: o.answers ?? [o.audio],
      translation: o.tr ? T(o.tr) : undefined,
    },
  };
}

export function speak(id: string, topics: string[], o: { text: string; tr: string; why: string; reading?: string }): ExerciseDef {
  return {
    id,
    skill: "speaking",
    topics,
    payload: {
      type: "speak",
      instruction: T(DEFAULT_INSTR.speak),
      explanation: T(o.why),
      text: o.text,
      reading: o.reading,
      translation: T(o.tr),
    },
  };
}

export function vocab(
  id: string,
  term: string,
  pos: VocabDef["pos"],
  it: string,
  extra: {
    reading?: string;
    gender?: VocabDef["gender"];
    ex?: string;
    exIt?: string;
    notes?: string;
    tags?: string[];
    ipa?: string;
    forms?: [string, string][];
    coll?: string[];
    syn?: string[];
    ant?: string[];
    family?: string[];
    register?: "neutral" | "informal" | "formal" | "colloquial" | "literary" | "technical";
    freq?: number;
  } = {},
): VocabDef {
  const hasDetails = extra.forms || extra.coll || extra.syn || extra.ant || extra.family || extra.register || extra.freq;
  return {
    id,
    term,
    pos,
    translation: T(it),
    reading: extra.reading,
    gender: extra.gender,
    example: extra.ex,
    exampleTranslation: extra.exIt ? T(extra.exIt) : undefined,
    notes: extra.notes ? T(extra.notes) : undefined,
    ipa: extra.ipa,
    details: hasDetails
      ? {
          forms: extra.forms ?? [],
          collocations: extra.coll ?? [],
          synonyms: extra.syn ?? [],
          antonyms: extra.ant ?? [],
          family: extra.family ?? [],
          register: extra.register ?? "neutral",
          frequency: extra.freq,
        }
      : undefined,
    tags: extra.tags ?? [],
  };
}

/** Placement items reuse exercise helpers: `p(cefr, exerciseDef)`. */
export function p(cefr: PlacementItemDef["cefr"], ex: ExerciseDef): PlacementItemDef {
  return { id: ex.id, cefr, skill: ex.skill, payload: ex.payload };
}

/**
 * A reading-glossary entry: a vocabulary item plus the inflected forms that occur in the text
 * (`match`), so the reader can link "went" to "go" or "домой" to its entry.
 */
export function gloss(v: VocabDef, ...match: string[]): VocabDef & { match: string[] } {
  return { ...v, match };
}

/** Comprehension question for a reading (defaults: skill "reading", instruction for texts). */
export function rq(
  id: string,
  topics: string[],
  o: { q: string; options: string[]; answer?: number; why: string; native?: boolean; wrong?: Wrong },
): ExerciseDef {
  // Questions in Italian have Italian answers; questions in the target language have target-language answers.
  return choice(id, "reading", topics, { ...o, nativeOptions: o.native, instr: o.native ? "Rispondi in base al testo." : undefined });
}

/* ───────────── Listening Lab ───────────── */

type ListeningTaskDef = ExerciseDef & { kind: "gist" | "detail" | "conversation" | "inference" | "words" | "dictation"; line?: number };

const LISTEN_TOPIC = { gist: "globale", detail: "dettagli", conversation: "conversazione", inference: "inferenza", words: "parole", dictation: "dettato" } as const;

/**
 * Listening tasks for one course: `const L = listeningTasks("es")`, then
 * `L.q("t1", "gist", {...})`, `L.words("t5", {...})`, `L.dict("t6", 3, "text of line 3", "why")`.
 * Questions in Italian get Italian options (default); pass `native: false` to ask in the target language.
 */
export function listeningTasks(code: string) {
  const topic = (k: keyof typeof LISTEN_TOPIC) => [`${code}.ascolto.${LISTEN_TOPIC[k]}`];
  return {
    q(
      id: string,
      kind: "gist" | "detail" | "conversation" | "inference",
      o: { q: string; options: string[]; answer?: number; why: string; native?: boolean; targetOptions?: boolean; wrong?: Wrong },
    ): ListeningTaskDef {
      const native = o.native ?? true;
      return { ...choice(id, "listening", topic(kind), { ...o, native, nativeOptions: native && !o.targetOptions, instr: "Rispondi in base a ciò che hai ascoltato." }), kind };
    },
    words(id: string, o: { q?: string; options: string[]; heard: number[]; why: string }): ListeningTaskDef {
      return {
        id,
        skill: "listening",
        topics: topic("words"),
        kind: "words",
        payload: {
          type: "select",
          instruction: T("Seleziona tutte le parole che senti nella registrazione."),
          explanation: T(o.why),
          prompt: o.q ?? "Quali di queste parole vengono pronunciate?",
          promptIsNative: true,
          options: o.options,
          answers: o.heard,
          optionsNative: false,
        },
      };
    },
    dict(id: string, line: number, text: string, why: string, accept: string[] = []): ListeningTaskDef {
      return {
        ...dictation(id, topic("dictation"), { audio: text, answers: [text, ...accept], why }),
        payload: { type: "dictation", instruction: T("Ascolta la frase e scrivila parola per parola."), explanation: T(why), audio: text, answers: [text, ...accept] },
        kind: "dictation",
        line,
      };
    },
  };
}
