"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/client/api";
import { Button, Notice } from "@/components/ui";

interface Mode {
  id: string;
  title: string;
  description: string;
  group: string;
  minLevel: string;
  available: boolean;
}

export function ModePicker({ languageCode, level, groups, modes, scenarios }: { languageCode: string; level: string; groups: { id: string; title: string }[]; modes: Mode[]; scenarios: readonly string[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<string>("everyday");
  const [scenario, setScenario] = useState<string>(scenarios[0]!);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = modes.find((m) => m.id === mode);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ conversation: { id: string } }>("/tutor/conversations", { body: { languageCode, mode, scenario: mode === "roleplay" ? scenario : null } });
      router.push(`/professor/${r.conversation.id}`);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <div>
      <fieldset className="flex flex-col gap-8">
        <legend className="sr-only">Modalità del tutor</legend>
        {groups.map((g) => (
          <div key={g.id}>
            <h2 className="mb-3 border-b border-rule pb-2 text-base font-semibold">{g.title}</h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {modes
                .filter((m) => m.group === g.id)
                .map((m) => (
                  <label
                    key={m.id}
                    className={`relative flex cursor-pointer flex-col rounded-md border bg-surface p-4 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-55 ${mode === m.id ? "border-accent ring-1 ring-accent" : "border-rule hover:border-ink/40"}`}
                  >
                    <input type="radio" name="mode" value={m.id} checked={mode === m.id} disabled={!m.available} onChange={() => setMode(m.id)} className="sr-only" />
                    <span className="font-semibold">{m.title}</span>
                    <span className="mt-1 text-sm leading-snug text-muted">{m.description}</span>
                    {!m.available && <span className="mt-2 text-xs text-muted">Disponibile dal livello {m.minLevel} (il tuo: {level})</span>}
                  </label>
                ))}
            </div>
          </div>
        ))}
      </fieldset>

      <div className="sticky bottom-0 mt-8 flex flex-wrap items-end gap-4 border-t border-rule bg-paper/95 py-4 backdrop-blur">
        {mode === "roleplay" && (
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">Situazione</span>
            <select value={scenario} onChange={(e) => setScenario(e.target.value)} className="h-10 rounded-md border border-rule bg-surface px-3 text-[0.9375rem]">
              {scenarios.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
        <Button onClick={create} disabled={busy || !selected?.available}>
          {busy ? "Apertura…" : `Inizia: ${selected?.title ?? ""}`}
        </Button>
        {error && <Notice tone="danger">{error}</Notice>}
      </div>
    </div>
  );
}
