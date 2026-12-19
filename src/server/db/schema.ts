/**
 * POLYGLOT database schema (PostgreSQL, Drizzle ORM).
 *
 * Two families of tables:
 *  1. CONTENT  — languages, levels, modules, units, lessons, exercises, vocabulary,
 *                placement items. Authored in `src/content/**`, validated, then seeded.
 *                Every content row carries the `contentVersion` it was published with.
 *  2. LEARNER  — users, sessions, enrollments, progress, attempts, SRS cards, error
 *                patterns, assessments, tutor conversations, daily activity.
 *
 * Adding a language never requires a schema change: language-specific rules live in
 * `languages.config` (jsonb) and in the course content itself.
 */
import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  real,
  uuid,
  primaryKey,
  uniqueIndex,
  index,
  date,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import type {
  LanguageConfig,
  LocalizedText,
  ExercisePayload,
  ExplanationBlock,
  CanDo,
  VocabDetails,
} from "@/content/types";
import type { CompiledListening, CompiledReading, CompiledSpeakingTask, CompiledWritingTask } from "@/content/compile";
import type { ListeningAudio } from "@/content/listening-audio";
import type { LexiconData, ReadingAnalysis, ReadingProfile } from "@/content/nlp";

/* ───────────────────────────── CONTENT ───────────────────────────── */

