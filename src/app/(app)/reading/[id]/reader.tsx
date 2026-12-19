"use client";

/**
 * Interactive reader: glossed words and phrases open their glossary card; any other word opens
 * its analysis in context (lemma, form, meaning, frequency, other occurrences), computed offline
 * by the morphological pipeline. Annotated passages open their note, each paragraph can be
 * listened to and translated on demand. Comprehension questions are graded on the server.
 */
import Link from "next/link";
import { useEffect, useMemo, useState, type ComponentProps } from "react";
import { describeForm, POS_IT, sentenceAround, tokenAt, type AnalyzedToken } from "@/lib/morphology";
import type { getReading } from "@/server/services/reading";
import { segmentText, type Segment } from "@/lib/reading-segments";
import { api, errorMessage } from "@/lib/client/api";
import { Exercise, ResultPanel, SpeakButton, type CheckOutcome, type ExerciseEnv } from "@/components/exercise";
import { WordEntryBody, type WordEntryData } from "@/components/word-entry";
import { Button, CefrTag, Notice } from "@/components/ui";
import { GENRE_LABEL, NOTE_LABEL } from "../labels";
import { WordPanel } from "./word-panel";

type Data = Awaited<ReturnType<typeof getReading>>;
type Gloss = Data["glossary"][number];
type DictEntry = WordEntryData & { id: string };
/** `para` is the paragraph index, -1 for the title; `start` the offset of the clicked segment. */
type Selection = { kind: "gloss"; i: number; para?: number; start?: number; end?: number } | { kind: "note"; i: number } | { kind: "word"; para: number; start: number; text: string } | null;
type CheckResult = CheckOutcome & { firstTry: boolean; xp: number; completion: { firstScore: number; lastScore: number; bestScore: number } | null };

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Leading articles and particles stripped when comparing a clicked word with dictionary terms. */
const ARTICLES = /^(the|a|an|to|el|la|los|las|un|una|der|die|das|ein|eine)\s+/i;
const bare = (s: string) => s.toLocaleLowerCase().replace(ARTICLES, "").trim();

