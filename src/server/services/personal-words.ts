/**
 * Words saved from a correction of the learner's own text (Writing Lab) or speech (Speaking
 * Studio): the corrected word or expression, with the meaning the learner writes for it, becomes a
 * personal vocabulary item and enters spaced repetition, like a word saved from a reading.
 */
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { newCard } from "@/server/engine/fsrs";
import { lemmaKey } from "@/lib/morphology";
import { getEnrollment, LearningError } from "./learning";

type User = typeof s.users.$inferSelect;

export async function saveCorrectionWord(
  db: DB,
  user: User,
  input: { source: "writing" | "speaking"; refId: string; term: string; meaning: string; example?: string | null },
): Promise<{ vocabId: string; created: boolean }> {
  const term = input.term.trim();
  const meaning = input.meaning.trim();
  if (!term || !meaning) throw new LearningError("invalid", "Scrivi la parola e il suo significato.");

  // The word must come from one of the learner's own evaluated texts or sessions.
  let languageCode: string;
  let cefr: s.Cefr;
  let title: string;
  if (input.source === "writing") {
    const sub = await db.query.writingSubmissions.findFirst({ where: and(eq(s.writingSubmissions.id, input.refId), eq(s.writingSubmissions.userId, user.id)) });
    if (!sub || sub.status !== "submitted") throw new LearningError("not_found", "Testo non trovato.");
    const task = (await db.query.writingTasks.findFirst({ where: eq(s.writingTasks.id, sub.taskId) }))!;
    ({ languageCode, cefr } = task);
    title = `Writing Lab: ${task.data.title.it}`;
  } else {
    const ses = await db.query.speakingSessions.findFirst({ where: and(eq(s.speakingSessions.id, input.refId), eq(s.speakingSessions.userId, user.id)) });
    if (!ses || ses.status !== "done") throw new LearningError("not_found", "Sessione non trovata.");
    const task = (await db.query.speakingTasks.findFirst({ where: eq(s.speakingTasks.id, ses.taskId) }))!;
    ({ languageCode, cefr } = task);
    title = `Speaking Studio: ${task.data.title.it}`;
  }
  if (!(await getEnrollment(db, user.id, languageCode))) throw new LearningError("forbidden", "Iscriviti a questa lingua per salvarne le parole.");

  const example = input.example?.trim() || term;
  const context: s.VocabContext = { source: input.source, refId: input.refId, readingTitle: title, sentence: example, form: term, lemma: term, analysis: null };
  return db.transaction(async (tx) => {
    const existing = (await tx.select().from(s.vocabItems).where(and(eq(s.vocabItems.ownerId, user.id), eq(s.vocabItems.languageCode, languageCode)))).find((v) => lemmaKey(v.term) === lemmaKey(term));
    let vocabId: string;
    let created = false;
    if (existing) {
      vocabId = existing.id;
      await tx.update(s.vocabItems).set({ translation: { it: meaning }, example, context }).where(eq(s.vocabItems.id, existing.id));
    } else {
      vocabId = `${languageCode}.u.${randomUUID()}`;
      created = true;
      await tx.insert(s.vocabItems).values({
        id: vocabId,
        languageCode,
        lessonId: null,
        term,
        reading: null,
        partOfSpeech: term.includes(" ") ? "phrase" : "word",
        gender: null,
        translation: { it: meaning },
        example,
        exampleTranslation: null,
        notes: null,
        ipa: null,
        details: null,
        cefr,
        tags: ["personal", `${input.source}:${input.refId}`],
        contentVersion: 1,
        origin: "personal",
        ownerId: user.id,
        context,
      });
    }
    await tx.insert(s.srsCards).values({ userId: user.id, languageCode, vocabItemId: vocabId, ...newCard(new Date()) }).onConflictDoNothing();
    return { vocabId, created };
  });
}