export const languages = pgTable("languages", {
  code: text("code").primaryKey(), // BCP-47 primary subtag, e.g. "es", "ja", "ar"
  name: jsonb("name").$type<LocalizedText>().notNull(),
  nativeName: text("native_name").notNull(),
  status: text("status").$type<"available" | "beta" | "planned">().notNull(),
  config: jsonb("config").$type<LanguageConfig>().notNull(),
  contentVersion: integer("content_version").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Audit trail of published content releases (content is versioned per language). */
export const contentReleases = pgTable("content_releases", {
  id: uuid("id").primaryKey().defaultRandom(),
  languageCode: text("language_code").notNull().references(() => languages.code),
  version: integer("version").notNull(),
  checksum: text("checksum").notNull(),
  stats: jsonb("stats").$type<Record<string, number>>().notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
});

export const levels = pgTable(
  "levels",
  {
    id: text("id").primaryKey(), // e.g. "es.A0"
    languageCode: text("language_code").notNull().references(() => languages.code),
    cefr: text("cefr").$type<Cefr>().notNull(),
    title: jsonb("title").$type<LocalizedText>().notNull(),
    description: jsonb("description").$type<LocalizedText>().notNull(),
    canDo: jsonb("can_do").$type<CanDo[]>().notNull(),
    position: integer("position").notNull(),
    contentVersion: integer("content_version").notNull(),
  },
  (t) => [index("levels_lang_idx").on(t.languageCode)],
);

export const modules = pgTable("modules", {
  id: text("id").primaryKey(),
  levelId: text("level_id").notNull().references(() => levels.id, { onDelete: "cascade" }),
  title: jsonb("title").$type<LocalizedText>().notNull(),
  description: jsonb("description").$type<LocalizedText>().notNull(),
  position: integer("position").notNull(),
  contentVersion: integer("content_version").notNull(),
});

export const units = pgTable("units", {
  id: text("id").primaryKey(),
  moduleId: text("module_id").notNull().references(() => modules.id, { onDelete: "cascade" }),
  title: jsonb("title").$type<LocalizedText>().notNull(),
  goal: jsonb("goal").$type<LocalizedText>().notNull(),
  position: integer("position").notNull(),
  contentVersion: integer("content_version").notNull(),
});

export const lessons = pgTable("lessons", {
  id: text("id").primaryKey(),
  unitId: text("unit_id").notNull().references(() => units.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"lesson" | "unit_test">().notNull(),
  title: jsonb("title").$type<LocalizedText>().notNull(),
  objectives: jsonb("objectives").$type<LocalizedText[]>().notNull(),
  explanation: jsonb("explanation").$type<ExplanationBlock[]>().notNull(),
  skills: text("skills").array().$type<Skill[]>().notNull(),
  passThreshold: real("pass_threshold").notNull(),
  position: integer("position").notNull(),
  /** Global order inside the language course (used for sequential unlocking). */
  courseOrder: integer("course_order").notNull(),
  estimatedMinutes: integer("estimated_minutes").notNull(),
  contentVersion: integer("content_version").notNull(),
});

export const vocabItems = pgTable(
  "vocab_items",
  {
    id: text("id").primaryKey(), // e.g. "es.v.hola"
    languageCode: text("language_code").notNull().references(() => languages.code),
    lessonId: text("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
    term: text("term").notNull(),
    reading: text("reading"), // kana / pinyin / transliteration when relevant
    partOfSpeech: text("part_of_speech").notNull(),
    gender: text("gender"),
    translation: jsonb("translation").$type<LocalizedText>().notNull(),
    example: text("example"),
    exampleTranslation: jsonb("example_translation").$type<LocalizedText>(),
    notes: jsonb("notes").$type<LocalizedText>(),
    ipa: text("ipa"),
    details: jsonb("details").$type<VocabDetails>(),
    cefr: text("cefr").$type<Cefr>().notNull(),
    tags: text("tags").array().notNull(),
    contentVersion: integer("content_version").notNull(),
    /**
     * "course": published content (lessons, reading glossaries).
     * "personal": a word a learner saved from a text, with their own meaning; owned by them.
     */
    origin: text("origin").$type<"course" | "personal">().notNull().default("course"),
    ownerId: uuid("owner_id").references((): AnyPgColumn => users.id, { onDelete: "cascade" }),
    /** Where a personal word was met: text, sentence and lemma analysis. */
    context: jsonb("context").$type<VocabContext>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("vocab_lang_idx").on(t.languageCode), index("vocab_term_idx").on(t.term), index("vocab_owner_idx").on(t.ownerId)],
);

export interface VocabContext {
  /** Where the learner met or needed the word: a reading, or a correction of their own text or speech. */
  source: "reading" | "writing" | "speaking";
  readingId?: string;
  /** Writing submission or speaking session, for words saved from a correction. */
  refId?: string;
  /** Title of the text or task. */
  readingTitle: string;
  sentence: string;
  /** Form met in the text and its analysis, e.g. "fängt … an" → anfangen, verb, 3rd sing. present. */
  form: string;
  lemma: string;
  analysis: string | null;
}

/**
 * Dictionary data for every lemma met in the Reading Studio, imported from Wiktionary
 * (wiktextract, CC BY-SA 4.0) by scripts/nlp/analyze.py and published with the course.
 */
export const lexiconEntries = pgTable(
  "lexicon_entries",
  {
    languageCode: text("language_code").notNull().references(() => languages.code),
    lemma: text("lemma").notNull(),
    data: jsonb("data").$type<LexiconData>().notNull(),
    contentVersion: integer("content_version").notNull(),
  },
  (t) => [primaryKey({ columns: [t.languageCode, t.lemma] })],
);

export const exercises = pgTable(
  "exercises",
  {
    id: text("id").primaryKey(),
    lessonId: text("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    skill: text("skill").$type<Skill>().notNull(),
    cefr: text("cefr").$type<Cefr>().notNull(),
    topics: text("topics").array().notNull(),
    /** Full payload INCLUDING solution. Never sent to the client as is. */
    payload: jsonb("payload").$type<ExercisePayload>().notNull(),
    /** "authored" = written and reviewed by a human; "generated" = derived deterministically from verified vocabulary. */
    origin: text("origin").$type<"authored" | "generated">().notNull(),
    contentVersion: integer("content_version").notNull(),
  },
  (t) => [index("exercises_lesson_idx").on(t.lessonId)],
);

export const placementItems = pgTable(
  "placement_items",
  {
    id: text("id").primaryKey(),
    languageCode: text("language_code").notNull().references(() => languages.code),
    cefr: text("cefr").$type<Cefr>().notNull(),
    skill: text("skill").$type<Skill>().notNull(),
    /** Rasch difficulty (logits). */
    difficulty: real("difficulty").notNull(),
    payload: jsonb("payload").$type<ExercisePayload>().notNull(),
    contentVersion: integer("content_version").notNull(),
  },
  (t) => [index("placement_lang_idx").on(t.languageCode)],
);

/** Graded texts of the Reading Studio. `questions` holds full payloads INCLUDING solutions. */
export const readings = pgTable(
  "readings",
  {
    id: text("id").primaryKey(),
    languageCode: text("language_code").notNull().references(() => languages.code),
    cefr: text("cefr").$type<Cefr>().notNull(),
    title: text("title").notNull(),
    subtitle: jsonb("subtitle").$type<LocalizedText>().notNull(),
    genre: text("genre").$type<CompiledReading["genre"]>().notNull(),
    source: jsonb("source").$type<CompiledReading["source"]>().notNull(),
    paragraphs: jsonb("paragraphs").$type<CompiledReading["paragraphs"]>().notNull(),
    notes: jsonb("notes").$type<CompiledReading["notes"]>().notNull(),
    glossary: jsonb("glossary").$type<CompiledReading["glossary"]>().notNull(),
    questions: jsonb("questions").$type<CompiledReading["questions"]>().notNull(),
    wordCount: integer("word_count").notNull(),
    objectives: jsonb("objectives").$type<CompiledReading["objectives"]>().notNull().default({ grammar: [], comprehension: [] }),
    /** Reading time and lexical profile, computed from the NLP analysis. */
    profile: jsonb("profile").$type<ReadingProfile>(),
    /** Lemma, part of speech and features of every word (title first, then each paragraph). */
    analysis: jsonb("analysis").$type<ReadingAnalysis>(),
    position: integer("position").notNull(),
    contentVersion: integer("content_version").notNull(),
  },
  (t) => [index("readings_lang_idx").on(t.languageCode)],
);

/**
 * Listenings of the Listening Lab. `lines` is the transcript: it is only sent to a learner who asks
 * for subtitles or the transcript. `tasks` holds full payloads INCLUDING solutions.
 */
export const listenings = pgTable(
  "listenings",
  {
    id: text("id").primaryKey(),
    languageCode: text("language_code").notNull().references(() => languages.code),
    cefr: text("cefr").$type<Cefr>().notNull(),
    title: text("title").notNull(),
    subtitle: jsonb("subtitle").$type<LocalizedText>().notNull(),
    genre: text("genre").$type<CompiledListening["genre"]>().notNull(),
    source: jsonb("source").$type<CompiledListening["source"]>().notNull(),
    situation: jsonb("situation").$type<LocalizedText>().notNull(),
    objectives: jsonb("objectives").$type<CompiledListening["objectives"]>().notNull(),
    pace: text("pace").$type<CompiledListening["pace"]>().notNull(),
    speakers: jsonb("speakers").$type<CompiledListening["speakers"]>().notNull(),
    lines: jsonb("lines").$type<CompiledListening["lines"]>().notNull(),
    glossary: jsonb("glossary").$type<CompiledListening["glossary"]>().notNull(),
    tasks: jsonb("tasks").$type<CompiledListening["tasks"]>().notNull(),
    /** Rendered audio: file, duration, line timings and the recogniser check. */
    media: jsonb("media").$type<ListeningAudio>().notNull(),
    wordCount: integer("word_count").notNull(),
    position: integer("position").notNull(),
    contentVersion: integer("content_version").notNull(),
  },
  (t) => [index("listenings_lang_idx").on(t.languageCode)],
);

/** Writing Lab tasks (the whole compiled task in `data`; the model answer is never sent before submission). */
export const writingTasks = pgTable(
  "writing_tasks",
  {
    id: text("id").primaryKey(),
    languageCode: text("language_code").notNull().references(() => languages.code),
    cefr: text("cefr").$type<Cefr>().notNull(),
    genre: text("genre").$type<CompiledWritingTask["genre"]>().notNull(),
    data: jsonb("data").$type<CompiledWritingTask>().notNull(),
    position: integer("position").notNull(),
    contentVersion: integer("content_version").notNull(),
  },
  (t) => [index("writing_tasks_lang_idx").on(t.languageCode)],
);

/** Speaking Studio tasks, with the rendered audio of their questions / model reading (if any). */
export const speakingTasks = pgTable(
  "speaking_tasks",
  {
    id: text("id").primaryKey(),
    languageCode: text("language_code").notNull().references(() => languages.code),
    cefr: text("cefr").$type<Cefr>().notNull(),
    kind: text("kind").$type<CompiledSpeakingTask["kind"]>().notNull(),
    data: jsonb("data").$type<CompiledSpeakingTask>().notNull(),
    media: jsonb("media").$type<ListeningAudio>(),
    position: integer("position").notNull(),
    contentVersion: integer("content_version").notNull(),
  },
  (t) => [index("speaking_tasks_lang_idx").on(t.languageCode)],
);

/* ───────────────────────────── LEARNER ───────────────────────────── */

/** Where a submission or session comes from: the lab itself or an exam simulation. */
export type LabMode = "lab" | "exam";

/** One issue found in a learner's text (see services/writing.ts). Corrections stay on the server until revealed. */
export interface WritingIssue {
  id: string;
  offset: number;
  length: number;
  fragment: string;
  category: "grammar" | "lexical" | "syntax" | "spelling" | "punctuation" | "register" | "coherence" | "style";
  source: "languagetool" | "ai";
  ruleId: string | null;
  /** Hint in Italian that helps the learner find the fix without giving it away. */
  hint: string;
  /** LanguageTool's message, in the target language. */
  message: string | null;
  /** Explanation in Italian (AI review). */
  explanation: string | null;
  correction: string | null;
  revealed: boolean;
}

export interface WritingReview {
  /** 0..1 per criterion; null when that criterion could not be judged (no AI provider). */
  criteria: Record<"task" | "coherence" | "vocabulary" | "grammar" | "register", { score: number | null; comment: string | null }>;
  /** Automatic measures of the final text. */
  measures: { words: number; sentences: number; paragraphs: number; meanSentenceLength: number; lexicalVariety: number; connectors: string[]; errorsPer100Words: number };
  pointsCovered: { point: string; covered: boolean }[] | null;
  strengths: string[];
  priorities: string[];
  levelShown: Cefr | null;
  /** Issues found at the first check, fixed by the learner before submitting. */
  selfCorrected: number;
  /** True when the review used an AI provider; false = automatic measures only. */
  ai: boolean;
}

export const writingSubmissions = pgTable(
  "writing_submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    taskId: text("task_id").notNull().references(() => writingTasks.id, { onDelete: "cascade" }),
    mode: text("mode").$type<LabMode>().notNull().default("lab"),
    examAttemptId: uuid("exam_attempt_id"),
    text: text("text").notNull().default(""),
    /** Number of checks requested before submitting. */
    checks: integer("checks").notNull().default(0),
    /** Issues found at the first check (what the learner produced unaided). */
    firstIssues: jsonb("first_issues").$type<WritingIssue[]>(),
    /** Issues of the latest check. */
    issues: jsonb("issues").$type<WritingIssue[]>().notNull().default([]),
    /** Text of every check, for the learner's history. */
    drafts: jsonb("drafts").$type<{ text: string; at: string; issues: number }[]>().notNull().default([]),
    status: text("status").$type<"draft" | "submitted">().notNull().default("draft"),
    review: jsonb("review").$type<WritingReview>(),
    /** Overall score 0..1 of the submitted text. */
    score: real("score"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("writing_submissions_user_idx").on(t.userId, t.languageCode)],
);

export interface SpeakingCriterion {
  score: number | null;
  comment: string | null;
  source: "measured" | "ai" | null;
}

export interface SpeakingReport {
  criteria: Record<"grammar" | "vocabulary" | "fluency" | "coherence" | "pronunciation" | "appropriateness", SpeakingCriterion>;
  measures: { speakingTime: number; words: number; speechRate: number; meanLengthOfRun: number; longPauses: number; fillers: number; meanConfidence: number | null; readAccuracy: number | null };
  errors: { category: string; given: string; corrected: string | null; explanation: string | null; turn: number }[];
  unclearWords: string[];
  strengths: string[];
  priorities: string[];
  ai: boolean;
  /** CEFR level the performance shows, estimated by the AI. */
  levelShown?: Cefr | null;
  /** Turns where the learner spoke another language (detected by the recogniser). */
  wrongLanguageTurns: number[];
}

export const speakingSessions = pgTable(
  "speaking_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    taskId: text("task_id").notNull().references(() => speakingTasks.id, { onDelete: "cascade" }),
    mode: text("mode").$type<LabMode>().notNull().default("lab"),
    examAttemptId: uuid("exam_attempt_id"),
    status: text("status").$type<"active" | "done">().notNull().default("active"),
    report: jsonb("report").$type<SpeakingReport>(),
    score: real("score"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [index("speaking_sessions_user_idx").on(t.userId, t.languageCode)],
);

/** One recorded answer (the audio itself is never stored: only its transcript and measures). */
export const speakingTurns = pgTable(
  "speaking_turns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id").notNull().references(() => speakingSessions.id, { onDelete: "cascade" }),
    index: integer("index").notNull(),
    /** What the learner was answering: the question, the AI's line, or the task. */
    prompt: text("prompt").notNull(),
    transcript: text("transcript").notNull(),
    engine: text("engine").notNull(),
    /** Duration, fluency, clarity and (read aloud) word alignment. */
    measures: jsonb("measures").$type<Record<string, unknown>>().notNull(),
    issues: jsonb("issues").$type<{ category: string; fragment: string; message: string; replacements: string[] }[]>().notNull().default([]),
    /** AI analysis of the turn (corrections), when a provider is configured. */
    analysis: jsonb("analysis").$type<TutorAnalysis | null>(),
    /** Roleplay: the AI interlocutor's reply to this turn. */
    reply: text("reply"),
    detectedLanguage: text("detected_language"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("speaking_turns_session_idx").on(t.sessionId, t.index)],
);

/** Every call to the AI provider, for the per-user daily cap (cost control). */
export const aiUsage = pgTable(
  "ai_usage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").$type<"tutor" | "writing" | "speaking" | "exam">().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ai_usage_user_idx").on(t.userId, t.createdAt)],
);

/* ───────────── Examination Center ───────────── */

export type ExamSection = "reading" | "listening" | "writing" | "speaking";

/** What an exam is made of, fixed when it starts. Time limits in seconds. */
export interface ExamPlan {
  reading: { readingId: string; limitSec: number };
  listening: { listeningId: string; limitSec: number; maxPlays: number };
  writing: { taskId: string; limitSec: number };
  speaking: { taskId: string; limitSec: number };
}

export interface ExamSectionState {
  startedAt: string | null;
  submittedAt: string | null;
  /** Reading and listening: the answers given, by question id (decoded on submission). */
  answers?: Record<string, unknown>;
  /** Listening: plays of the recording. */
  plays?: number;
  /** Writing: the text being written (autosaved), then the submission id. */
  draft?: string;
  submissionId?: string | null;
  /** Speaking: the session id. */
  sessionId?: string | null;
  /** 0..1, null when the section could not be assessed. */
  score: number | null;
  /** Submitted after the time limit (answers given late are not counted). */
  overtime?: boolean;
  /** The score has no AI judgement (writing, speaking): content criteria were not assessed. */
  provisional?: boolean;
  /** Per question: score and type, for the weakness analysis. */
  items?: { id: string; kind: string; score: number; expected: string | null; answered?: boolean }[];
  note?: string | null;
}

export interface ExamResult {
  sections: Record<ExamSection, { score: number | null; passed: boolean | null; provisional: boolean }>;
  /** Mean of the four sections, null if one could not be assessed. */
  overall: number | null;
  passed: boolean | null;
  threshold: number;
  weaknesses: { section: ExamSection; label: string; detail: string }[];
  /** Level the AI saw in writing / speaking, when available. */
  levelsShown: Partial<Record<ExamSection, Cefr>>;
}

export const examAttempts = pgTable(
  "exam_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    level: text("level").$type<Cefr>().notNull(),
    status: text("status").$type<"active" | "done" | "abandoned">().notNull().default("active"),
    plan: jsonb("plan").$type<ExamPlan>().notNull(),
    sections: jsonb("sections").$type<Record<ExamSection, ExamSectionState>>().notNull(),
    result: jsonb("result").$type<ExamResult>(),
    score: real("score"),
    passed: boolean("passed"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [index("exam_attempts_user_idx").on(t.userId, t.languageCode, t.startedAt)],
);

/** Listening Lab: results per listening, and how much help the learner used. */
export const listeningProgress = pgTable(
  "listening_progress",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    listeningId: text("listening_id").notNull().references(() => listenings.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    /** Times the learner played the recording (whole or in part) before finishing the tasks. */
    plays: integer("plays").notNull().default(0),
    /** Slowest playback rate used (1 = natural speed). */
    minRate: real("min_rate").notNull().default(1),
    /** When subtitles or the transcript were first revealed: later answers no longer count as unaided. */
    transcriptAt: timestamp("transcript_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    /** Score of the first complete round (0..1): the one that counts for the learner model. */
    firstScore: real("first_score"),
    bestScore: real("best_score"),
    /** The first round was completed without subtitles or transcript. */
    unaided: boolean("unaided"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.listeningId] })],
);

/** Reading Studio: comprehension results per text. */
export const readingProgress = pgTable(
  "reading_progress",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    readingId: text("reading_id").notNull().references(() => readings.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    attempts: integer("attempts").notNull().default(0),
    /** First-attempt comprehension score (0..1): the one that counts for the learner model. */
    firstScore: real("first_score").notNull(),
    bestScore: real("best_score").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.readingId] })],
);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: text("display_name").notNull(),
  nativeLanguage: text("native_language").notNull().default("it"),
  dailyGoalXp: integer("daily_goal_xp").notNull().default(30),
  pace: text("pace").$type<"relaxed" | "regular" | "intensive">().notNull().default("regular"),
  timezone: text("timezone").notNull().default("Europe/Rome"),
  reminderEnabled: boolean("reminder_enabled").notNull().default(false),
  reminderTime: text("reminder_time").notNull().default("19:00"),
  activeLanguage: text("active_language"),
  /** When the learner agreed to microphone use for speech recognition (null = not given or withdrawn). */
  voiceConsentAt: timestamp("voice_consent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // sha256(token) — the raw token only lives in the cookie
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: text("id").primaryKey(), // sha256(token)
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
});

