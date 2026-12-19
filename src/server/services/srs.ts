/** Spaced-repetition review of vocabulary (FSRS scheduling). */
import { and, asc, eq, lte, sql, count } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { review as fsrsReview, ratingFromPerformance, type Rating } from "@/server/engine/fsrs";
import { gradeText } from "@/server/engine/evaluate";
import { addActivity, unlock } from "./learner-model";
import { LearningError, XP, getLanguage } from "./learning";

type User = typeof s.users.$inferSelect;

export const SESSION_SIZE: Record<User["pace"], number> = { relaxed: 10, regular: 20, intensive: 40 };

export async function dueCount(db: DB, userId: string, languageCode: string) {
  const [row] = await db
    .select({ n: count() })
    .from(s.srsCards)
    .where(and(eq(s.srsCards.userId, userId), eq(s.srsCards.languageCode, languageCode), eq(s.srsCards.suspended, false), lte(s.srsCards.due, new Date())));
  return row?.n ?? 0;
}

export async function getDueCards(db: DB, user: User, languageCode: string) {
  const rows = await db
    .select({ card: s.srsCards, vocab: s.vocabItems })
    .from(s.srsCards)
    .innerJoin(s.vocabItems, eq(s.vocabItems.id, s.srsCards.vocabItemId))
    .where(and(eq(s.srsCards.userId, user.id), eq(s.srsCards.languageCode, languageCode), eq(s.srsCards.suspended, false), lte(s.srsCards.due, new Date())))
    .orderBy(asc(s.srsCards.due))
    .limit(SESSION_SIZE[user.pace]);
  return rows.map(({ card, vocab }) => ({
    cardId: card.id,
    state: card.state,
    reps: card.reps,
    // Mature cards are practised in production (typing), new ones in recognition.
    mode: card.reps >= 2 ? ("production" as const) : ("recognition" as const),
    term: vocab.term,
    reading: vocab.reading,
    translation: vocab.translation[user.nativeLanguage] ?? vocab.translation.it,
    example: vocab.example,
    exampleTranslation: vocab.exampleTranslation ? (vocab.exampleTranslation[user.nativeLanguage] ?? vocab.exampleTranslation.it) : null,
    notes: vocab.notes ? (vocab.notes[user.nativeLanguage] ?? vocab.notes.it) : null,
    partOfSpeech: vocab.partOfSpeech,
    ipa: vocab.ipa,
  }));
}

export async function submitReview(
  db: DB,
  user: User,
  input: { cardId: string; mode: "recognition" | "production"; rating?: Rating; answer?: string; responseMs?: number },
) {
  const row = await db
    .select({ card: s.srsCards, vocab: s.vocabItems })
    .from(s.srsCards)
    .innerJoin(s.vocabItems, eq(s.vocabItems.id, s.srsCards.vocabItemId))
    .where(and(eq(s.srsCards.id, input.cardId), eq(s.srsCards.userId, user.id)))
    .limit(1);
  const found = row[0];
  if (!found) throw new LearningError("not_found", "Carta non trovata.");
  const { card, vocab } = found;

  let rating: Rating;
  let verdict: "correct" | "almost" | "incorrect" | null = null;
  if (input.mode === "production") {
    if (typeof input.answer !== "string") throw new LearningError("invalid", "Risposta mancante.");
    const lang = (await getLanguage(db, card.languageCode))!;
    const g = gradeText(input.answer, [vocab.term, ...(vocab.reading ? [vocab.reading] : [])], {
      nativeLanguage: user.nativeLanguage,
      usesSpaces: lang.config.script.usesSpaces,
      diacritics: lang.config.orthography.diacritics,
      skill: "vocabulary",
    });
    verdict = g.verdict === "skipped" ? "incorrect" : g.verdict;
    rating = ratingFromPerformance(verdict, input.responseMs ?? 5000, Array.from(vocab.term).length);
  } else {
    if (!input.rating || ![1, 2, 3, 4].includes(input.rating)) throw new LearningError("invalid", "Valutazione mancante.");
    rating = input.rating;
  }

  const now = new Date();
  const out = fsrsReview(
    { state: card.state, stability: card.stability, difficulty: card.difficulty, due: card.due, lastReview: card.lastReview, reps: card.reps, lapses: card.lapses },
    rating,
    now,
  );
  await db.transaction(async (tx) => {
    await tx.update(s.srsCards).set(out.card).where(eq(s.srsCards.id, card.id));
    await tx.insert(s.srsReviews).values({
      cardId: card.id,
      userId: user.id,
      rating,
      mode: input.mode,
      elapsedDays: out.elapsedDays,
      scheduledDays: out.scheduledDays,
      responseMs: input.responseMs ?? null,
    });
    await addActivity(tx, user.id, user.timezone, { xp: rating > 1 ? XP.review : 0, reviews: 1 });
  });

  const [{ n } = { n: 0 }] = await db.select({ n: count() }).from(s.srsReviews).where(eq(s.srsReviews.userId, user.id));
  if (n >= 50) await unlock(db, user.id, ["reviews_50"]);

  return { rating, verdict, expected: vocab.term, reading: vocab.reading, nextDue: out.card.due, scheduledDays: out.scheduledDays };
}

