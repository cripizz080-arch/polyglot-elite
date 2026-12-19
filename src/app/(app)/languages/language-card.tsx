"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/client/api";
import { Button, CefrTag, LinkButton, Notice } from "@/components/ui";

interface Props {
  code: string;
  nativeName: string;
  name: string;
  description: string;
  scriptName: string;
  limitations: string | null;
  active: boolean;
  enrollment: { level: string | null; placement: "pending" | "completed" | "skipped"; xp: number } | null;
}

export function LanguageCard(p: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(key: string, fn: () => Promise<unknown>, then?: string) {
    setBusy(key);
    setError(null);
    try {
      await fn();
      if (then) router.push(then);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const e = p.enrollment;
  return (
    <article className={`flex flex-col rounded-lg border bg-surface p-6 ${p.active ? "border-accent" : "border-rule"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 lang={p.code} className="lang text-[1.9rem] leading-none font-semibold">
            {p.nativeName}
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            {p.name}, {p.scriptName.toLowerCase()}
          </p>
        </div>
        {e?.level && <CefrTag level={e.level} />}
      </div>
      <p className="mt-4 text-[0.9375rem] leading-relaxed">{p.description}</p>
      {p.limitations && <p className="mt-3 text-sm leading-relaxed text-muted">{p.limitations}</p>}

      <div className="mt-auto pt-6">
        {error && (
          <div className="mb-3">
            <Notice tone="danger">{error}</Notice>
          </div>
        )}
        {!e ? (
          <Button disabled={busy !== null} onClick={() => run("enroll", () => api("/enrollments", { body: { languageCode: p.code } }), `/placement/${p.code}`)}>
            {busy === "enroll" ? "Iscrizione…" : `Studia ${p.name.toLowerCase()}`}
          </Button>
        ) : e.placement === "pending" ? (
          <div className="flex flex-wrap gap-2">
            <LinkButton href={`/placement/${p.code}`}>Fai il test d&apos;ingresso</LinkButton>
            <Button variant="secondary" disabled={busy !== null} onClick={() => run("skip", () => api("/placement/skip", { body: { languageCode: p.code } }), "/path")}>
              {busy === "skip" ? "…" : "Parto da zero (A0)"}
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {p.active ? (
              <LinkButton href="/path">Apri il percorso</LinkButton>
            ) : (
              <Button disabled={busy !== null} onClick={() => run("activate", () => api("/me/active-language", { body: { languageCode: p.code } }), "/overview")}>
                {busy === "activate" ? "…" : "Studia ora questa lingua"}
              </Button>
            )}
            <LinkButton href={`/placement/${p.code}`} variant="ghost">
              Ripeti il test
            </LinkButton>
            <span className="ml-auto text-sm text-muted tabular-nums">{e.xp} punti esperienza</span>
          </div>
        )}
      </div>
    </article>
  );
}