/** Failed login attempts, for brute-force throttling. */
export const authThrottle = pgTable("auth_throttle", {
  key: text("key").primaryKey(),
  failures: integer("failures").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const enrollments = pgTable(
  "enrollments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull().references(() => languages.code),
    /** Level estimated by the app (placement + course evidence). NOT an official certification. */
    estimatedLevel: text("estimated_level").$type<Cefr>(),
    placementStatus: text("placement_status").$type<"pending" | "completed" | "skipped">().notNull().default("pending"),
    xp: integer("xp").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("enrollments_user_lang_uq").on(t.userId, t.languageCode)],
);

export const placementSessions = pgTable("placement_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  languageCode: text("language_code").notNull().references(() => languages.code),
  status: text("status").$type<"active" | "completed" | "abandoned">().notNull().default("active"),
  responses: jsonb("responses").$type<PlacementResponse[]>().notNull().default([]),
  currentItemId: text("current_item_id"),
  result: jsonb("result").$type<PlacementResult>(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
    status: text("status").$type<"in_progress" | "completed">().notNull(),
    bestScore: real("best_score").notNull().default(0),
    attempts: integer("attempts").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonId] })],
);

export const lessonAttempts = pgTable(
  "lesson_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    /** Null for cross-lesson sessions (weak-point remediation). */
    lessonId: text("lesson_id").references(() => lessons.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    mode: text("mode").$type<"lesson" | "weak_points">().notNull().default("lesson"),
    /** Exercises served in this session, in order (answers to other exercises are rejected). */
    exerciseIds: text("exercise_ids").array().notNull(),
    /** Topics targeted by a remediation session. */
    focusTopics: text("focus_topics").array().notNull().default([]),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    score: real("score"),
    passed: boolean("passed"),
  },
  (t) => [index("lesson_attempts_user_idx").on(t.userId)],
);

