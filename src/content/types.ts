/**
 * Content model for POLYGLOT courses.
 *
 * Courses are authored as typed data (one folder per language under `src/content/languages`),
 * validated with zod + pedagogical lint rules (`src/content/validate.ts`) and compiled into
 * database rows by `src/content/compile.ts`. Nothing here is language-specific: every
 * language declares its own writing system, phonology, grammar features and progression.
 */
import { z } from "zod";

export const CEFR_LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const SKILLS = ["reading", "listening", "speaking", "writing", "grammar", "vocabulary"] as const;
export const ERROR_TYPES = [
  "grammar",
  "lexical",
  "syntax",
  "spelling",
  "accent",
  "comprehension",
  "pronunciation",
  "script",
  "morphology",
  "semantic",
  "pragmatic",
  "naturalness",
] as const;

export const cefrSchema = z.enum(CEFR_LEVELS);
export const skillSchema = z.enum(SKILLS);
export const errorTypeSchema = z.enum(ERROR_TYPES);

/** Text written in the learner's native/interface language. `it` is mandatory in v1. */
export const localizedTextSchema = z
  .object({ it: z.string().min(1) })
  .catchall(z.string().min(1));
export type LocalizedText = z.infer<typeof localizedTextSchema>;

export const canDoSchema = z.object({ skill: skillSchema, text: localizedTextSchema });
export type CanDo = z.infer<typeof canDoSchema>;

/* ───────────── Language configuration ───────────── */

export const languageConfigSchema = z.object({
  script: z.object({
    code: z.string(), // ISO 15924, e.g. Latn, Cyrl, Jpan, Arab
    name: localizedTextSchema,
    direction: z.enum(["ltr", "rtl"]),
    usesSpaces: z.boolean(),
    hasLetterCase: z.boolean(),
    /** Romanization shown as a learning aid until the given level (inclusive). */
    romanization: z.object({ system: z.string(), shownUntil: cefrSchema }).optional(),
  }),
  speech: z.object({
    /** BCP-47 locale used for browser TTS / STT. */
    locale: z.string(),
    variants: z.array(z.object({ locale: z.string(), name: localizedTextSchema })),
  }),
  phonology: z.object({
    tonal: z.boolean(),
    tones: z.number().int().optional(),
    notes: localizedTextSchema,
  }),
  grammar: z.object({
    /** Free list of typological features, used to tailor exercises and tutor prompts. */
    features: z.array(z.string()),
    wordOrder: z.string(),
    notes: localizedTextSchema,
  }),
  orthography: z.object({
    diacritics: z.boolean(),
    /** Characters that are stripped before comparing answers (beyond standard punctuation). */
    extraIgnoredChars: z.string().default(""),
    /** Characters offered on the on-screen keyboard (e.g. ä ö ü ß, or the full Cyrillic layout). */
    keyboard: z.array(z.array(z.string())).default([]),
  }),
  registers: z.array(localizedTextSchema),
  /** Availability of authentic resources / speech technology for this language. */
  resourceLevel: z.enum(["high", "medium", "low"]),
  limitations: localizedTextSchema.optional(),
});
export type LanguageConfig = z.infer<typeof languageConfigSchema>;

/* ───────────── Explanations (theory) ───────────── */

const exampleSchema = z.object({
  target: z.string().min(1),
  reading: z.string().optional(),
  translation: localizedTextSchema,
  note: localizedTextSchema.optional(),
});

export const explanationBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: localizedTextSchema }),
  z.object({ type: z.literal("rule"), title: localizedTextSchema, text: localizedTextSchema }),
  z.object({ type: z.literal("examples"), title: localizedTextSchema.optional(), items: z.array(exampleSchema).min(1) }),
  z.object({
    type: z.literal("table"),
    caption: localizedTextSchema,
    headers: z.array(localizedTextSchema).min(2),
    rows: z.array(z.array(z.string())).min(1),
    /** Index of columns whose cells are in the target language (get a TTS button). */
    speakColumns: z.array(z.number().int()).default([]),
  }),
  z.object({ type: z.literal("tip"), text: localizedTextSchema }),
  z.object({ type: z.literal("culture"), text: localizedTextSchema }),
]);
export type ExplanationBlock = z.infer<typeof explanationBlockSchema>;

/* ───────────── Exercises ───────────── */

const commonErrorSchema = z.object({
  answer: z.string().min(1),
  errorType: errorTypeSchema,
  feedback: localizedTextSchema,
});

const base = {
  instruction: localizedTextSchema,
  /** The linguistic reasoning behind the correct answer. Shown after every answer. */
  explanation: localizedTextSchema,
};

