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
  "punctuation",
  "register",
  "coherence",
  "fluency",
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
  /** Several correct options among distractors (e.g. "which of these words did you hear?"). */
  z.object({
    type: z.literal("select"),
    ...base,
    prompt: z.string().min(1),
    promptIsNative: z.boolean().default(true),
    options: z.array(z.string().min(1)).min(4).max(12),
    /** Indexes of every correct option. */
    answers: z.array(z.number().int().min(0)).min(1),
    optionsNative: z.boolean().default(false),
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

/* ───────────── Listenings (Listening Lab) ───────────── */

export const LISTENING_GENRES = ["dialogue", "monologue", "announcement", "interview", "news", "lecture", "voicemail", "podcast", "story"] as const;

/**
 * What each listening task trains:
 * gist = overall meaning; detail = specific information; conversation = who says what and how
 * speakers relate; inference = what is implied but not said; words = recognising words in the
 * sound stream; dictation = transcribing one line word by word.
 */
export const LISTENING_TASKS = ["gist", "detail", "conversation", "inference", "words", "dictation"] as const;
export const LISTENING_PACES = ["slow", "natural", "fast"] as const;

export const listeningTaskSchema = exerciseDefSchema.extend({
  kind: z.enum(LISTENING_TASKS),
  /** Dictation: index of the line the learner writes down (its audio is played on its own). */
  line: z.number().int().min(0).optional(),
});

export const listeningAudioSchema = z.discriminatedUnion("kind", [
  /** Rendered from the lines with the speakers' voices by `npm run audio:generate`. */
  z.object({ kind: z.literal("tts") }),
  /**
   * A real recording (file under `content-audio/<lang>/`), under a licence that allows reuse.
   * `timings` holds [start, end] in milliseconds for every line, for subtitles and line replay.
   */
  z.object({
    kind: z.literal("recording"),
    file: z.string().regex(/^[a-z0-9._-]+$/),
    author: z.string().min(1),
    license: z.string().min(1),
    url: z.string().url(),
    timings: z.array(z.tuple([z.number().int().min(0), z.number().int().min(0)])),
  }),
]);

export const listeningDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  cefr: cefrSchema.exclude(["A0"]),
  /** Title in the target language. */
  title: z.string().min(1),
  /** Italian title / short description. */
  subtitle: localizedTextSchema,
  genre: z.enum(LISTENING_GENRES),
  source: readingSourceSchema,
  /** Where and between whom the scene takes place (Italian), shown before listening. */
  situation: localizedTextSchema,
  objectives: z.object({ comprehension: z.array(localizedTextSchema).min(1), language: z.array(localizedTextSchema).default([]) }),
  /** Speaking rate the audio is rendered at; the learner can still slow it down or speed it up. */
  pace: z.enum(LISTENING_PACES).default("natural"),
  speakers: z.array(z.object({ id: z.string().regex(/^[a-z]+$/), name: z.string().min(1), voice: z.string().min(1), role: localizedTextSchema.optional() })).min(1),
  lines: z.array(z.object({ speaker: z.string(), text: z.string().min(1), translation: localizedTextSchema })).min(2),
  audio: listeningAudioSchema.default({ kind: "tts" }),
  /** Key words, offered before listening and addable to spaced repetition. */
  glossary: z.array(glossaryEntrySchema).min(2),
  tasks: z.array(listeningTaskSchema).min(4),
});
export type ListeningDef = z.input<typeof listeningDefSchema>;
export type Listening = z.output<typeof listeningDefSchema>;
export type ListeningTask = z.output<typeof listeningTaskSchema>;

/* ───────────── Writing Lab ───────────── */

export const WRITING_GENRES = [
  "sentences", "paragraph", "message", "email", "formal_letter", "story", "summary", "article", "review", "argumentative", "essay", "report",
] as const;
export const REGISTERS = ["informal", "neutral", "formal", "academic"] as const;

/** A phrase offered on request while writing or speaking, with its Italian meaning. */
export const usefulPhraseSchema = z.object({ text: z.string().min(1), translation: localizedTextSchema });

