/**
 * The body of a vocabulary entry (grammar line, meaning, example, notes, forms and lexical
 * relations). Shared by the course dictionary and the Reading Studio word panel.
 */
import type { VocabDetails } from "@/content/types";

export interface WordEntryData {
  term: string;
  reading: string | null;
  partOfSpeech: string;
  gender: string | null;
  ipa: string | null;
  details: VocabDetails | null;
  translation: string;
  example: string | null;
  exampleTranslation: string | null;
  notes: string | null;
}

export const POS_LABEL: Record<string, string> = {
  noun: "sostantivo",
  verb: "verbo",
  adjective: "aggettivo",
  adverb: "avverbio",
  pronoun: "pronome",
  phrase: "espressione",
  interjection: "interiezione",
  number: "numerale",
  preposition: "preposizione",
  conjunction: "congiunzione",
  article: "articolo",
  particle: "particella",
  character: "carattere",
  /** a personal word saved from a correction, part of speech not analysed */
  word: "parola",
};
export const GENDER_LABEL: Record<string, string> = { m: "maschile", f: "femminile", n: "neutro", mf: "maschile e femminile" };
const REGISTER: Record<string, string> = { informal: "informale", formal: "formale", colloquial: "colloquiale", literary: "letterario", technical: "tecnico" };

function List({ label, items, lang }: { label: string; items: string[]; lang: string }) {
  if (!items.length) return null;
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd lang={lang} className="lang">
        {items.join(", ")}
      </dd>
    </>
  );
}

/** One line of grammatical information: pronunciation, part of speech, gender, register. */
export function wordMeta(e: WordEntryData): string {
  return [e.reading && e.reading !== e.term ? e.reading : null, e.ipa, POS_LABEL[e.partOfSpeech] ?? e.partOfSpeech, e.gender ? GENDER_LABEL[e.gender] : null, e.details && e.details.register !== "neutral" ? REGISTER[e.details.register] : null]
    .filter(Boolean)
    .join(", ");
}

export function WordEntryBody({ entry: e, languageCode }: { entry: WordEntryData; languageCode: string }) {
  return (
    <>
      <p className="mt-1 text-sm text-muted">{wordMeta(e)}</p>
      <p className="mt-2 text-lg">{e.translation}</p>
      {e.example && (
        <p className="mt-2">
          <span lang={languageCode} className="lang">
            {e.example}
          </span>
          {e.exampleTranslation && <span className="block text-sm text-muted">{e.exampleTranslation}</span>}
        </p>
      )}
      {e.notes && <p className="mt-2 text-sm leading-relaxed">{e.notes}</p>}
      {e.details && (
        <dl className="mt-3 grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1 text-sm">
          {e.details.forms.map(([label, form]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd lang={languageCode} className="lang">
                {form}
              </dd>
            </div>
          ))}
          <List label="Collocazioni" items={e.details.collocations} lang={languageCode} />
          <List label="Sinonimi" items={e.details.synonyms} lang={languageCode} />
          <List label="Contrari" items={e.details.antonyms} lang={languageCode} />
          <List label="Famiglia" items={e.details.family} lang={languageCode} />
          {e.details.etymology && (
            <>
              <dt className="text-muted">Etimologia</dt>
              <dd>{e.details.etymology.it}</dd>
            </>
          )}
        </dl>
      )}
    </>
  );
}