export function Reader({ data }: { data: Data }) {
  const { reading, glossary, questions, language } = data;
  const lang = reading.languageCode;
  const env: ExerciseEnv = { locale: language.locale, langCode: lang, keyboard: language.keyboard, autoFocus: false };

  const forms = useMemo(() => glossary.map((g) => g.match), [glossary]);
  const anchors = useMemo(() => reading.notes.map((n) => n.anchor), [reading.notes]);
  const titleSegs = useMemo(() => segmentText(reading.title, forms, []), [reading.title, forms]);
  const paraSegs = useMemo(() => reading.paragraphs.map((p) => segmentText(p.text, forms, anchors)), [reading.paragraphs, forms, anchors]);

  const [selected, setSelected] = useState<Selection>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [slow, setSlow] = useState(false);
  const [openTr, setOpenTr] = useState<Set<number>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(() => new Set(glossary.filter((g) => g.saved).map((g) => g.vocabId)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function onSegment(seg: Segment, para: number) {
    if (seg.gloss !== null) setSelected({ kind: "gloss", i: seg.gloss, para, start: seg.start, end: seg.start + seg.text.length });
    else if (showNotes && seg.note !== null) setSelected({ kind: "note", i: seg.note });
    else if (seg.word) setSelected({ kind: "word", para, start: seg.start, text: seg.text });
  }

  function showTranslation(i: number) {
    if (i < 0) return;
    setOpenTr((prev) => new Set(prev).add(i));
    requestAnimationFrame(() => document.getElementById(`tr-${i}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  }

  /** Offsets to highlight: the selected word and, for a separable or phrasal verb, its other part. */
  const active = useMemo(() => activeOffsets(selected, data), [selected, data]);

  const toggleTr = (i: number) =>
    setOpenTr((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const rate = slow ? 0.7 : 1;
  const fullText = reading.paragraphs.map((p) => p.text).join("\n");
  const source = reading.source;
  const profile = reading.profile;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0">
        <Link href="/reading" className="text-sm text-muted hover:text-ink">
          Reading Studio
        </Link>

        <header className="mt-4 mb-8 max-w-[38rem]">
          <p className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <CefrTag level={reading.cefr} />
            <span>
              {GENRE_LABEL[reading.genre] ?? reading.genre}, {reading.wordCount} parole
              {profile ? `, circa ${profile.minutes} min, lessico di difficoltà ${profile.lexicalDifficulty}` : ""}
            </span>
          </p>
          <h1 lang={lang} className="lang text-[2.1rem] leading-tight font-semibold tracking-tight">
            <Segments segs={titleSegs} para={-1} glossary={glossary} saved={saved} active={active} showNotes={false} onSegment={onSegment} />
          </h1>
          <p className="mt-2 text-[0.9375rem] text-muted">{reading.subtitle}</p>
          {source.kind === "public_domain" ? (
            <p className="mt-3 text-sm text-muted">
              Testo autentico: {source.author}, <cite lang={lang}>{source.work}</cite> ({source.year}), di pubblico dominio. Traduzione italiana del corso.
            </p>
          ) : source.kind === "licensed" ? (
            <p className="mt-3 text-sm text-muted">
              Testo autentico: {source.author}, <cite lang={lang}>{source.work}</cite>
              {source.year ? ` (${source.year})` : ""}, licenza {source.license}.{" "}
              <a href={source.url} className="underline underline-offset-4" rel="noreferrer" target="_blank">
                Fonte
              </a>
              . Traduzione italiana del corso.
            </p>
          ) : (
            <p className="mt-3 text-sm text-muted">Testo originale scritto per il corso.</p>
          )}
          <Objectives objectives={reading.objectives} />
        </header>

        <div className="mb-8 flex max-w-[38rem] flex-wrap items-center gap-2 border-y border-rule py-3">
          <SpeakButton text={fullText} locale={language.locale} rate={rate} label="Ascolta tutto" />
          <ToggleButton on={slow} onClick={() => setSlow((v) => !v)}>
            Voce lenta
          </ToggleButton>
          <ToggleButton on={showNotes} onClick={() => setShowNotes((v) => !v)} disabled={reading.notes.length === 0}>
            Evidenzia le note ({reading.notes.length})
          </ToggleButton>
          <ToggleButton on={openTr.size === reading.paragraphs.length} onClick={() => setOpenTr(openTr.size === reading.paragraphs.length ? new Set() : new Set(reading.paragraphs.map((_, i) => i)))}>
            Tutte le traduzioni
          </ToggleButton>
        </div>

        <div className="flex max-w-[38rem] flex-col gap-7">
          {reading.paragraphs.map((p, i) => (
            <div key={i}>
              <p lang={lang} className="lang text-[1.3rem] leading-[1.8] whitespace-pre-line">
                <Segments segs={paraSegs[i]!} para={i} glossary={glossary} saved={saved} active={active} showNotes={showNotes} onSegment={onSegment} />
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <SpeakButton text={p.text} locale={language.locale} rate={rate} label="Ascolta" />
                <ToggleButton on={openTr.has(i)} onClick={() => toggleTr(i)} aria-label={`Traduzione del paragrafo ${i + 1}`}>
                  Traduzione
                </ToggleButton>
              </div>
              {openTr.has(i) && <p id={`tr-${i}`} className="animate-reveal mt-3 border-l-2 border-rule pl-4 text-[0.9375rem] leading-relaxed whitespace-pre-line text-muted">{p.translation}</p>}
            </div>
          ))}
        </div>

        <Questions questions={questions} readingId={reading.id} env={env} initialProgress={data.progress} />
      </div>

      <aside
        aria-live="polite"
        aria-label="Dettagli della parola"
        className={`lg:sticky lg:top-10 lg:max-h-[calc(100dvh-5rem)] lg:self-start lg:overflow-y-auto ${
          selected ? "max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:max-h-[65dvh] max-lg:overflow-y-auto max-lg:border-t max-lg:border-rule max-lg:bg-surface max-lg:px-5 max-lg:py-5 max-lg:shadow-[0_-8px_24px_rgb(0_0_0/0.12)]" : ""
        }`}
      >
        {selected ? (
          <SelectionPanel
            selection={selected}
            data={data}
            saved={saved}
            onSaved={(id) => setSaved((prev) => new Set(prev).add(id))}
            onClose={() => setSelected(null)}
            onShowTranslation={showTranslation}
            rate={rate}
          />
        ) : (
          <Overview data={data} saved={saved} onPick={setSelected} />
        )}
      </aside>
    </div>
  );
}

function ToggleButton({ on, className = "", ...rest }: ComponentProps<"button"> & { on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={`inline-flex h-8 items-center rounded-md border px-2.5 text-sm disabled:opacity-50 ${on ? "border-accent bg-accent-soft text-ink" : "border-rule bg-surface text-ink hover:bg-surface-2"} ${className}`}
      {...rest}
    />
  );
}

function Segments({
  segs,
  para,
  glossary,
  saved,
  active,
  showNotes,
  onSegment,
}: {
  segs: Segment[];
  para: number;
  glossary: Gloss[];
  saved: Set<string>;
  active: Set<string>;
  showNotes: boolean;
  onSegment: (s: Segment, para: number) => void;
}) {
  return segs.map((sg, k) => {
    const inNote = showNotes && sg.note !== null;
    const noteCls = inNote ? "bg-mark" : "";
    if (sg.gloss !== null) {
      const g = glossary[sg.gloss]!;
      const isActive = active.has(`${para}:${sg.start}`);
      return (
        <button
          key={k}
          type="button"
          onClick={() => onSegment(sg, para)}
          aria-label={`${sg.text}: apri la scheda di «${g.term}»`}
          className={`inline underline decoration-2 ${inNote ? "" : "rounded-sm"} underline-offset-[6px] hover:bg-accent-soft ${saved.has(g.vocabId) ? "decoration-accent" : "decoration-accent/45 decoration-dotted"} ${isActive ? "bg-accent-soft" : noteCls}`}
        >
          {sg.text}
        </button>
      );
    }
    if (sg.word) {
      const isActive = active.has(`${para}:${sg.start}`);
      return (
        <span
          key={k}
          role="button"
          tabIndex={-1}
          onClick={() => onSegment(sg, para)}
          className={`cursor-pointer ${inNote ? "" : "rounded-sm"} hover:underline hover:decoration-1 hover:underline-offset-[6px] ${isActive ? "bg-surface-2 underline decoration-1 underline-offset-[6px]" : noteCls}`}
        >
          {sg.text}
        </span>
      );
    }
    return inNote ? (
      <span key={k} className={noteCls}>
        {sg.text}
      </span>
    ) : (
      sg.text
    );
  });
}

function Overview({ data, saved, onPick }: { data: Data; saved: Set<string>; onPick: (s: Selection) => void }) {
  const lang = data.reading.languageCode;
  return (
    <div className="flex flex-col gap-8 max-lg:border-t max-lg:border-rule max-lg:pt-8">
      <div>
        <h2 className="text-base font-semibold">Come leggere</h2>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
          Leggi prima un paragrafo intero senza fermarti, poi tocca le parole sottolineate. Apri la traduzione solo per verificare ciò che hai capito. Tocca qualsiasi altra parola per vederne la forma base, l&apos;analisi grammaticale nel testo e il significato.
        </p>
      </div>
      {data.reading.notes.length > 0 && (
        <div>
          <h2 className="text-base font-semibold">Note al testo</h2>
          <ul className="mt-2 flex flex-col gap-1">
            {data.reading.notes.map((n, i) => (
              <li key={i}>
                <button type="button" onClick={() => onPick({ kind: "note", i })} className="w-full rounded-md px-2 py-1.5 text-left hover:bg-surface-2">
                  <span className="block text-xs text-muted">{NOTE_LABEL[n.kind] ?? n.kind}</span>
                  <span lang={lang} className="lang line-clamp-2">
                    {n.anchor}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h2 className="text-base font-semibold">Glossario</h2>
        <p className="mt-1 text-sm text-muted">
          {data.glossary.filter((g) => saved.has(g.vocabId)).length} di {data.glossary.length} nel tuo ripasso
        </p>
        <ul className="mt-2 grid grid-cols-1 gap-x-4 sm:grid-cols-2 lg:grid-cols-1">
          {data.glossary.map((g, i) => (
            <li key={g.vocabId}>
              <button type="button" onClick={() => onPick({ kind: "gloss", i })} className="flex w-full items-baseline justify-between gap-3 rounded-md px-2 py-1.5 text-left hover:bg-surface-2">
                <span lang={lang} className="lang">
                  {g.term}
                </span>
                <span className="truncate text-sm text-muted">{saved.has(g.vocabId) ? "nel ripasso" : g.translation}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function SelectionPanel({
  selection,
  data,
  saved,
  onSaved,
  onClose,
  onShowTranslation,
  rate,
}: {
  selection: NonNullable<Selection>;
  data: Data;
  saved: Set<string>;
  onSaved: (vocabId: string) => void;
  onClose: () => void;
  onShowTranslation: (para: number) => void;
  rate: number;
}) {
  const lang = data.reading.languageCode;
  const locale = data.language.locale;
  return (
    <div className="animate-reveal">
      <div className="mb-3 flex justify-end">
        <Button type="button" variant="ghost" onClick={onClose} className="h-8 px-2.5 text-sm">
          Chiudi
        </Button>
      </div>
      {selection.kind === "gloss" && (
        <WordCard
          entry={glossToEntry(data.glossary[selection.i]!)}
          vocabId={data.glossary[selection.i]!.vocabId}
          lang={lang}
          locale={locale}
          rate={rate}
          saved={saved}
          onSaved={onSaved}
          token={selection.para !== undefined ? singleToken(data, selection.para, selection.start!, selection.end!) : null}
        />
      )}
      {selection.kind === "note" && (
        <div>
          <p className="text-sm text-muted">Nota: {(NOTE_LABEL[data.reading.notes[selection.i]!.kind] ?? "").toLowerCase()}</p>
          <p lang={lang} className="lang mt-2 text-[1.2rem] leading-snug">
            {data.reading.notes[selection.i]!.anchor}
          </p>
          <p className="mt-3 leading-relaxed">{data.reading.notes[selection.i]!.note}</p>
        </div>
      )}
      {selection.kind === "word" && <WordSelection selection={selection} data={data} rate={rate} saved={saved} onSaved={onSaved} onShowTranslation={onShowTranslation} />}
    </div>
  );
}

const tokensOf = (data: Data, para: number) => (para === -1 ? data.analysis?.title : data.analysis?.paragraphs[para]);
const textOf = (data: Data, para: number) => (para === -1 ? data.reading.title : (data.reading.paragraphs[para]?.text ?? ""));

/** The token that exactly covers a glossed span, when the gloss is a single word. */
function singleToken(data: Data, para: number, start: number, end: number): AnalyzedToken | null {
  const t = tokenAt(tokensOf(data, para), start);
  return t && t.e === end ? t : null;
}

/** For a separable or phrasal verb, the other part nearest to the clicked one. */
function partnerOf(tokens: AnalyzedToken[], t: AnalyzedToken): AnalyzedToken | null {
  if (!t.k) return null;
  const others = tokens.filter((o) => o !== t && o.k === t.k && Boolean(o.kp) !== Boolean(t.kp));
  others.sort((a, b) => Math.abs(a.s - t.s) - Math.abs(b.s - t.s));
  return others[0] ?? null;
}

function activeOffsets(sel: Selection, data: Data): Set<string> {
  const out = new Set<string>();
  if (!sel || sel.kind === "note") return out;
  if (sel.kind === "gloss") {
    if (sel.para !== undefined) out.add(`${sel.para}:${sel.start}`);
    return out;
  }
  out.add(`${sel.para}:${sel.start}`);
  const tokens = tokensOf(data, sel.para) ?? [];
  const t = tokenAt(tokens, sel.start);
  const partner = t && partnerOf(tokens, t);
  // Segments start where words start, so the partner's segment starts at its token offset.
  if (partner) out.add(`${sel.para}:${partner.s}`);
  return out;
}

function TokenLine({ token, lang }: { token: AnalyzedToken; lang: string }) {
  const form = describeForm(token, lang);
  return (
    <p className="mt-2 text-sm text-muted">
      {POS_IT[token.p] ?? token.p}
      {form ? `: ${form}` : ""}
    </p>
  );
}

function WordSelection({
  selection,
  data,
  rate,
  saved,
  onSaved,
  onShowTranslation,
}: {
  selection: Extract<Selection, { kind: "word" }>;
  data: Data;
  rate: number;
  saved: Set<string>;
  onSaved: (vocabId: string) => void;
  onShowTranslation: (para: number) => void;
}) {
  const lang = data.reading.languageCode;
  const tokens = tokensOf(data, selection.para);
  const token = tokenAt(tokens, selection.start);
  if (!token) {
    // No analysis for this span (should not happen for published texts): fall back to the course dictionary.
    return <Lookup key={selection.text} token={selection.text} lang={lang} locale={data.language.locale} rate={rate} saved={saved} onSaved={onSaved} />;
  }
  const text = textOf(data, selection.para);
  const partner = partnerOf(tokens ?? [], token);
  const from = partner ? Math.min(partner.s, token.s) : token.s;
  const to = partner ? Math.max(partner.e, token.e) : token.e;
  return (
    <WordPanel
      key={`${selection.para}:${token.s}`}
      token={token}
      surface={text.slice(token.s, token.e)}
      paragraph={selection.para}
      sentence={sentenceAround(text, from, to)}
      data={data}
      rate={rate}
      onShowTranslation={onShowTranslation}
      savedVocab={saved}
      onSaved={onSaved}
    />
  );
}

function Objectives({ objectives }: { objectives: Data["reading"]["objectives"] }) {
  if (!objectives.grammar.length && !objectives.comprehension.length) return null;
  return (
    <details className="mt-4 text-[0.9375rem]">
      <summary className="cursor-pointer text-sm font-medium">Obiettivi del testo</summary>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {objectives.comprehension.length > 0 && (
          <div>
            <p className="text-sm text-muted">Comprensione</p>
            <ul className="mt-1 ml-4 list-disc leading-relaxed">
              {objectives.comprehension.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
          </div>
        )}
        {objectives.grammar.length > 0 && (
          <div>
            <p className="text-sm text-muted">Grammatica e lessico</p>
            <ul className="mt-1 ml-4 list-disc leading-relaxed">
              {objectives.grammar.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}

const glossToEntry = (g: Gloss): WordEntryData => ({
  term: g.term,
  reading: g.reading,
  partOfSpeech: g.partOfSpeech,
  gender: g.gender,
  ipa: g.ipa,
  details: g.details,
  translation: g.translation,
  example: g.example,
  exampleTranslation: g.exampleTranslation,
  notes: g.notes,
});

function WordCard({
  entry,
  vocabId,
  lang,
  locale,
  rate,
  saved,
  onSaved,
  token = null,
}: {
  entry: WordEntryData;
  vocabId: string;
  lang: string;
  locale: string;
  rate: number;
  saved: Set<string>;
  onSaved: (id: string) => void;
  token?: AnalyzedToken | null;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSaved = saved.has(vocabId);
  async function add() {
    setBusy(true);
    setError(null);
    try {
      await api("/srs/cards", { method: "POST", body: { vocabId } });
      onSaved(vocabId);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <p lang={lang} className="lang text-[1.6rem] leading-tight font-semibold">
          {entry.term}
        </p>
        <SpeakButton text={entry.term} locale={locale} rate={rate} label="Ascolta" />
      </div>
      {token && <TokenLine token={token} lang={lang} />}
      <WordEntryBody entry={entry} languageCode={lang} />
      <div className="mt-4">
        <Button type="button" variant={isSaved ? "ghost" : "secondary"} disabled={isSaved || busy} onClick={add}>
          {isSaved ? "Nel tuo ripasso" : busy ? "Aggiunta…" : "Aggiungi al ripasso"}
        </Button>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </div>
    </div>
  );
}

/** Looks a clicked word up in the course dictionary, keeping exact matches (base form or listed inflected form). */
function Lookup({ token, lang, locale, rate, saved, onSaved }: { token: string; lang: string; locale: string; rate: number; saved: Set<string>; onSaved: (id: string) => void }) {
  const [state, setState] = useState<{ status: "loading" } | { status: "done"; results: DictEntry[] } | { status: "error"; message: string }>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    const t = token.toLocaleLowerCase();
    api<{ results: DictEntry[] }>("/dictionary", { query: { lang, q: token } })
      .then((r) => {
        if (cancelled) return;
        const exact = r.results.filter((e) => bare(e.term) === t || (e.reading && bare(e.reading.normalize("NFD").replace(/\u0301/g, "").normalize("NFC")) === t) || e.details?.forms.some(([, f]) => f.split(/[\s…]+/).map(bare).includes(t)));
        setState({ status: "done", results: exact });
      })
      .catch((e) => !cancelled && setState({ status: "error", message: errorMessage(e) }));
    return () => {
      cancelled = true;
    };
  }, [token, lang]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <p lang={lang} className="lang text-[1.6rem] leading-tight font-semibold">
          {token}
        </p>
        <SpeakButton text={token} locale={locale} rate={rate} label="Ascolta" />
      </div>
      {state.status === "loading" && <p className="mt-3 text-sm text-muted">Ricerca nel dizionario del corso…</p>}
      {state.status === "error" && <p className="mt-3 text-sm text-danger">{state.message}</p>}
      {state.status === "done" && state.results.length === 0 && (
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
          Questa parola non è nel glossario del testo né nel dizionario del corso. Il dizionario riconosce le forme base e le forme flesse registrate; per le altre forme prova a dedurre il significato dal contesto o chiedi all&apos;AI Professor.
        </p>
      )}
      {state.status === "done" &&
        state.results.map((e) => (
          <div key={e.id} className="mt-4 border-t border-rule pt-4">
            <WordCard entry={e} vocabId={e.id} lang={lang} locale={locale} rate={rate} saved={saved} onSaved={onSaved} />
          </div>
        ))}
    </div>
  );
}

function Questions({ questions, readingId, env, initialProgress }: { questions: Data["questions"]; readingId: string; env: ExerciseEnv; initialProgress: Data["progress"] }) {
  const [results, setResults] = useState<Record<string, CheckResult>>({});
  const [rounds, setRounds] = useState<Record<string, number>>({});
  const [completion, setCompletion] = useState<CheckResult["completion"]>(initialProgress ? { firstScore: initialProgress.firstScore, lastScore: initialProgress.bestScore, bestScore: initialProgress.bestScore } : null);
  const [error, setError] = useState<string | null>(null);

  async function check(questionId: string, answer: unknown) {
    setError(null);
    try {
      const r = await api<CheckResult>(`/readings/${encodeURIComponent(readingId)}/check`, { method: "POST", body: { questionId, answer } });
      setResults((prev) => ({ ...prev, [questionId]: r }));
      if (r.completion) setCompletion(r.completion);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function retry(questionId: string) {
    setResults(({ [questionId]: _drop, ...rest }) => rest);
    setRounds((prev) => ({ ...prev, [questionId]: (prev[questionId] ?? 0) + 1 }));
  }

  return (
    <section className="mt-14 max-w-[38rem] border-t border-rule pt-8" aria-labelledby="q-title">
      <h2 id="q-title" className="font-serif text-[1.5rem] font-semibold">
        Domande di comprensione
      </h2>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
        Rispondi dopo aver letto tutto il testo. Conta solo la prima risposta a ciascuna domanda: aggiorna il tuo profilo di lettura e gli errori ricorrenti. Puoi riprovare per esercitarti, ma il profilo non cambia.
      </p>
      {error && (
        <div className="mt-4">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}
      <ol className="mt-8 flex flex-col gap-12">
        {questions.map((q, i) => {
          const result = results[q.id] ?? null;
          return (
            <li key={q.id}>
              <p className="mb-2 text-sm text-muted">
                Domanda {i + 1} di {questions.length}
                {q.answered && !result ? ". Già risposta: un nuovo tentativo è solo esercizio" : ""}
              </p>
              <Exercise key={`${q.id}-${rounds[q.id] ?? 0}`} ex={q.view} env={env} result={result} onCheck={(a) => check(q.id, a)} />
              {result && (
                <div className="mt-5 flex flex-col gap-3">
                  <ResultPanel result={result} env={env} />
                  <p className="text-sm text-muted">
                    {result.firstTry ? (result.xp > 0 ? `Primo tentativo: +${result.xp} XP.` : "Primo tentativo: registrato nel tuo profilo.") : "Tentativo di esercizio: il profilo non cambia."}
                  </p>
                  {result.verdict !== "correct" && (
                    <div>
                      <Button type="button" variant="secondary" onClick={() => retry(q.id)}>
                        Riprova
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {completion && (
        <div className="animate-reveal mt-12 rounded-lg bg-accent-soft px-5 py-4">
          <p className="text-lg font-semibold">Comprensione al primo tentativo: {pct(completion.firstScore)}</p>
          <p className="mt-1 text-[0.9375rem] leading-relaxed">
            {completion.bestScore > completion.firstScore ? `Con i tentativi successivi hai raggiunto il ${pct(completion.bestScore)}. ` : ""}
            {completion.firstScore >= 0.75
              ? "Il testo è alla tua portata: prova il successivo o uno del livello sopra."
              : "Rileggi i paragrafi delle domande sbagliate con la traduzione aperta, poi riprova fra qualche giorno."}
          </p>
          <Link href="/reading" className="mt-3 inline-block text-sm font-medium underline underline-offset-4">
            Torna ai testi
          </Link>
        </div>
      )}
    </section>
  );
}
