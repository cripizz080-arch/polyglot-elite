"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/client/api";
import { SpeakButton } from "@/components/exercise";
import { WordEntryBody, type WordEntryData } from "@/components/word-entry";

interface Entry extends WordEntryData {
  id: string;
  lesson: { id: string; title: string } | null;
}

export function Dictionary({ languageCode, locale }: { languageCode: string; locale: string }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Results of a previous query are hidden as soon as the field is cleared.
  const shown = q.trim() ? results : null;

  useEffect(() => {
    const query = q.trim();
    if (!query) return;
    const t = setTimeout(async () => {
      try {
        const r = await api<{ results: Entry[] }>("/dictionary", { query: { lang: languageCode, q: query } });
        setResults(r.results);
        setError(null);
      } catch (e) {
        setError(errorMessage(e));
      }
    }, 220);
    return () => clearTimeout(t);
  }, [q, languageCode]);

  return (
    <div>
      <label htmlFor="dict-q" className="mb-1.5 block text-sm text-muted">
        Cerca una parola nella lingua che studi o in italiano. Il dizionario contiene solo il lessico verificato del corso.
      </label>
      <input
        id="dict-q"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cerca…"
        className="h-11 w-full max-w-md rounded-md border border-rule bg-surface px-3 text-base focus:border-accent focus:outline-none"
      />
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      {shown && shown.length === 0 && <p className="mt-4 text-sm text-muted">Nessuna parola del corso corrisponde a «{q}».</p>}
      {shown && shown.length > 0 && (
        <ul className="mt-5 grid gap-x-10 gap-y-6 md:grid-cols-2">
          {shown.map((e) => (
            <li key={e.id} className="border-t border-rule pt-4">
              <div className="flex flex-wrap items-center gap-3">
                <p lang={languageCode} className="lang text-[1.6rem] leading-tight font-semibold">
                  {e.term}
                </p>
                <SpeakButton text={e.term} locale={locale} label="Ascolta" />
              </div>
              <WordEntryBody entry={e} languageCode={languageCode} />
              {e.lesson && <p className="mt-2 text-xs text-muted">Dalla lezione «{e.lesson.title}»</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
