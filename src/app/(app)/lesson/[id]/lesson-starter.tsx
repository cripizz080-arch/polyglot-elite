"use client";

import { useState } from "react";
import type { StartedSession } from "@/server/services/learning";
import { api, errorMessage } from "@/lib/client/api";
import { SessionRunner } from "@/components/session-runner";
import { Button, Notice } from "@/components/ui";

/** Theory first, then the graded practice session. */
export function LessonStarter(p: {
  lessonId: string;
  keyboard: string[][];
  achievements: Record<string, { title: string; description: string }>;
  isTest: boolean;
  passThreshold: number;
  objectives: string[];
  bestScore: number | null;
  hasTheory: boolean;
  children: React.ReactNode;
}) {
  const [session, setSession] = useState<StartedSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      setSession(await api<StartedSession>("/sessions", { body: { mode: "lesson", lessonId: p.lessonId } }));
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (session) return <SessionRunner session={session} keyboard={p.keyboard} achievements={p.achievements} exitHref="/path" retryHref={`/lesson/${encodeURIComponent(p.lessonId)}`} />;

  const startBox = (
    <div className="rounded-lg border border-rule bg-surface p-6">
      <h2 className="font-semibold">{p.isTest ? "Verifica" : "Esercizi"}</h2>
      <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted">
        Per superare {p.isTest ? "la verifica" : "la lezione"} serve almeno il {Math.round(p.passThreshold * 100)}% al primo tentativo. Ogni risposta riceve una spiegazione; gli errori tornano alla fine per un secondo tentativo che non cambia il punteggio.
        {p.bestScore !== null && ` Il tuo miglior risultato finora: ${Math.round(p.bestScore * 100)}%.`}
      </p>
      {error && (
        <div className="mt-4">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}
      <Button className="mt-5" onClick={start} disabled={busy}>
        {busy ? "Preparazione…" : p.isTest ? "Inizia la verifica" : p.hasTheory ? "Ho letto la teoria, inizia gli esercizi" : "Inizia gli esercizi"}
      </Button>
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0">
        {p.hasTheory ? p.children : <p className="text-muted">{p.isTest ? "La verifica riprende i contenuti di tutta l'unità." : ""}</p>}
        <div className="mt-10 lg:hidden">{startBox}</div>
      </div>
      <aside className="flex flex-col gap-6 lg:sticky lg:top-10 lg:self-start">
        <div>
          <h2 className="mb-2 text-sm font-semibold">Obiettivi</h2>
          <ul className="flex flex-col gap-1.5 text-[0.9375rem] leading-snug">
            {p.objectives.map((o) => (
              <li key={o} className="border-l-2 border-rule pl-3">
                {o}
              </li>
            ))}
          </ul>
        </div>
        <div className="hidden lg:block">{startBox}</div>
      </aside>
    </div>
  );
}
