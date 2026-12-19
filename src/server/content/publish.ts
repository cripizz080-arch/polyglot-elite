/**
 * Publishes authored course content into the database (idempotent).
 * Refuses to publish content that fails validation. Rows removed from the source are
 * deleted; a release entry is recorded whenever the content checksum changes.
 */
import { and, eq, inArray, isNull, notInArray, sql, desc } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { compileCourse } from "@/content/compile";
import { validateCourse, validateListeningAudio, validateNlp } from "@/content/validate";
import { loadAudioManifest, speakingAudioKey, type AudioManifest } from "@/content/listening-audio";
import type { CourseDef } from "@/content/types";
import { loadCourseNlp, readingProfile, type CourseNlp } from "@/content/nlp";
import { createHash } from "node:crypto";
import { readingHash } from "@/content/reading-hash";

/** Builds `{ col: excluded.col }` for every non-key column, for ON CONFLICT DO UPDATE. */
function excludedSet(table: PgTable, columns: string[]) {
  const cfg = (table as unknown as Record<symbol, Record<string, { name: string }>>)[Symbol.for("drizzle:Columns")]!;
  return Object.fromEntries(columns.map((c) => [c, sql.raw(`excluded."${cfg[c]!.name}"`)]));
}

export async function publishCourse(
  db: DB,
  def: CourseDef,
  nlp: CourseNlp | null = loadCourseNlp(def.code),
  audio: AudioManifest | null = loadAudioManifest(def.code),
): Promise<{ code: string; changed: boolean; stats: Record<string, number> }> {
  const c = compileCourse(def);
  const report = validateCourse(c);
  report.errors.push(...validateNlp(c, nlp, readingHash).errors);
  report.errors.push(...validateListeningAudio(c, audio).errors);
  if (report.errors.length) throw new Error(`Content for ${def.code} failed validation:\n- ${report.errors.join("\n- ")}`);
  const textNlp = (id: string) => nlp?.texts[id.slice(`${def.code}.r.`.length)];
  const v = c.course.contentVersion;
  const code = c.course.code;
  // The release checksum covers the generated analysis too: re-running the NLP pipeline is a content change.
  // ...and so does the audio: a re-rendered recording is a new release.
  const checksum = nlp || audio ? createHash("sha256").update(c.checksum).update(JSON.stringify(nlp ?? null)).update(JSON.stringify(audio?.audio ?? null)).digest("hex") : c.checksum;

  return db.transaction(async (tx) => {
    await tx
      .insert(s.languages)
      .values({ code, name: c.course.name, nativeName: c.course.nativeName, status: c.course.status, config: c.course.config, contentVersion: v })
      .onConflictDoUpdate({ target: s.languages.code, set: { ...excludedSet(s.languages, ["name", "nativeName", "status", "config", "contentVersion"]), updatedAt: sql`now()` } });

    if (c.levels.length)
      await tx
        .insert(s.levels)
        .values(c.levels.map((l) => ({ id: l.id, languageCode: code, cefr: l.cefr, title: l.title, description: l.description, canDo: l.canDo, position: l.position, contentVersion: v })))
        .onConflictDoUpdate({ target: s.levels.id, set: excludedSet(s.levels, ["cefr", "title", "description", "canDo", "position", "contentVersion"]) });

    if (c.modules.length)
      await tx
        .insert(s.modules)
        .values(c.modules.map((m) => ({ ...m, contentVersion: v })))
        .onConflictDoUpdate({ target: s.modules.id, set: excludedSet(s.modules, ["levelId", "title", "description", "position", "contentVersion"]) });

    if (c.units.length)
      await tx
        .insert(s.units)
        .values(c.units.map((u) => ({ ...u, contentVersion: v })))
        .onConflictDoUpdate({ target: s.units.id, set: excludedSet(s.units, ["moduleId", "title", "goal", "position", "contentVersion"]) });

    if (c.lessons.length)
      await tx
        .insert(s.lessons)
        .values(c.lessons.map(({ cefr: _cefr, ...l }) => ({ ...l, contentVersion: v })))
        .onConflictDoUpdate({
          target: s.lessons.id,
          set: excludedSet(s.lessons, ["unitId", "kind", "title", "objectives", "explanation", "skills", "passThreshold", "position", "courseOrder", "estimatedMinutes", "contentVersion"]),
        });

    if (c.vocab.length)
      await tx
        .insert(s.vocabItems)
        .values(
          c.vocab.map((w) => ({
            id: w.globalId,
            languageCode: code,
            lessonId: w.lessonId,
            term: w.term,
            reading: w.reading ?? null,
            partOfSpeech: w.pos,
            gender: w.gender ?? null,
            translation: w.translation,
            example: w.example ?? null,
            exampleTranslation: w.exampleTranslation ?? null,
            notes: w.notes ?? null,
            ipa: w.ipa ?? null,
            details: w.details ?? null,
            cefr: w.cefr,
            tags: w.tags,
            contentVersion: v,
          })),
        )
        .onConflictDoUpdate({
          target: s.vocabItems.id,
          set: excludedSet(s.vocabItems, ["lessonId", "term", "reading", "partOfSpeech", "gender", "translation", "example", "exampleTranslation", "notes", "ipa", "details", "cefr", "tags", "contentVersion"]),
        });

    if (c.exercises.length)
      await tx
        .insert(s.exercises)
        .values(c.exercises.map((e) => ({ ...e, contentVersion: v })))
        .onConflictDoUpdate({ target: s.exercises.id, set: excludedSet(s.exercises, ["lessonId", "position", "skill", "cefr", "topics", "payload", "origin", "contentVersion"]) });

    if (c.placement.length)
      await tx
        .insert(s.placementItems)
        .values(c.placement.map((pi) => ({ ...pi, languageCode: code, contentVersion: v })))
        .onConflictDoUpdate({ target: s.placementItems.id, set: excludedSet(s.placementItems, ["cefr", "skill", "difficulty", "payload", "contentVersion"]) });

    if (c.readings.length)
      await tx
        .insert(s.readings)
        .values(
          c.readings.map((r) => {
            const a = textNlp(r.id)!;
            return {
              ...r,
              languageCode: code,
              profile: readingProfile(r.cefr as Exclude<typeof r.cefr, "A0">, r.wordCount, a.stats),
              analysis: { title: a.title, paragraphs: a.paragraphs },
              contentVersion: v,
            };
          }),
        )
        .onConflictDoUpdate({
          target: s.readings.id,
          set: excludedSet(s.readings, ["cefr", "title", "subtitle", "genre", "source", "objectives", "paragraphs", "notes", "glossary", "questions", "wordCount", "profile", "analysis", "position", "contentVersion"]),
        });
    await tx.delete(s.readings).where(and(eq(s.readings.languageCode, code), c.readings.length ? notInArray(s.readings.id, c.readings.map((r) => r.id)) : sql`true`));

    if (c.listenings.length)
      await tx
        .insert(s.listenings)
        .values(c.listenings.map((l) => ({ ...l, languageCode: code, media: audio!.audio[l.id.slice(`${code}.l.`.length)]!, contentVersion: v })))
        .onConflictDoUpdate({
          target: s.listenings.id,
          set: excludedSet(s.listenings, ["cefr", "title", "subtitle", "genre", "source", "situation", "objectives", "pace", "speakers", "lines", "glossary", "tasks", "media", "wordCount", "position", "contentVersion"]),
        });
    await tx.delete(s.listenings).where(and(eq(s.listenings.languageCode, code), c.listenings.length ? notInArray(s.listenings.id, c.listenings.map((l) => l.id)) : sql`true`));

    if (c.writingTasks.length)
      await tx
        .insert(s.writingTasks)
        .values(c.writingTasks.map((w) => ({ id: w.id, languageCode: code, cefr: w.cefr, genre: w.genre, data: w, position: w.position, contentVersion: v })))
        .onConflictDoUpdate({ target: s.writingTasks.id, set: excludedSet(s.writingTasks, ["cefr", "genre", "data", "position", "contentVersion"]) });
    await tx.delete(s.writingTasks).where(and(eq(s.writingTasks.languageCode, code), c.writingTasks.length ? notInArray(s.writingTasks.id, c.writingTasks.map((w) => w.id)) : sql`true`));

    if (c.speakingTasks.length)
      await tx
        .insert(s.speakingTasks)
        .values(
          c.speakingTasks.map((t) => ({
            id: t.id,
            languageCode: code,
            cefr: t.cefr,
            kind: t.kind,
            data: t,
            media: audio?.audio[speakingAudioKey(t.id.slice(`${code}.s.`.length))] ?? null,
            position: t.position,
            contentVersion: v,
          })),
        )
        .onConflictDoUpdate({ target: s.speakingTasks.id, set: excludedSet(s.speakingTasks, ["cefr", "kind", "data", "media", "position", "contentVersion"]) });
    await tx.delete(s.speakingTasks).where(and(eq(s.speakingTasks.languageCode, code), c.speakingTasks.length ? notInArray(s.speakingTasks.id, c.speakingTasks.map((t) => t.id)) : sql`true`));

    // Dictionary data for the lemmas of the texts (Wiktionary), replaced as a whole.
    const lexicon = Object.entries(nlp?.lexicon ?? {});
    for (let i = 0; i < lexicon.length; i += 500)
      await tx
        .insert(s.lexiconEntries)
        .values(lexicon.slice(i, i + 500).map(([lemma, data]) => ({ languageCode: code, lemma, data, contentVersion: v })))
        .onConflictDoUpdate({ target: [s.lexiconEntries.languageCode, s.lexiconEntries.lemma], set: excludedSet(s.lexiconEntries, ["data", "contentVersion"]) });
    await tx.delete(s.lexiconEntries).where(and(eq(s.lexiconEntries.languageCode, code), lexicon.length ? notInArray(s.lexiconEntries.lemma, lexicon.map(([l]) => l)) : sql`true`));

    // Remove rows that no longer exist in the source (children first).
    const lessonIds = c.lessons.map((l) => l.id);
    const langLessons = tx
      .select({ id: s.lessons.id })
      .from(s.lessons)
      .innerJoin(s.units, eq(s.lessons.unitId, s.units.id))
      .innerJoin(s.modules, eq(s.units.moduleId, s.modules.id))
      .innerJoin(s.levels, eq(s.modules.levelId, s.levels.id))
      .where(eq(s.levels.languageCode, code));
    await tx.delete(s.exercises).where(and(inArray(s.exercises.lessonId, langLessons), c.exercises.length ? notInArray(s.exercises.id, c.exercises.map((e) => e.id)) : sql`true`));
    // Personal words saved by learners are never touched by publishing.
    await tx.delete(s.vocabItems).where(and(eq(s.vocabItems.languageCode, code), isNull(s.vocabItems.ownerId), c.vocab.length ? notInArray(s.vocabItems.id, c.vocab.map((w) => w.globalId)) : sql`true`));
    await tx.delete(s.placementItems).where(and(eq(s.placementItems.languageCode, code), c.placement.length ? notInArray(s.placementItems.id, c.placement.map((x) => x.id)) : sql`true`));
    if (lessonIds.length) await tx.delete(s.lessons).where(and(inArray(s.lessons.id, langLessons), notInArray(s.lessons.id, lessonIds)));

    const [last] = await tx.select().from(s.contentReleases).where(eq(s.contentReleases.languageCode, code)).orderBy(desc(s.contentReleases.publishedAt)).limit(1);
    const changed = !last || last.checksum !== checksum;
    if (changed) await tx.insert(s.contentReleases).values({ languageCode: code, version: v, checksum, stats: c.stats });
    return { code, changed, stats: c.stats };
  });
}