export const exercisePayloadSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("choice"),
    ...base,
    prompt: z.string().min(1),
    /** Prompt written in the learner's language (e.g. "Come si dice 'grazie'?"). */
    promptIsNative: z.boolean().default(false),
    passage: z.string().optional(),
    /** Text read aloud by TTS (listening). */
    audio: z.string().optional(),
    options: z.array(z.string().min(1)).min(2).max(6),
    /** Options written in the learner's language (e.g. comprehension answers in Italian). */
    optionsNative: z.boolean().default(false),
    answer: z.number().int().min(0),
    optionFeedback: z
      .array(z.object({ option: z.number().int(), errorType: errorTypeSchema, feedback: localizedTextSchema }))
      .default([]),
  }),
  z.object({
    type: z.literal("cloze"),
    ...base,
    /** Sentence with exactly one "___" gap. */
    text: z.string().includes("___"),
    answers: z.array(z.string().min(1)).min(1),
    translation: localizedTextSchema.optional(),
    hint: localizedTextSchema.optional(),
    commonErrors: z.array(commonErrorSchema).default([]),
  }),
  z.object({
    type: z.literal("translate"),
    ...base,
    direction: z.literal("to_target"),
    source: localizedTextSchema,
    answers: z.array(z.string().min(1)).min(1),
    commonErrors: z.array(commonErrorSchema).default([]),
  }),
  z.object({
    type: z.literal("order"),
    ...base,
    tokens: z.array(z.string().min(1)).min(2),
    distractors: z.array(z.string().min(1)).default([]),
    alternatives: z.array(z.array(z.string().min(1))).default([]),
    translation: localizedTextSchema,
  }),
  z.object({
    type: z.literal("match"),
    ...base,
    pairs: z.array(z.object({ left: z.string().min(1), right: localizedTextSchema })).min(3).max(6),
  }),
  z.object({
    type: z.literal("dictation"),
    ...base,
    audio: z.string().min(1),
    answers: z.array(z.string().min(1)).min(1),
    translation: localizedTextSchema.optional(),
  }),
  z.object({
    type: z.literal("speak"),
    ...base,
    text: z.string().min(1),
    reading: z.string().optional(),
    translation: localizedTextSchema,
  }),
]);
export type ExercisePayload = z.infer<typeof exercisePayloadSchema>;
export type ExerciseType = ExercisePayload["type"];

export const exerciseDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  skill: skillSchema,
  topics: z.array(z.string()).min(1),
  cefr: cefrSchema.optional(),
  payload: exercisePayloadSchema,
});
export type ExerciseDef = z.input<typeof exerciseDefSchema>;

/* ───────────── Vocabulary ───────────── */

export const vocabDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  term: z.string().min(1),
  reading: z.string().optional(),
  pos: z.enum(["noun", "verb", "adjective", "adverb", "pronoun", "phrase", "interjection", "number", "preposition", "conjunction", "article", "particle", "character"]),
  gender: z.enum(["m", "f", "n", "mf"]).optional(),
  translation: localizedTextSchema,
  example: z.string().optional(),
  exampleTranslation: localizedTextSchema.optional(),
  notes: localizedTextSchema.optional(),
  /** IPA transcription (broad, between slashes), when verified. */
  ipa: z.string().optional(),
  details: z
    .object({
      /** Inflected forms worth learning, label → form (e.g. "plurale" → "die Häuser"). */
      forms: z.array(z.tuple([z.string(), z.string()])).default([]),
      collocations: z.array(z.string()).default([]),
      synonyms: z.array(z.string()).default([]),
      antonyms: z.array(z.string()).default([]),
      family: z.array(z.string()).default([]),
      register: z.enum(["neutral", "informal", "formal", "colloquial", "literary", "technical"]).default("neutral"),
      /** Rough frequency band: 1 = top 500 words … 5 = rare. */
      frequency: z.number().int().min(1).max(5).optional(),
      etymology: localizedTextSchema.optional(),
    })
    .optional(),
  tags: z.array(z.string()).default([]),
});
export type VocabDetails = NonNullable<z.output<typeof vocabDefSchema>["details"]>;
export type VocabDef = z.input<typeof vocabDefSchema>;

/** Exercise kinds generated deterministically from the (verified) lesson vocabulary. */
export const GENERATORS = ["meaning_choice", "listen_pick", "match", "produce"] as const;