export const exerciseAttempts = pgTable(
  "exercise_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    lessonAttemptId: uuid("lesson_attempt_id").references(() => lessonAttempts.id, { onDelete: "cascade" }),
    exerciseId: text("exercise_id").notNull(),
    languageCode: text("language_code").notNull(),
    skill: text("skill").$type<Skill>().notNull(),
    answer: jsonb("answer").notNull(),
    verdict: text("verdict").$type<Verdict>().notNull(),
    score: real("score").notNull(),
    errorType: text("error_type").$type<ErrorType>(),
    topics: text("topics").array().notNull(),
    responseMs: integer("response_ms"),
    /** First answer of this exercise inside the attempt (re-tries of mistakes do not count for the score). */
    firstTry: boolean("first_try").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("exercise_attempts_user_idx").on(t.userId, t.createdAt), index("exercise_attempts_la_idx").on(t.lessonAttemptId)],
);

/** Rolling mastery per skill (exponential moving average, 0..1). */
export const skillScores = pgTable(
  "skill_scores",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    skill: text("skill").$type<Skill>().notNull(),
    score: real("score").notNull(),
    evidence: integer("evidence").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.languageCode, t.skill] })],
);

/**
 * Level-tagged evidence for the dynamic CEFR estimate (src/server/engine/level-estimate.ts):
 * one row per graded activity, with the level of the material, the score and a weight.
 */
