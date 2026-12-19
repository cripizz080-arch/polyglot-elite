"use client";

/**
 * Word card of the Reading Studio for any word of a text: the form as it appears, its lemma
 * and grammatical analysis in context, meaning (course dictionary, the learner's own meaning,
 * Wiktionary), pronunciation, frequency, other occurrences in the library, and saving it to
 * spaced repetition with the meaning the learner gives it in this context.
 *
 * The analysis is automatic (spaCy per language, lemmas checked against Wiktionary): uncertain
 * analyses are labelled as such instead of being presented as facts.
 */
import Link from "next/link";
import { useState } from "react";
import type { getReading } from "@/server/services/reading";
import { api, errorMessage } from "@/lib/client/api";
import { SpeakButton } from "@/components/exercise";
import { WordEntryBody } from "@/components/word-entry";
import { Button } from "@/components/ui";
import { describeForm, describeWiktTags, frequencyLabel, headLemma, lemmaKey, POS_IT, wiktPosLabel, type AnalyzedToken, type LexiconData } from "@/lib/morphology";

type Data = Awaited<ReturnType<typeof getReading>>;
type Vocab = Data["vocab"][string][number];

const SEPARABLE: Record<string, string> = { de: "verbo separabile", en: "phrasal verb" };
const GENDER_ARTICLE: Record<string, string> = { Masc: "der", Fem: "die", Neut: "das" };
const WIKT_TAGS_IT: Record<string, string> = { masculine: "maschile", feminine: "femminile", neuter: "neutro", perfective: "perfettivo", imperfective: "imperfettivo", transitive: "transitivo", intransitive: "intransitivo", countable: "numerabile", uncountable: "non numerabile", reflexive: "riflessivo", irregular: "irregolare" };

function feature(m: string | undefined, key: string) {
  return m?.split("|").find((kv) => kv.startsWith(`${key}=`))?.split("=")[1];
}

