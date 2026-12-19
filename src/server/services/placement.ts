/** Placement test sessions (adaptive, see engine/placement.ts). */
import { and, eq, desc } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { buildResult, selectNextItem, shouldStop, MAX_ITEMS } from "@/server/engine/placement";
import { evaluate } from "@/server/engine/evaluate";
import { decodeAnswer, toPublic, type PublicExercise } from "@/server/engine/public-view";
import { LearningError, getLanguage, getEnrollment, enroll } from "./learning";
import { unlock, updateSkill } from "./learner-model";
import { seededRandom } from "@/lib/text";

type User = typeof s.users.$inferSelect;

export interface PlacementState {
  sessionId: string;
  status: "active" | "completed";
  answered: number;
  maxItems: number;
  item: { id: string; skill: s.Skill; view: PublicExercise } | null;
  result: s.PlacementResult | null;
  speechLocale: string;
}

async function bank(db: DB, languageCode: string) {
  return db.select().from(s.placementItems).where(eq(s.placementItems.languageCode, languageCode));
}

function stateOf(session: typeof s.placementSessions.$inferSelect, item: typeof s.placementItems.$inferSelect | null, lang: string, speechLocale: string): PlacementState {
  return {
    sessionId: session.id,
    status: session.status === "completed" ? "completed" : "active",
    answered: session.responses.length,
    maxItems: MAX_ITEMS,
    item: item ? { id: item.id, skill: item.skill, view: toPublic(item.payload, `${session.id}:${item.id}`, lang) } : null,
    result: session.result ?? null,
    speechLocale,
  };
}

export async function startPlacement(db: DB, user: User, languageCode: string): Promise<PlacementState> {
  const lang = await getLanguage(db, languageCode);
  if (!lang) throw new LearningError("not_found", "Lingua non trovata.");
  const items = await bank(db, languageCode);
  if (items.length === 0) throw new LearningError("invalid", "Per questa lingua il test d'ingresso non è ancora disponibile: puoi iniziare dal livello A0.");
  if (!(await getEnrollment(db, user.id, languageCode))) await enroll(db, user, languageCode);

  // Resume an active session if there is one.
  const active = await db.query.placementSessions.findFirst({
    where: and(eq(s.placementSessions.userId, user.id), eq(s.placementSessions.languageCode, languageCode), eq(s.placementSessions.status, "active")),
    orderBy: desc(s.placementSessions.startedAt),
  });
  if (active?.currentItemId) {
    const item = items.find((i) => i.id === active.currentItemId) ?? null;
    return stateOf(active, item, user.nativeLanguage, lang.config.speech.locale);
  }

  const first = selectNextItem([], items, seededRandom(`${user.id}:${Date.now()}`));
  const [session] = await db
    .insert(s.placementSessions)
    .values({ userId: user.id, languageCode, currentItemId: first?.id ?? null })
    .returning();
  return stateOf(session!, items.find((i) => i.id === first?.id) ?? null, user.nativeLanguage, lang.config.speech.locale);
}

export async function answerPlacement(
  db: DB,
  user: User,
  input: { sessionId: string; itemId: string; answer: unknown; responseMs?: number },
): Promise<PlacementState & { lastCorrect: boolean }> {
  const session = await db.query.placementSessions.findFirst({ where: and(eq(s.placementSessions.id, input.sessionId), eq(s.placementSessions.userId, user.id)) });
  if (!session || session.status !== "active") throw new LearningError("not_found", "Sessione di test non attiva.");
  if (session.currentItemId !== input.itemId) throw new LearningError("invalid", "Domanda non attesa: ricarica la pagina.");
  const lang = (await getLanguage(db, session.languageCode))!;
  const items = await bank(db, session.languageCode);
  const item = items.find((i) => i.id === input.itemId);
  if (!item) throw new LearningError("not_found", "Domanda non trovata.");

  let correct = false;
  try {
    const r = evaluate(item.payload, decodeAnswer(item.payload, `${session.id}:${item.id}`, input.answer), {
      nativeLanguage: user.nativeLanguage,
      usesSpaces: lang.config.script.usesSpaces,
      diacritics: lang.config.orthography.diacritics,
      skill: item.skill,
    });
    correct = r.verdict === "correct";
  } catch {
    throw new LearningError("invalid", "Formato della risposta non valido.");
  }

  const responses: s.PlacementResponse[] = [
    ...session.responses,
    { itemId: item.id, difficulty: item.difficulty, skill: item.skill, cefr: item.cefr, correct, responseMs: input.responseMs },
  ];

  if (shouldStop(responses)) return { ...(await finish(db, user, session, responses, lang.config.speech.locale)), lastCorrect: correct };

  const next = selectNextItem(responses, items, seededRandom(`${session.id}:${responses.length}`));
  if (!next) return { ...(await finish(db, user, session, responses, lang.config.speech.locale)), lastCorrect: correct };
  const [updated] = await db
    .update(s.placementSessions)
    .set({ responses, currentItemId: next.id })
    .where(eq(s.placementSessions.id, session.id))
    .returning();
  return { ...stateOf(updated!, items.find((i) => i.id === next.id)!, user.nativeLanguage, lang.config.speech.locale), lastCorrect: correct };
}

async function finish(db: DB, user: User, session: typeof s.placementSessions.$inferSelect, responses: s.PlacementResponse[], speechLocale: string) {
  const result = buildResult(responses);
  const updated = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(s.placementSessions)
      .set({ responses, result, status: "completed", currentItemId: null, completedAt: new Date() })
      .where(eq(s.placementSessions.id, session.id))
      .returning();
    await tx
      .update(s.enrollments)
      .set({ estimatedLevel: result.level, placementStatus: "completed" })
      .where(and(eq(s.enrollments.userId, user.id), eq(s.enrollments.languageCode, session.languageCode)));
    const perSkill = Object.fromEntries(Object.entries(result.perSkill).map(([k, v]) => [k, v!.correct / v!.total]));
    await tx.insert(s.assessmentResults).values({
      userId: user.id,
      languageCode: session.languageCode,
      kind: "placement",
      refId: session.id,
      score: responses.filter((r) => r.correct).length / responses.length,
      perSkill,
      level: result.level,
      passed: true,
    });
    // Seed the skill model with placement evidence.
    for (const [skill, v] of Object.entries(result.perSkill)) await updateSkill(tx, user.id, session.languageCode, skill as s.Skill, v!.correct / v!.total);
    return row!;
  });
  await unlock(db, user.id, ["placement_done"]);
  return stateOf(updated, null, user.nativeLanguage, speechLocale);
}

/** "I'm a complete beginner": start from A0 without testing. */
export async function skipPlacement(db: DB, user: User, languageCode: string) {
  if (!(await getEnrollment(db, user.id, languageCode))) await enroll(db, user, languageCode);
  await db
    .update(s.placementSessions)
    .set({ status: "abandoned" })
    .where(and(eq(s.placementSessions.userId, user.id), eq(s.placementSessions.languageCode, languageCode), eq(s.placementSessions.status, "active")));
  await db
    .update(s.enrollments)
    .set({ estimatedLevel: "A0", placementStatus: "skipped" })
    .where(and(eq(s.enrollments.userId, user.id), eq(s.enrollments.languageCode, languageCode)));
}

export async function latestPlacementResult(db: DB, userId: string, languageCode: string) {
  return db.query.placementSessions.findFirst({
    where: and(eq(s.placementSessions.userId, userId), eq(s.placementSessions.languageCode, languageCode), eq(s.placementSessions.status, "completed")),
    orderBy: desc(s.placementSessions.completedAt),
  });
}