export const levelEvidence = pgTable(
  "level_evidence",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    skill: text("skill").$type<Skill>().notNull(),
    cefr: text("cefr").$type<Cefr>().notNull(),
    score: real("score").notNull(),
    weight: real("weight").notNull(),
    source: text("source").$type<EvidenceSource>().notNull(),
    refId: text("ref_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("level_evidence_user_lang_idx").on(t.userId, t.languageCode, t.createdAt)],
);

/** Mastery per linguistic topic (e.g. "es.grammar.ser-estar"); drives weak-point remediation. */
export const topicMastery = pgTable(
  "topic_mastery",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    topic: text("topic").notNull(),
    mastery: real("mastery").notNull(),
    correct: integer("correct").notNull().default(0),
    total: integer("total").notNull().default(0),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.languageCode, t.topic] })],
);

/** Recurring errors (aggregated by type + topic) — read by the AI tutor and the dashboard. */
export const errorPatterns = pgTable(
  "error_patterns",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    errorType: text("error_type").$type<ErrorType>().notNull(),
    topic: text("topic").notNull(),
    occurrences: integer("occurrences").notNull().default(0),
    lastExample: jsonb("last_example").$type<{ given: string; expected: string }>(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.languageCode, t.errorType, t.topic] })],
);

export const srsCards = pgTable(
  "srs_cards",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    vocabItemId: text("vocab_item_id").notNull().references(() => vocabItems.id, { onDelete: "cascade" }),
    state: text("state").$type<SrsState>().notNull().default("new"),
    stability: real("stability").notNull().default(0),
    difficulty: real("difficulty").notNull().default(0),
    due: timestamp("due", { withTimezone: true }).notNull().defaultNow(),
    lastReview: timestamp("last_review", { withTimezone: true }),
    reps: integer("reps").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    suspended: boolean("suspended").notNull().default(false),
    /** Texts and recordings in which the learner met the word (readings and listenings completed). */
    exposures: integer("exposures").notNull().default(0),
    /** Texts the learner produced with the word (Writing Lab, Speaking Studio). */
    uses: integer("uses").notNull().default(0),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("srs_user_vocab_uq").on(t.userId, t.vocabItemId), index("srs_due_idx").on(t.userId, t.languageCode, t.due)],
);