export const writingTaskDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  cefr: cefrSchema.exclude(["A0"]),
  genre: z.enum(WRITING_GENRES),
  /** Short Italian title. */
  title: localizedTextSchema,
  /** The task as a learner would read it in an exam, in the target language. */
  prompt: z.string().min(1),
  /** Italian version of the task, shown on request. */
  promptTranslation: localizedTextSchema,
  /** Content points the text must cover, in the target language (checked by the AI review). */
  points: z.array(z.string().min(1)).default([]),
  /** Source text for summaries and reactions, in the target language. */
  sourceText: z.string().min(1).optional(),
  register: z.enum(REGISTERS),
  words: z.object({ min: z.number().int().positive(), max: z.number().int().positive() }),
  /** Suggested time in minutes (also the time allowed when the task is used in an exam). */
  minutes: z.number().int().positive(),
  /** What the task trains (Italian), shown before writing. */
  focus: z.array(localizedTextSchema).min(1),
  usefulLanguage: z.array(usefulPhraseSchema).default([]),
  /** Names and words given in the task that the spelling check must accept. */
  acceptWords: z.array(z.string().min(1)).default([]),
  /** A model answer written for the course, shown only after the final submission. */
  modelAnswer: z.string().min(1),
});
export type WritingTaskDef = z.input<typeof writingTaskDefSchema>;
export type WritingTask = z.output<typeof writingTaskDefSchema>;

/* ───────────── Speaking Studio ───────────── */

/**
 * read_aloud = read a text (pronunciation, against the text); answer = reply to questions heard
 * one at a time (spontaneity); describe = describe a scene or situation; monologue = talk on a topic
 * following points; argue = defend a position; roleplay = conversation with the AI in a situation.
 */
export const SPEAKING_KINDS = ["read_aloud", "answer", "describe", "monologue", "argue", "roleplay"] as const;

export const speakingTaskDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  cefr: cefrSchema.exclude(["A0"]),
  kind: z.enum(SPEAKING_KINDS),
  title: localizedTextSchema,
  /** The instruction in the target language. */
  prompt: z.string().min(1),
  promptTranslation: localizedTextSchema,
  /** read_aloud: the text to read (no digits: write numbers in words). */
  text: z.string().min(1).optional(),
  /** answer: questions, heard one at a time (rendered with the course voices). */
  questions: z.array(z.object({ text: z.string().min(1), translation: localizedTextSchema })).default([]),
  /** describe / monologue / argue: points to cover, in the target language. */
  points: z.array(z.string().min(1)).default([]),
  /** roleplay: who the AI plays, who the learner plays, and what the learner must achieve (Italian). */
  roleplay: z.object({ aiRole: localizedTextSchema, learnerRole: localizedTextSchema, goal: localizedTextSchema, opening: z.string().min(1) }).optional(),
  /** Voice of the questions, the opening line and the model reading. */
  voice: z.string().min(1),
  register: z.enum(REGISTERS),
  /** Preparation time and speaking time per answer, in seconds. */
  prepSeconds: z.number().int().min(0),
  speakSeconds: z.number().int().positive(),
  focus: z.array(localizedTextSchema).min(1),
  usefulLanguage: z.array(usefulPhraseSchema).default([]),
  /** A model answer (not for read_aloud, whose model is the text itself), shown after the session. */
  modelAnswer: z.string().min(1).optional(),
});
export type SpeakingTaskDef = z.input<typeof speakingTaskDefSchema>;
export type SpeakingTask = z.output<typeof speakingTaskDefSchema>;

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
  /** Graded listenings for the Listening Lab. */
  listenings: z.array(listeningDefSchema).default([]),
  /** Writing tasks of the Writing Lab (also used by the Examination Center). */
  writingTasks: z.array(writingTaskDefSchema).default([]),
  /** Speaking tasks of the Speaking Studio (also used by the Examination Center). */
  speakingTasks: z.array(speakingTaskDefSchema).default([]),
  /** Italian label for every topic tag used by the course's exercises (see content/topics.ts). */
  topicLabels: z.record(z.string(), z.string().min(1)).default({}),
});
export type CourseDef = z.input<typeof courseDefSchema>;
export type Course = z.output<typeof courseDefSchema>;
