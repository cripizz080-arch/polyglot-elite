/**
 * Compiles an authored course into flat, database-ready rows.
 *
 * Besides authored exercises, a lesson may request exercises GENERATED from its
 * vocabulary list. Generation is deterministic (seeded) and only recombines data that
 * a human already verified (terms + translations), so it cannot introduce incorrect
 * language — it never invents sentences.
 */
import { createHash } from "node:crypto";
import { courseDefSchema, type Course, type CourseDef, type ExercisePayload, type Listening, type ListeningTask, type LocalizedText, type Reading, type SpeakingTask, type WritingTask } from "./types";
import { VOICES, type VoiceKey } from "./voices";
import { LEVEL_DIFFICULTY, cefrIndex } from "./cefr";
import { seededRandom, shuffle } from "@/lib/text";
import type { Cefr, Skill } from "@/server/db/schema";

type Vocab = Course["levels"][number]["modules"][number]["units"][number]["lessons"][number]["vocab"][number];

export interface CompiledExercise {
  id: string;
  lessonId: string;
  position: number;
  skill: Skill;
  cefr: Cefr;
  topics: string[];
  payload: ExercisePayload;
  origin: "authored" | "generated";
}

export interface CompiledCourse {
  course: Course;
  levels: { id: string; cefr: Cefr; position: number; title: LocalizedText; description: LocalizedText; canDo: Course["levels"][number]["canDo"] }[];
  modules: { id: string; levelId: string; position: number; title: LocalizedText; description: LocalizedText }[];
  units: { id: string; moduleId: string; position: number; title: LocalizedText; goal: LocalizedText }[];
  lessons: {
    id: string;
    unitId: string;
    kind: "lesson" | "unit_test";
    position: number;
    courseOrder: number;
    title: LocalizedText;
    objectives: LocalizedText[];
    explanation: Course["levels"][number]["modules"][number]["units"][number]["lessons"][number]["explanation"];
    skills: Skill[];
    passThreshold: number;
    estimatedMinutes: number;
    cefr: Cefr;
  }[];
  exercises: CompiledExercise[];
  /** Lesson vocabulary and reading glossaries (lessonId null for glossary words). */
  vocab: (Vocab & { globalId: string; lessonId: string | null; cefr: Cefr })[];
  readings: CompiledReading[];
  listenings: CompiledListening[];
  writingTasks: CompiledWritingTask[];
  speakingTasks: CompiledSpeakingTask[];
  placement: { id: string; cefr: Cefr; skill: Skill; difficulty: number; payload: ExercisePayload }[];
  checksum: string;
  stats: Record<string, number>;
}

export interface CompiledReading {
  id: string;
  cefr: Cefr;
  title: string;
  subtitle: LocalizedText;
  genre: Reading["genre"];
  source: Reading["source"];
  objectives: Reading["objectives"];
  paragraphs: Reading["paragraphs"];
  notes: Reading["notes"];
  /** Glossary entries with the id of the vocab_items row they were published as. */
  glossary: { vocabId: string; term: string; match: string[] }[];
  questions: { id: string; skill: Skill; topics: string[]; payload: ExercisePayload }[];
  wordCount: number;
  position: number;
}

/** A writing task with its global id (`<lang>.w.<id>`) and its place in the level order. */
export type CompiledWritingTask = Omit<WritingTask, "id"> & { id: string; position: number };
/** A speaking task with its global id (`<lang>.s.<id>`) and its place in the level order. */
export type CompiledSpeakingTask = Omit<SpeakingTask, "id"> & { id: string; position: number };

export interface CompiledListening {
  id: string;
  cefr: Cefr;
  title: string;
  subtitle: LocalizedText;
  genre: Listening["genre"];
  source: Listening["source"];
  situation: LocalizedText;
  objectives: Listening["objectives"];
  pace: Listening["pace"];
  /** Speakers with the accent and credit of their voice (or of the recording). */
  speakers: { id: string; name: string; role?: LocalizedText; voice: string; accent: string; gender: "f" | "m" | null; credit: string }[];
  lines: Listening["lines"];
  audio: Listening["audio"];
  glossary: { vocabId: string; term: string; match: string[] }[];
  tasks: { id: string; kind: ListeningTask["kind"]; line: number | null; skill: Skill; topics: string[]; payload: ExercisePayload }[];
  wordCount: number;
  position: number;
}