export const srsReviews = pgTable("srs_reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  cardId: uuid("card_id").notNull().references(() => srsCards.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(), // 1 again, 2 hard, 3 good, 4 easy
  mode: text("mode").$type<"recognition" | "production">().notNull(),
  elapsedDays: real("elapsed_days").notNull(),
  scheduledDays: real("scheduled_days").notNull(),
  responseMs: integer("response_ms"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const assessmentResults = pgTable(
  "assessment_results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    kind: text("kind").$type<"placement" | "unit_test" | "module_test" | "level_exam">().notNull(),
    refId: text("ref_id").notNull(),
    score: real("score").notNull(),
    perSkill: jsonb("per_skill").$type<Partial<Record<Skill, number>>>().notNull(),
    level: text("level").$type<Cefr>(),
    passed: boolean("passed").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("assessment_user_idx").on(t.userId, t.languageCode)],
);

export const dailyActivity = pgTable(
  "daily_activity",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    xp: integer("xp").notNull().default(0),
    exercises: integer("exercises").notNull().default(0),
    correct: integer("correct").notNull().default(0),
    reviews: integer("reviews").notNull().default(0),
    lessonsCompleted: integer("lessons_completed").notNull().default(0),
    activeSeconds: integer("active_seconds").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

export const achievements = pgTable(
  "achievements",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.code] })],
);