export async function srsStats(db: DB, userId: string, languageCode: string) {
  const rows = await db
    .select({ state: s.srsCards.state, n: count() })
    .from(s.srsCards)
    .where(and(eq(s.srsCards.userId, userId), eq(s.srsCards.languageCode, languageCode)))
    .groupBy(s.srsCards.state);
  const mature = await db
    .select({ n: count() })
    .from(s.srsCards)
    .where(and(eq(s.srsCards.userId, userId), eq(s.srsCards.languageCode, languageCode), sql`${s.srsCards.stability} >= 21`));
  const by = Object.fromEntries(rows.map((r) => [r.state, r.n])) as Partial<Record<s.SrsState, number>>;
  const total = rows.reduce((a, r) => a + r.n, 0);
  return { total, byState: by, mature: mature[0]?.n ?? 0 };
}

/** Mastery from memory stability and use: a word is "active" once recalled for weeks AND used in the learner's own texts. */
export function masteryOf(c: { reps: number; stability: number; uses: number; state: s.SrsState }): "new" | "fragile" | "consolidating" | "stable" | "active" {
  if (c.reps === 0) return "new";
  if (c.state === "relearning" || c.stability < 7) return "fragile";
  if (c.stability < 21) return "consolidating";
  return c.uses > 0 ? "active" : "stable";
}

/** The learner's lexical archive for a language: every card with its memory state, history and use across the labs. */
export async function listCards(db: DB, user: User, languageCode: string) {
  const rows = await db
    .select({ card: s.srsCards, vocab: s.vocabItems, isDue: sql<boolean>`${s.srsCards.due} <= now()` })
    .from(s.srsCards)
    .innerJoin(s.vocabItems, eq(s.vocabItems.id, s.srsCards.vocabItemId))
    .where(and(eq(s.srsCards.userId, user.id), eq(s.srsCards.languageCode, languageCode)))
    .orderBy(asc(s.srsCards.due));
  const answers = await db
    .select({ cardId: s.srsReviews.cardId, right: sql<number>`count(*) filter (where ${s.srsReviews.rating} > 1)::int`, wrong: sql<number>`count(*) filter (where ${s.srsReviews.rating} = 1)::int` })
    .from(s.srsReviews)
    .innerJoin(s.srsCards, eq(s.srsCards.id, s.srsReviews.cardId))
    .where(and(eq(s.srsReviews.userId, user.id), eq(s.srsCards.languageCode, languageCode)))
    .groupBy(s.srsReviews.cardId);
  const byCard = new Map(answers.map((a) => [a.cardId, a]));
  return rows.map(({ card, vocab, isDue }) => ({
    id: card.id,
    term: vocab.term,
    gender: vocab.gender,
    translation: vocab.translation[user.nativeLanguage] ?? vocab.translation.it,
    example: vocab.context?.sentence ?? vocab.example,
    source: vocab.context ? `da «${vocab.context.readingTitle}»` : vocab.origin === "personal" ? "parola tua" : "dal corso",
    state: card.state,
    stability: card.stability,
    due: card.due,
    isDue,
    reps: card.reps,
    lapses: card.lapses,
    addedAt: card.createdAt,
    exposures: card.exposures,
    uses: card.uses,
    lastSeenAt: card.lastSeenAt,
    lastUsedAt: card.lastUsedAt,
    right: byCard.get(card.id)?.right ?? 0,
    wrong: byCard.get(card.id)?.wrong ?? 0,
    mastery: masteryOf(card),
  }));
}