const INSTR = {
  meaning: { it: "Che cosa significa?" },
  listen: { it: "Ascolta e scegli la parola che senti." },
  match: { it: "Abbina ogni parola alla sua traduzione." },
  produce: { it: "Scrivi nella lingua che stai imparando." },
} satisfies Record<string, LocalizedText>;

export function compileCourse(def: CourseDef): CompiledCourse {
  const course = courseDefSchema.parse(def);
  const code = course.code;
  const out: CompiledCourse = {
    course,
    levels: [],
    modules: [],
    units: [],
    lessons: [],
    exercises: [],
    vocab: [],
    readings: [],
    listenings: [],
    writingTasks: [],
    speakingTasks: [],
    placement: [],
    checksum: "",
    stats: {},
  };

  // Course-wide vocabulary, used as a distractor pool.
  const allVocab: Vocab[] = course.levels.flatMap((l) => l.modules.flatMap((m) => m.units.flatMap((u) => u.lessons.flatMap((ls) => ls.vocab))));

  let courseOrder = 0;
  course.levels.forEach((level, li) => {
    const levelId = `${code}.${level.cefr}`;
    out.levels.push({ id: levelId, cefr: level.cefr, position: li, title: level.title, description: level.description, canDo: level.canDo });
    level.modules.forEach((mod, mi) => {
      const moduleId = `${code}.${mod.id}`;
      out.modules.push({ id: moduleId, levelId, position: mi, title: mod.title, description: mod.description });
      mod.units.forEach((unit, ui) => {
        const unitId = `${code}.${unit.id}`;
        out.units.push({ id: unitId, moduleId, position: ui, title: unit.title, goal: unit.goal });
        unit.lessons.forEach((lesson, lsi) => {
          const lessonId = `${unitId}.${lesson.id}`;
          const rand = seededRandom(lessonId);
          const exercises: Omit<CompiledExercise, "position">[] = [];
          const gen = new Set(lesson.generate);
          const vocabTopic = `${code}.vocab.${unit.id}`;

          for (const v of lesson.vocab) {
            out.vocab.push({ ...v, globalId: `${code}.v.${v.id}`, lessonId, cefr: level.cefr });
          }

          const pick = (n: number) => shuffle(lesson.vocab, rand).slice(0, Math.min(n, lesson.vocab.length));
          const distractorsFor = (v: Vocab, n: number) => {
            const local = lesson.vocab.filter((x) => x.id !== v.id && x.pos === v.pos);
            const pool = local.length >= n ? local : [...local, ...allVocab.filter((x) => x.id !== v.id && !local.includes(x))];
            const seen = new Set([v.term, v.translation.it]);
            return shuffle(pool, rand).filter((x) => {
              if (seen.has(x.term) || seen.has(x.translation.it)) return false;
              seen.add(x.term);
              seen.add(x.translation.it);
              return true;
            }).slice(0, n);
          };
          const generated = (kind: string, v: Vocab | null, skill: Skill, payload: ExercisePayload, extraTopics: string[] = []) => ({
            id: `${lessonId}.g-${kind}${v ? `-${v.id}` : ""}`,
            lessonId,
            skill,
            cefr: level.cefr,
            topics: [vocabTopic, ...extraTopics],
            payload,
            origin: "generated" as const,
          });

          // 1) Recognition first (meaning choice + matching)…
          if (gen.has("meaning_choice")) {
            for (const v of pick(3)) {
              const d = distractorsFor(v, 3);
              if (d.length < 2) continue;
              const options = [v.translation.it, ...d.map((x) => x.translation.it)];
              exercises.push(
                generated("meaning", v, "vocabulary", {
                  type: "choice",
                  instruction: INSTR.meaning,
                  explanation: { it: `«${v.term}»${v.reading ? ` (${v.reading})` : ""} significa «${v.translation.it}».${v.notes ? " " + v.notes.it : ""}` },
                  prompt: v.term,
                  promptIsNative: false,
                  audio: v.term,
                  options,
                  optionsNative: true,
                  answer: 0,
                  optionFeedback: [],
                }),
              );
            }
          }
          if (gen.has("match") && lesson.vocab.length >= 3) {
            const items = pick(5);
            exercises.push(
              generated("match", null, "vocabulary", {
                type: "match",
                instruction: INSTR.match,
                explanation: { it: items.map((v) => `${v.term} = ${v.translation.it}`).join(" · ") },
                pairs: items.map((v) => ({ left: v.term, right: v.translation })),
              }),
            );
          }

          // 2) …then the authored, controlled practice…
          for (const ex of lesson.exercises) {
            exercises.push({ id: `${lessonId}.${ex.id}`, lessonId, skill: ex.skill, cefr: ex.cefr ?? level.cefr, topics: ex.topics, payload: ex.payload, origin: "authored" });
          }

          // 3) …then listening discrimination and free production.
          if (gen.has("listen_pick")) {
            for (const v of pick(2)) {
              const d = distractorsFor(v, 3);
              if (d.length < 2) continue;
              exercises.push(
                generated("listen", v, "listening", {
                  type: "choice",
                  instruction: INSTR.listen,
                  explanation: { it: `Hai sentito «${v.term}»${v.reading ? ` (${v.reading})` : ""}: «${v.translation.it}».` },
                  prompt: "🔊",
                  promptIsNative: true,
                  audio: v.term,
                  options: [v.term, ...d.map((x) => x.term)],
                  optionsNative: false,
                  answer: 0,
                  optionFeedback: [],
                }),
              );
            }
          }
          if (gen.has("produce")) {
            for (const v of pick(2)) {
              exercises.push(
                generated("produce", v, v.pos === "phrase" ? "writing" : "vocabulary", {
                  type: "translate",
                  instruction: INSTR.produce,
                  explanation: { it: `«${v.translation.it}» si dice «${v.term}»${v.reading ? ` (${v.reading})` : ""}.${v.notes ? " " + v.notes.it : ""}` },
                  direction: "to_target",
                  source: v.translation,
                  answers: [v.term, ...(v.reading ? [v.reading] : [])],
                  commonErrors: [],
                }),
              );
            }
          }

          exercises.forEach((e, position) => out.exercises.push({ ...e, position }));
          const skills = Array.from(new Set(exercises.map((e) => e.skill)));
          out.lessons.push({
            id: lessonId,
            unitId,
            kind: lesson.kind,
            position: lsi,
            courseOrder: courseOrder++,
            title: lesson.title,
            objectives: lesson.objectives,
            explanation: lesson.explanation,
            skills,
            passThreshold: lesson.passThreshold ?? (lesson.kind === "unit_test" ? 0.8 : 0.7),
            estimatedMinutes: lesson.estimatedMinutes,
            cefr: level.cefr,
          });
        });
      });
    });
  });

  for (const item of course.placement) {
    out.placement.push({
      id: `${code}.p.${item.id}`,
      cefr: item.cefr,
      skill: item.skill,
      difficulty: LEVEL_DIFFICULTY[item.cefr],
      payload: item.payload,
    });
  }

  // The library is shown from the easiest level up; within a level the authored order is kept.
  const readingsByLevel = [...course.readings].sort((a, b) => cefrIndex(a.cefr) - cefrIndex(b.cefr));
  readingsByLevel.forEach((r, position) => {
    const rid = `${code}.r.${r.id}`;
    const glossary = r.glossary.map(({ match, ...g }) => {
      const vocabId = `${code}.rv.${r.id}.${g.id}`;
      out.vocab.push({ ...g, globalId: vocabId, lessonId: null, cefr: r.cefr, tags: [...g.tags, `reading:${r.id}`] });
      return { vocabId, term: g.term, match: [g.term, ...match] };
    });
    out.readings.push({
      id: rid,
      cefr: r.cefr,
      title: r.title,
      subtitle: r.subtitle,
      genre: r.genre,
      source: r.source,
      objectives: r.objectives,
      paragraphs: r.paragraphs,
      notes: r.notes,
      glossary,
      questions: r.questions.map((q) => ({ id: `${rid}.${q.id}`, skill: q.skill, topics: q.topics, payload: q.payload })),
      wordCount: r.paragraphs.reduce((n, p) => n + p.text.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length, 0),
      position,
    });
  });

  const listeningsByLevel = [...course.listenings].sort((a, b) => cefrIndex(a.cefr) - cefrIndex(b.cefr));
  listeningsByLevel.forEach((l, position) => {
    const lid = `${code}.l.${l.id}`;
    const glossary = l.glossary.map(({ match, ...g }) => {
      const vocabId = `${code}.lv.${l.id}.${g.id}`;
      out.vocab.push({ ...g, globalId: vocabId, lessonId: null, cefr: l.cefr, tags: [...g.tags, `listening:${l.id}`] });
      return { vocabId, term: g.term, match: [g.term, ...match] };
    });
    const audio = l.audio;
    out.listenings.push({
      id: lid,
      cefr: l.cefr,
      title: l.title,
      subtitle: l.subtitle,
      genre: l.genre,
      source: l.source,
      situation: l.situation,
      objectives: l.objectives,
      pace: l.pace,
      speakers: l.speakers.map((sp) => {
        const v = VOICES[sp.voice as VoiceKey] as (typeof VOICES)[VoiceKey] | undefined;
        return audio.kind === "recording"
          ? { ...sp, accent: "registrazione autentica", gender: null, credit: `Registrazione: ${audio.author} (${audio.license})` }
          : { ...sp, accent: v?.accent ?? "?", gender: v?.gender ?? null, credit: v ? `${v.credit}. Licenza: ${v.license}.` : "" };
      }),
      lines: l.lines,
      audio,
      glossary,
      tasks: l.tasks.map((t) => ({ id: `${lid}.${t.id}`, kind: t.kind, line: t.line ?? null, skill: t.skill, topics: t.topics, payload: t.payload })),
      wordCount: l.lines.reduce((n, x) => n + x.text.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length, 0),
      position,
    });
  });

  [...course.writingTasks]
    .sort((a, b) => cefrIndex(a.cefr) - cefrIndex(b.cefr))
    .forEach((w, position) => out.writingTasks.push({ ...w, id: `${code}.w.${w.id}`, position }));
  [...course.speakingTasks]
    .sort((a, b) => cefrIndex(a.cefr) - cefrIndex(b.cefr))
    .forEach((t, position) => out.speakingTasks.push({ ...t, id: `${code}.s.${t.id}`, position }));

  out.stats = {
    levelsWithContent: course.levels.filter((l) => l.modules.length > 0).length,
    modules: out.modules.length,
    units: out.units.length,
    lessons: out.lessons.length,
    exercises: out.exercises.length,
    authoredExercises: out.exercises.filter((e) => e.origin === "authored").length,
    vocab: out.vocab.length,
    placementItems: out.placement.length,
    readings: out.readings.length,
    listenings: out.listenings.length,
    writingTasks: out.writingTasks.length,
    speakingTasks: out.speakingTasks.length,
  };
  out.checksum = createHash("sha256")
    .update(JSON.stringify({ lessons: out.lessons, exercises: out.exercises, vocab: out.vocab, placement: out.placement, readings: out.readings, listenings: out.listenings, writingTasks: out.writingTasks, speakingTasks: out.speakingTasks, config: course.config }))
    .digest("hex")
    .slice(0, 16);
  return out;
}
