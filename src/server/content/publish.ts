/**
 * Publishes authored course content into the database (idempotent).
 * Refuses to publish content that fails validation. Rows removed from the source are
 * deleted; a release entry is recorded whenever the content checksum changes.
 */
import { and, eq, inArray, notInArray, sql, desc } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { compileCourse } from "@/content/compile";
import { validateCourse } from "@/content/validate";
import type { CourseDef } from "@/content/types";

/** Builds `{ col: excluded.col }` for every non-key column, for ON CONFLICT DO UPDATE. */
function excludedSet(table: PgTable, columns: string[]) {
  const cfg = (table as unknown as Record<symbol, Record<string, { name: string }>>)[Symbol.for("drizzle:Columns")]!;
  return Object.fromEntries(columns.map((c) => [c, sql.raw(`excluded."${cfg[c]!.name}"`)]));
}

export async function publishCourse(db: DB, def: CourseDef): Promise<{ code: string; changed: boolean; stats: Record<string, number> }> {
  const c = compileCourse(def);
  const report = validateCourse(c);
  if (report.errors.length) throw new Error(`Content for ${def.code} failed validation:\n- ${report.errors.join("\n- ")}`);
  const v = c.course.contentVersion;
  const code = c.course.code;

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
        .values(c.readings.map((r) => ({ ...r, languageCode: code, contentVersion: v })))
        .onConflictDoUpdate({
          target: s.readings.id,
          set: excludedSet(s.readings, ["cefr", "title", "subtitle", "genre", "source", "paragraphs", "notes", "glossary", "questions", "wordCount", "position", "contentVersion"]),
        });
    await tx.delete(s.readings).where(and(eq(s.readings.languageCode, code), c.readings.length ? notInArray(s.readings.id, c.readings.map((r) => r.id)) : sql`true`));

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
    await tx.delete(s.vocabItems).where(and(eq(s.vocabItems.languageCode, code), c.vocab.length ? notInArray(s.vocabItems.id, c.vocab.map((w) => w.globalId)) : sql`true`));
    await tx.delete(s.placementItems).where(and(eq(s.placementItems.languageCode, code), c.placement.length ? notInArray(s.placementItems.id, c.placement.map((x) => x.id)) : sql`true`));
    if (lessonIds.length) await tx.delete(s.lessons).where(and(inArray(s.lessons.id, langLessons), notInArray(s.lessons.id, lessonIds)));

    const [last] = await tx.select().from(s.contentReleases).where(eq(s.contentReleases.languageCode, code)).orderBy(desc(s.contentReleases.publishedAt)).limit(1);
    const changed = !last || last.checksum !== c.checksum;
    if (changed) await tx.insert(s.contentReleases).values({ languageCode: code, version: v, checksum: c.checksum, stats: c.stats });
    return { code, changed, stats: c.stats };
  });
}
