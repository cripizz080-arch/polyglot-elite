"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/client/api";
import { SpeakButton } from "@/components/exercise";
import { Button, Empty, LinkButton, Meter, Notice } from "@/components/ui";

interface Card {
  cardId: string;
  mode: "recognition" | "production";
  term: string;
  reading: string | null;
  translation: string;
  example: string | null;
  exampleTranslation: string | null;
  notes: string | null;
  partOfSpeech: string;
  ipa: string | null;
}
interface ReviewResult {
  rating: number;
  verdict: "correct" | "almost" | "incorrect" | null;
  expected: string;
  scheduledDays: number;
}

const RATINGS = [
  { r: 1, label: "Non ricordavo", hint: "torna tra pochi minuti" },
  { r: 2, label: "Difficile", hint: "intervallo breve" },
  { r: 3, label: "Ricordavo", hint: "intervallo normale" },
  { r: 4, label: "Facile", hint: "intervallo lungo" },
] as const;

const days = (d: number) => (d < 1 ? "meno di un giorno" : d === 1 ? "1 giorno" : `${Math.round(d)} giorni`);

export function ReviewSession({ languageCode, locale, keyboard, dueCount, pace }: { languageCode: string; locale: string; keyboard: string[][]; dueCount: number; pace: string }) {
  const router = useRouter();
  const [cards, setCards] = useState<Card[] | null>(null);
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shownAt = useRef(0); // set when each item is shown (effect below)
  const inputRef = useRef<HTMLInputElement>(null);

  const card = cards?.[i];
  useEffect(() => {
    shownAt.current = Date.now();
    if (card?.mode === "production") inputRef.current?.focus();
  }, [card]);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ cards: Card[] }>("/review", { query: { lang: languageCode } });
      setCards(r.cards);
      setI(0);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function submit(body: { rating?: number; answer?: string }) {
    if (!card) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await api<ReviewResult>("/review", { body: { cardId: card.cardId, mode: card.mode, ...body, responseMs: Date.now() - shownAt.current } }));
      setRevealed(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function next() {
    setResult(null);
    setRevealed(false);
    setTyped("");
    setI((n) => n + 1);
  }

  if (!cards)
    return dueCount === 0 ? (
      <Empty title="Nessuna parola in scadenza" action={<LinkButton href="/path" variant="secondary">Continua il percorso</LinkButton>}>
        Le parole entrano nel ripasso quando superi una lezione. Torneranno qui alla data calcolata per ciascuna.
      </Empty>
    ) : (
      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={start} disabled={busy}>
          {busy ? "Preparazione…" : `Ripassa ${dueCount} ${dueCount === 1 ? "parola" : "parole"}`}
        </Button>
        <p className="text-sm text-muted">Al massimo {pace === "relaxed" ? 10 : pace === "intensive" ? 40 : 20} per sessione, secondo il ritmo scelto nelle impostazioni.</p>
        {error && <Notice tone="danger">{error}</Notice>}
      </div>
    );

  if (!card)
    return (
      <div className="animate-reveal">
        <p className="font-semibold">Ripasso completato: {cards.length} parole.</p>
        <p className="mt-1 text-sm text-muted">Ogni parola è stata riprogrammata in base a quanto bene l&apos;hai ricordata.</p>
        <Button
          className="mt-4"
          variant="secondary"
          onClick={() => {
            setCards(null);
            router.refresh();
          }}
        >
          Aggiorna l&apos;archivio
        </Button>
      </div>
    );

  return (
    <div className="max-w-xl">
      <div className="mb-6 flex items-center gap-3">
        <Meter value={i / cards.length} label="Avanzamento del ripasso" className="flex-1" />
        <span className="text-sm text-muted tabular-nums">
          {i + 1}/{cards.length}
        </span>
      </div>
      {error && (
        <div className="mb-4">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}

      <div className="rounded-lg border border-rule bg-surface p-6">
        <p className="mb-3 text-sm text-muted">{card.mode === "recognition" ? "Che cosa significa?" : "Scrivi la parola"}</p>
        {card.mode === "recognition" ? (
          <div className="flex items-center gap-3">
            <p lang={languageCode} className="lang text-[2.25rem] leading-tight font-semibold">
              {card.term}
            </p>
            <SpeakButton text={card.term} locale={locale} label="Ascolta" />
          </div>
        ) : (
          <p className="text-[1.6rem] leading-tight">{card.translation}</p>
        )}

        {card.mode === "production" && !result && (
          <form
            className="mt-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.trim()) void submit({ answer: typed });
            }}
          >
            <input
              ref={inputRef}
              lang={languageCode}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              aria-label="La parola nella lingua che studi"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="lang h-12 w-full rounded-md border border-rule bg-paper px-3 text-[1.3rem] focus:border-accent focus:outline-none"
            />
            {keyboard.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {keyboard.flat().map((ch) => (
                  <button key={ch} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setTyped((t) => t + ch)} className="lang h-8 min-w-8 rounded border border-rule bg-surface px-1.5 hover:border-accent">
                    {ch}
                  </button>
                ))}
              </div>
            )}
            <Button type="submit" className="mt-4" disabled={busy || !typed.trim()}>
              Verifica
            </Button>
          </form>
        )}

        {revealed && (
          <div className="mt-5 animate-reveal border-t border-rule pt-4">
            {card.mode === "recognition" ? (
              <p className="text-xl">{card.translation}</p>
            ) : (
              <div className="flex items-center gap-3">
                <p lang={languageCode} className="lang text-[1.8rem] font-semibold">
                  {card.term}
                </p>
                <SpeakButton text={card.term} locale={locale} label="Ascolta" />
              </div>
            )}
            {(card.ipa || card.reading) && <p className="mt-1 text-muted">{card.ipa ?? card.reading}</p>}
            {card.example && (
              <p className="mt-3">
                <span lang={languageCode} className="lang text-[1.1rem]">
                  {card.example}
                </span>
                {card.exampleTranslation && <span className="block text-sm text-muted">{card.exampleTranslation}</span>}
              </p>
            )}
            {card.notes && <p className="mt-2 text-sm">{card.notes}</p>}
          </div>
        )}
      </div>

      <div className="mt-5">
        {result ? (
          <div className="flex flex-wrap items-center gap-4">
            <p className="text-sm">
              {result.verdict === "correct" ? "Esatto." : result.verdict === "almost" ? "Quasi: controlla la grafia." : result.verdict === "incorrect" ? "Non corretto." : ""} Prossimo ripasso tra {days(result.scheduledDays)}.
            </p>
            <Button onClick={next} autoFocus>
              Continua
            </Button>
          </div>
        ) : card.mode === "recognition" && !revealed ? (
          <Button onClick={() => setRevealed(true)}>Mostra il significato</Button>
        ) : card.mode === "recognition" ? (
          <div>
            <p className="mb-2 text-sm text-muted">Quanto bene lo ricordavi? Sii onesto: l&apos;intervallo successivo dipende da questo.</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {RATINGS.map((x) => (
                <button key={x.r} type="button" disabled={busy} onClick={() => submit({ rating: x.r })} className="rounded-md border border-rule bg-surface px-3 py-2 text-left hover:border-accent disabled:opacity-50">
                  <span className="block text-sm font-medium">{x.label}</span>
                  <span className="block text-xs text-muted">{x.hint}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