export const bookmarks = pgTable(
  "bookmarks",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").$type<"lesson" | "vocab">().notNull(),
    refId: text("ref_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.kind, t.refId] })],
);

export const tutorConversations = pgTable(
  "tutor_conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    mode: text("mode").$type<TutorMode>().notNull(),
    level: text("level").$type<Cefr>().notNull(),
    scenario: text("scenario"),
    title: text("title").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("tutor_conv_user_idx").on(t.userId)],
);

export const tutorMessages = pgTable(
  "tutor_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id").notNull().references(() => tutorConversations.id, { onDelete: "cascade" }),
    role: text("role").$type<"user" | "assistant">().notNull(),
    content: text("content").notNull(),
    analysis: jsonb("analysis").$type<TutorAnalysis>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("tutor_msg_conv_idx").on(t.conversationId, t.createdAt)],
);

/* ───────────────────────────── shared types ───────────────────────────── */

export type Cefr = "A0" | "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type Skill = "reading" | "listening" | "speaking" | "writing" | "grammar" | "vocabulary";
export type EvidenceSource = "lesson" | "reading" | "listening" | "writing" | "speaking" | "exam";
export type Verdict = "correct" | "almost" | "incorrect" | "skipped";
export type ErrorType =
  | "grammar"
  | "lexical"
  | "syntax"
  | "spelling"
  | "accent"
  | "comprehension"
  | "pronunciation"
  | "script"
  | "morphology"
  | "semantic"
  | "pragmatic"
  | "naturalness"
  | "punctuation"
  | "register"
  | "coherence"
  | "fluency";
