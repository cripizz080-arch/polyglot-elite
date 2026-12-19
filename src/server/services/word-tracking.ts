/**
 * Vocabulary across the labs: when the learner completes a reading or a listening, the words of
 * their review deck that occur in it count as an exposure; when they write a text or speak, the
 * deck words they produced count as a use.
 *
 * Matching: a word is found through its lemma (the analysis of a reading, when there is one) or
 * through its forms: the term itself and the inflected forms Wiktionary lists for it
 * (lexicon_entries). Multi-word terms ("лечь в основу", "good morning") match as a sequence.
 * A form missing from Wiktionary's tables is not counted: the counts can be low, never invented.
 */
import { and, eq, inArray, sql } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { lemmaKey } from "@/lib/morphology";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0] | DB;

const ARTICLE = /^(the|a|an|to|el|la|los|las|lo|un|una|der|die|das|ein|eine)\s+/i;
const norm = (t: string) => lemmaKey(t).replace(/[’`]/g, "'");
const WORD = /[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu;

export function tokenize(text: string): string[] {
  return (text.match(WORD) ?? []).map(norm);
}

/** Card ids whose word occurs in the texts (pure, for tests). */
export function matchWords(cards: { id: string; forms: string[] }[], texts: string[], lemmas: string[] = []): string[] {
  const tokens = texts.flatMap(tokenize);
  const single = new Set([...tokens, ...lemmas.map(norm)]);
  const joined = ` ${tokens.join(" ")} `;
  return cards
    .filter((c) =>
      c.forms.some((f) => {
        const k = norm(f);
        if (!k) return false;
        return k.includes(" ") ? joined.includes(` ${tokenize(k).join(" ")} `) : single.has(k);
      }),
    )
    .map((c) => c.id);
}

export async function trackWords(db: Tx, userId: string, languageCode: string, kind: "exposure" | "use", texts: string[], lemmas: string[] = []): Promise<string[]> {
  const cards = await db
    .select({ id: s.srsCards.id, term: s.vocabItems.term, reading: s.vocabItems.reading })
    .from(s.srsCards)
    .innerJoin(s.vocabItems, eq(s.vocabItems.id, s.srsCards.vocabItemId))
    .where(and(eq(s.srsCards.userId, userId), eq(s.srsCards.languageCode, languageCode), eq(s.srsCards.suspended, false)));
  if (!cards.length) return [];
  // Lexicon lemmas keep their case (German nouns): look up the term without its article, as written.
  const heads = [...new Set(cards.flatMap((c) => { const bare = c.term.replace(ARTICLE, "").trim(); return [bare, lemmaKey(bare)]; }))];
  const lex = await db
    .select({ lemma: s.lexiconEntries.lemma, data: s.lexiconEntries.data })
    .from(s.lexiconEntries)
    .where(and(eq(s.lexiconEntries.languageCode, languageCode), inArray(s.lexiconEntries.lemma, heads)));
  const formsOf = new Map<string, string[]>();
  for (const l of lex) formsOf.set(lemmaKey(l.lemma), l.data.pos.flatMap((p) => (p.fm ?? []).map(([f]) => f)));
  const withForms = cards.map((c) => ({
    id: c.id,
    term: c.term,
    forms: [c.term, ...(c.reading ? [c.reading] : []), ...(formsOf.get(lemmaKey(c.term)) ?? [])],
  }));
  const ids = matchWords(withForms, texts, lemmas);
  if (!ids.length) return [];
  await db
    .update(s.srsCards)
    .set(kind === "exposure" ? { exposures: sql`${s.srsCards.exposures} + 1`, lastSeenAt: new Date() } : { uses: sql`${s.srsCards.uses} + 1`, lastUsedAt: new Date() })
    .where(inArray(s.srsCards.id, ids));
  const set = new Set(ids);
  return withForms.filter((c) => set.has(c.id)).map((c) => c.term);
}
