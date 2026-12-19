"use client";

import Link from "next/link";
import { useState } from "react";
import type { StartedSession } from "@/server/services/learning";
import { api, errorMessage } from "@/lib/client/api";
import { SessionRunner } from "@/components/session-runner";
import { Button, Meter, Notice } from "@/components/ui";


export function PracticeStarter(p: { languageCode: string; keyboard: string[][]; achievements: Record<string, { title: string; description: string }>; topics: { label: string; mastery: number }[] }) {
  const [session, setSession] = useState<StartedSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (session) return <SessionRunner session={session} keyboard={p.keyboard} achievements={p.achievements} exitHref="/path" />;

  return (
    <div className="max-w-xl">
      <h2 className="mb-3 text-sm font-semibold">Argomenti su cui lavorerai</h2>
      <ul className="mb-6 flex flex-col gap-3">
        {p.topics.map((t) => (
          <li key={t.label}>
            <div className="mb-1 flex justify-between text-sm">
              <span>{t.label}</span>
              <span className="text-muted tabular-nums">padronanza {Math.round(t.mastery * 100)}%</span>
            </div>
            <Meter value={t.mastery} label={`Padronanza: ${t.label}`} />
          </li>
        ))}
      </ul>
      {error && (
        <div className="mb-4">
          <Notice tone="warn">{error}</Notice>
        </div>
      )}
      <Button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            setSession(await api<StartedSession>("/sessions", { body: { mode: "weak_points", languageCode: p.languageCode } }));
          } catch (e) {
            setError(errorMessage(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Preparazione…" : "Inizia la sessione di recupero"}
      </Button>
      <p className="mt-4 text-sm text-muted">
        Prima di iniziare puoi rileggere la teoria dal <Link href="/grammar" className="underline underline-offset-4">Grammar Academy</Link>.
      </p>
    </div>
  );
}