export type SrsState = "new" | "learning" | "review" | "relearning";
export type TutorMode =
  | "free"
  | "everyday"
  | "roleplay"
  | "lesson"
  | "socratic"
  | "professor"
  | "native"
  | "examiner"
  | "philosophy"
  | "science"
  | "professional"
  | "academic"
  | "literature"
  | "history_politics"
  | "immersion";

export interface PlacementResponse {
  itemId: string;
  difficulty: number;
  skill: Skill;
  cefr: Cefr;
  correct: boolean;
  responseMs?: number;
}

export interface PlacementResult {
  theta: number;
  standardError: number;
  level: Cefr;
  perSkill: Partial<Record<Skill, { correct: number; total: number }>>;
  perLevel: Partial<Record<Cefr, { correct: number; total: number }>>;
  itemsAnswered: number;
}

export interface TutorCorrection {
  type: "grammar" | "morphology" | "syntax" | "lexical" | "semantic" | "pragmatic" | "spelling" | "phonetic" | "register" | "naturalness";
  original: string;
  corrected: string;
  explanation: string;
  rule: string;
  alternatives: string[];
  avoidTip: string;
}

export interface TutorAnalysis {
  corrections: TutorCorrection[];
  betterVersion: string | null;
  vocabularyTips: string[];
  nextStepHint: string | null;
}

export type WritingTaskRow = typeof writingTasks.$inferSelect;
export type WritingSubmissionRow = typeof writingSubmissions.$inferSelect;
export type SpeakingTaskRow = typeof speakingTasks.$inferSelect;
export type ExamAttemptRow = typeof examAttempts.$inferSelect;