export function WordPanel({
  token,
  surface,
  paragraph,
  sentence,
  data,
  rate,
  onShowTranslation,
  savedVocab,
  onSaved,
}: {
  token: AnalyzedToken;
  /** The word as written in the text (for separable verbs: the clicked part). */
  surface: string;
  paragraph: number;
  sentence: string;
  data: Data;
  rate: number;
  onShowTranslation: (paragraph: number) => void;
  savedVocab: Set<string>;
  onSaved: (vocabId: string) => void;
}) {
  const lang = data.reading.languageCode;
  const locale = data.language.locale;
  const lemma = headLemma(token);
  const lex: LexiconData | undefined = data.lexicon[lemma] ?? data.lexicon[token.l];
  const vocab: Vocab[] = data.vocab[lemmaKey(lemma)] ?? data.vocab[lemmaKey(token.l)] ?? [];
  const personal = vocab.find((v) => v.personal);
  const course = vocab.filter((v) => !v.personal);
  const form = describeForm(token, lang);
  const canon = lex?.pos.find((b) => b.canon)?.canon;
  const nounArticle = lang === "de" && token.p === "NOUN" ? GENDER_ARTICLE[feature(token.m, "Gender") ?? ""] : undefined;
  const headword = nounArticle ? `${nounArticle} ${lemma}` : (canon ?? lemma);
  const otherExamples = (lex?.ex ?? []).filter(([rid]) => `${lang}.r.${rid}` !== data.reading.id).slice(0, 3);
  const italian = lex?.pos.flatMap((b) => b.it ?? []) ?? [];
  const glosses = lex?.pos.filter((b) => b.g.length) ?? [];
  const syn = [...new Set(lex?.pos.flatMap((b) => b.syn ?? []) ?? [])].slice(0, 6);
  const ant = [...new Set(lex?.pos.flatMap((b) => b.ant ?? []) ?? [])].slice(0, 4);
  const freq = frequencyLabel(token.z);
  const isSaved = vocab.some((v) => savedVocab.has(v.id) || v.saved);
  // The particle of a separable / phrasal verb: the lexicon tags describe the whole verb, not the particle.
  const category = token.kp
    ? `particella del ${SEPARABLE[lang] ?? "verbo composto"}`
    : [POS_IT[token.p] ?? token.p, ...(lex?.pos[0]?.t ?? []).map((t) => WIKT_TAGS_IT[t]).filter(Boolean)].join(", ");

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <p lang={lang} className="lang text-[1.6rem] leading-tight font-semibold">
          {surface}
        </p>
        <SpeakButton text={surface} locale={locale} rate={rate} label="Ascolta" />
      </div>

      <dl className="mt-3 grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1.5 text-[0.9375rem]">
        <dt className="text-muted">Forma base</dt>
        <dd>
          <span lang={lang} className="lang font-medium">
            {headword}
          </span>
          {lex?.ipa && <span className="ml-2 text-sm text-muted">{lex.ipa}</span>}
        </dd>
        <dt className="text-muted">Categoria</dt>
        <dd>{category}</dd>
        {form && (
          <>
            <dt className="text-muted">Nel testo</dt>
            <dd>{form}</dd>
          </>
        )}
        {freq && (
          <>
            <dt className="text-muted">Frequenza</dt>
            <dd>{freq}</dd>
          </>
        )}
      </dl>

      {token.k && (
        <p className="mt-3 text-[0.9375rem] leading-relaxed">
          {token.kp ? "Questa particella fa parte del " : "Questo verbo forma con la sua particella il "}
          {SEPARABLE[lang] ?? "verbo composto"}{" "}
          <span lang={lang} className="lang font-medium">
            {token.k}
          </span>
          : il significato va cercato nell&apos;insieme, non nelle due parti separate.
        </p>
      )}
      {token.cp && (
        <p className="mt-3 text-[0.9375rem] leading-relaxed">
          Parola composta:{" "}
          <span lang={lang} className="lang font-medium">
            {token.cp.join(" + ")}
          </span>
          . In tedesco l&apos;ultimo elemento dà il genere e il significato di base; i precedenti lo specificano.
        </p>
      )}
      {token.wt?.includes("nominalized-infinitive") && <p className="mt-3 text-[0.9375rem] leading-relaxed">Infinito usato come sostantivo (sempre neutro): indica l&apos;azione stessa.</p>}
      {token.c === 0 && (
        <p className="mt-3 rounded-md bg-warn-soft px-3 py-2 text-sm leading-relaxed">
          Analisi automatica incerta.
          {token.alt?.length ? (
            <>
              {" "}
              Forme base possibili anche:{" "}
              <span lang={lang} className="lang">
                {token.alt.join(", ")}
              </span>
              .
            </>
          ) : null}{" "}
          Controlla con il contesto e con la traduzione del paragrafo.
        </p>
      )}

      <section className="mt-5 border-t border-rule pt-4">
        <h3 className="text-sm font-semibold">Significato</h3>
        {personal && (
          <p className="mt-2">
            <span className="text-sm text-muted">Il tuo significato: </span>
            <span className="text-lg">{personal.translation}</span>
          </p>
        )}
        {course.map((v) => (
          <div key={v.id} className="mt-2">
            <p className="text-xs text-muted">Dizionario del corso</p>
            <WordEntryBody entry={v} languageCode={lang} />
          </div>
        ))}
        {italian.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-muted">Traduzioni italiane per accezione (Wiktionary)</p>
            <ul className="mt-1 flex flex-col gap-1 text-[0.9375rem]">
              {italian.slice(0, 4).map(([sense, words], i) => (
                <li key={i}>
                  {sense && <span className="text-muted">{sense}: </span>}
                  {words.join(", ")}
                </li>
              ))}
            </ul>
          </div>
        )}
        {glosses.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-muted">{course.length || italian.length ? "Definizioni in inglese (Wiktionary)" : "Definizioni in inglese (Wiktionary): non c'è ancora una traduzione italiana verificata"}</p>
            {glosses.slice(0, 2).map((b, i) => (
              <div key={i} className="mt-1">
                {glosses.length > 1 && <p className="text-xs text-muted">{wiktPosLabel(b.p)}</p>}
                <ol className="ml-5 list-decimal text-[0.9375rem]" lang="en">
                  {b.g.slice(0, 4).map((g, k) => (
                    <li key={k}>{g}</li>
                  ))}
                </ol>
              </div>
            ))}
            {lex?.of && (
              <p className="mt-1 text-sm text-muted">
                Il dizionario la registra come forma di{" "}
                <span lang={lang} className="lang">
                  {lex.of[0]}
                </span>
                {lex.of[1].length ? ` (${describeWiktTags(lex.of[1])})` : ""}.
              </p>
            )}
          </div>
        )}
        {!lex && course.length === 0 && !personal && <p className="mt-2 text-[0.9375rem] text-muted">Nessuna voce di dizionario per questa parola (spesso è un nome proprio o un composto raro).</p>}
        <button type="button" onClick={() => onShowTranslation(paragraph)} className="mt-3 text-sm font-medium underline underline-offset-4">
          Vedi la traduzione del paragrafo
        </button>
      </section>

      {(syn.length > 0 || ant.length > 0) && (
        <dl className="mt-4 grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1 text-sm">
          {syn.length > 0 && (
            <>
              <dt className="text-muted">Sinonimi</dt>
              <dd lang={lang} className="lang">
                {syn.join(", ")}
              </dd>
            </>
          )}
          {ant.length > 0 && (
            <>
              <dt className="text-muted">Contrari</dt>
              <dd lang={lang} className="lang">
                {ant.join(", ")}
              </dd>
            </>
          )}
        </dl>
      )}

      {otherExamples.length > 0 && (
        <section className="mt-5 border-t border-rule pt-4">
          <h3 className="text-sm font-semibold">In altri testi della biblioteca</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {otherExamples.map(([rid, sentence]) => (
              <li key={rid}>
                <Link href={`/reading/${encodeURIComponent(`${lang}.r.${rid}`)}`} lang={lang} className="lang block text-[0.9375rem] leading-snug hover:underline">
                  {sentence}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <SaveWord
        key={`${paragraph}:${token.s}`}
        readingId={data.reading.id}
        paragraph={paragraph}
        start={token.s}
        lemma={headword}
        lang={lang}
        sentence={sentence}
        initial={personal?.translation ?? course[0]?.translation ?? italian[0]?.[1][0] ?? ""}
        alreadySaved={isSaved}
        onSaved={onSaved}
      />

      <p className="mt-6 text-xs leading-relaxed text-muted">
        {token.src === "review"
          ? "Analisi grammaticale di questa parola rivista a mano dalla redazione del corso."
          : "Analisi grammaticale automatica (spaCy), con i lemmi verificati sulle tabelle di flessione di Wiktionary."}{" "}
        Definizioni e pronuncia: Wiktionary, licenza CC BY-SA 4.0.
      </p>
    </div>
  );
}

function SaveWord({
  readingId,
  paragraph,
  start,
  lemma,
  lang,
  sentence,
  initial,
  alreadySaved,
  onSaved,
}: {
  readingId: string;
  paragraph: number;
  start: number;
  lemma: string;
  lang: string;
  sentence: string;
  initial: string;
  alreadySaved: boolean;
  onSaved: (vocabId: string) => void;
}) {
  const [meaning, setMeaning] = useState(initial);
  const [state, setState] = useState<"idle" | "busy" | "saved">(alreadySaved ? "saved" : "idle");
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setState("busy");
    try {
      const r = await api<{ vocabId: string; created: boolean }>(`/readings/${encodeURIComponent(readingId)}/words`, { method: "POST", body: { paragraph, start, meaning } });
      onSaved(r.vocabId);
      setState("saved");
    } catch (err) {
      setError(errorMessage(err));
      setState("idle");
    }
  }

  return (
    <form onSubmit={save} className="mt-5 border-t border-rule pt-4">
      <label htmlFor="word-meaning" className="text-sm font-semibold">
        Significato in questo contesto
      </label>
      <p className="mt-1 text-sm text-muted">
        Scrivilo con parole tue: nel ripasso vedrai{" "}
        <span lang={lang} className="lang">
          {lemma}
        </span>{" "}
        insieme alla frase del testo.
      </p>
      <input
        id="word-meaning"
        value={meaning}
        onChange={(e) => {
          setMeaning(e.target.value);
          if (state === "saved") setState("idle");
        }}
        maxLength={160}
        className="mt-2 h-10 w-full rounded-md border border-rule bg-surface px-3 text-[0.9375rem] focus:border-accent focus:outline-none"
        placeholder="per esempio: alzarsi"
      />
      <p lang={lang} className="lang mt-2 line-clamp-3 text-sm text-muted">
        {sentence}
      </p>
      <div className="mt-3 flex items-center gap-3">
        <Button type="submit" variant={state === "saved" ? "ghost" : "secondary"} disabled={state !== "idle" || !meaning.trim()}>
          {state === "saved" ? "Nel tuo ripasso" : state === "busy" ? "Salvataggio…" : alreadySaved ? "Aggiorna il significato" : "Aggiungi al ripasso"}
        </Button>
      </div>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </form>
  );
}