export const lessonDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(["lesson", "unit_test"]).default("lesson"),
  title: localizedTextSchema,
  objectives: z.array(localizedTextSchema).min(1),
  explanation: z.array(explanationBlockSchema).default([]),
  vocab: z.array(vocabDefSchema).default([]),
  exercises: z.array(exerciseDefSchema).min(1),
  generate: z.array(z.enum(GENERATORS)).default([]),
  passThreshold: z.number().min(0.5).max(1).optional(),
  estimatedMinutes: z.number().int().min(3).max(60).default(10),
});
export type LessonDef = z.input<typeof lessonDefSchema>;

export const unitDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: localizedTextSchema,
  goal: localizedTextSchema,
  lessons: z.array(lessonDefSchema).min(1),
});
export type UnitDef = z.input<typeof unitDefSchema>;

export const moduleDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: localizedTextSchema,
  description: localizedTextSchema,
  units: z.array(unitDefSchema).min(1),
});
export type ModuleDef = z.input<typeof moduleDefSchema>;

export const levelDefSchema = z.object({
  cefr: cefrSchema,
  title: localizedTextSchema,
  description: localizedTextSchema,
  canDo: z.array(canDoSchema).min(1),
  /** Empty = level planned but content not yet published (shown honestly in the UI). */
  modules: z.array(moduleDefSchema).default([]),
});
export type LevelDef = z.input<typeof levelDefSchema>;

export const placementItemDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  cefr: cefrSchema.exclude(["A0"]),
  skill: skillSchema,
  payload: exercisePayloadSchema,
});
export type PlacementItemDef = z.input<typeof placementItemDefSchema>;

/* ───────────── Readings (Reading Studio) ───────────── */

/** A word glossed in a reading; `match` lists the inflected forms that occur in the text. */
export const glossaryEntrySchema = vocabDefSchema.extend({
  match: z.array(z.string().min(1)).default([]),
});

export const readingSourceSchema = z.discriminatedUnion("kind", [
  /** Written for the course by its authors. */
  z.object({ kind: z.literal("original") }),
  /** Authentic text in the public domain (author died more than 70 years ago). */
  z.object({ kind: z.literal("public_domain"), author: z.string().min(1), work: z.string().min(1), year: z.number().int() }),
  /** Authentic text under an open licence that allows reuse (e.g. CC BY 4.0): attribution is shown. */
  z.object({ kind: z.literal("licensed"), author: z.string().min(1), work: z.string().min(1), year: z.number().int().optional(), license: z.string().min(1), url: z.string().url() }),
]);

export const READING_GENRES = [
  "narrative", "dialogue", "article", "email", "letter", "informative", "biography", "history",
  "philosophy", "science", "literary", "argumentative", "essay", "interview", "blog",
] as const;

export const readingDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  cefr: cefrSchema.exclude(["A0"]),
  /** Title in the target language. */
  title: z.string().min(1),
  /** Italian title / short description. */
  subtitle: localizedTextSchema,
  genre: z.enum(READING_GENRES),
  source: readingSourceSchema,
  /** What the text trains: grammar in context and comprehension skills (Italian, shown to the learner). */
  objectives: z.object({ grammar: z.array(localizedTextSchema).min(1), comprehension: z.array(localizedTextSchema).min(1) }),
  /** Each paragraph: target-language text and its Italian translation (revealed on demand). */
  paragraphs: z.array(z.object({ text: z.string().min(1), translation: localizedTextSchema })).min(1),
  glossary: z.array(glossaryEntrySchema).min(3),
  /** Notes on structures in context: `anchor` must occur verbatim in the text. */
  notes: z.array(z.object({ anchor: z.string().min(1), kind: z.enum(["grammar", "vocabulary", "culture", "style"]), note: localizedTextSchema })).default([]),
  /** Comprehension questions (explicit and implicit meaning), graded on the server. */
  questions: z.array(exerciseDefSchema).min(3),
});
export type ReadingDef = z.input<typeof readingDefSchema>;
export type Reading = z.output<typeof readingDefSchema>;

export const courseDefSchema = z.object({
  code: z.string().regex(/^[a-z]{2,3}$/),
  name: localizedTextSchema,
  nativeName: z.string(),
  status: z.enum(["available", "beta", "planned"]),
  /** Bump whenever published content changes; stored with every row. */
  contentVersion: z.number().int().positive(),
  config: languageConfigSchema,
  levels: z.array(levelDefSchema).length(7),
  placement: z.array(placementItemDefSchema).default([]),
  /** Graded texts for the Reading Studio. */
  readings: z.array(readingDefSchema).default([]),
  /** Italian label for every topic tag used by the course's exercises (see content/topics.ts). */
  topicLabels: z.record(z.string(), z.string().min(1)).default({}),
});
export type CourseDef = z.input<typeof courseDefSchema>;
export type Course = z.output<typeof courseDefSchema>;
