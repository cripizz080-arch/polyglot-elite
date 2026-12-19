"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { KnowledgeNode, KnowledgeState } from "@/server/services/knowledge";
import { SKILL_LABEL } from "@/components/ui";

const KIND: Record<KnowledgeNode["kind"], string> = { grammar: "Grammatica", phonetics: "Fonetica e scrittura", vocabulary: "Lessico", communication: "Comunicazione" };
const KIND_ORDER: KnowledgeNode["kind"][] = ["phonetics", "grammar", "vocabulary", "communication"];

export function KnowledgeGrid({ nodes, labels, states }: { nodes: KnowledgeNode[]; labels: Record<KnowledgeState, string>; states: KnowledgeState[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<KnowledgeState | "all">("all");
  const byLevel = useMemo(() => {
    const m = new Map<string, KnowledgeNode[]>();
    for (const n of nodes) m.set(n.cefr, [...(m.get(n.cefr) ?? []), n]);
    return [...m];
  }, [nodes]);
  const sel = nodes.find((n) => n.topic === selected) ?? null;
  const idx = (s: KnowledgeState) => states.indexOf(s);
  const label = (t: string) => nodes.find((n) => n.topic === t)?.label ?? t;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <div className="mb-6 flex flex-wrap gap-1" role="group" aria-label="Filtra per stato">
          {(["all", ...states] as const).map((s) => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)} className={`h-8 rounded-md px-3 text-sm ${filter === s ? "bg-ink text-paper" : "text-muted hover:bg-surface-2"}`}>
              {s === "all" ? "Tutti" : labels[s]}
            </button>
          ))}
        </div>
        {byLevel.map(([cefr, list]) => (
          <section key={cefr} className="mb-8">
            <h2 className="mb-3 font-serif text-xl font-semibold">{cefr}</h2>
            {KIND_ORDER.map((k) => {
              const items = list.filter((n) => n.kind === k && (filter === "all" || n.state === filter));
              if (!items.length) return null;
              return (
                <div key={k} className="mb-4">
                  <h3 className="mb-2 text-sm text-muted">{KIND[k]}</h3>
                  <ul className="flex flex-wrap gap-1.5">
                    {items.map((n) => (
                      <li key={n.topic}>
                        <button
                          type="button"
                          onClick={() => setSelected(n.topic)}
                          aria-pressed={selected === n.topic}
                          title={`${n.label}: ${labels[n.state]}`}
                          className={`flex h-9 items-center gap-2 rounded-md border bg-surface pr-3 pl-1.5 text-sm ${selected === n.topic ? "border-accent ring-1 ring-accent" : "border-rule hover:border-ink/40"}`}
                        >
                          <span aria-hidden className="h-6 w-2 rounded-sm" style={{ background: `var(--k${idx(n.state)})` }} />
                          <span className="max-w-60 truncate">{n.label}</span>
                          <span className="sr-only">, {labels[n.state]}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        ))}
      </div>

      <aside className="lg:sticky lg:top-10 lg:self-start" aria-live="polite">
        {sel ? (
          <div className="rounded-lg border border-rule bg-surface p-5">
            <p className="flex items-center gap-2 text-sm">
              <span aria-hidden className="size-3 rounded-sm" style={{ background: `var(--k${idx(sel.state)})` }} />
              {labels[sel.state]}
            </p>
            <h2 className="mt-2 text-lg font-semibold">{sel.label}</h2>
            <dl className="mt-4 grid grid-cols-[8rem_1fr] gap-y-1.5 text-sm">
              <dt className="text-muted">Padronanza</dt>
              <dd className="tabular-nums">{sel.evidence.mastery === null ? "n.d." : `${Math.round(sel.evidence.mastery * 100)}%`}</dd>
              <dt className="text-muted">Risposte</dt>
              <dd className="tabular-nums">{sel.evidence.attempts}</dd>
              <dt className="text-muted">Giorni di studio</dt>
              <dd className="tabular-nums">{sel.evidence.days}</dd>
              <dt className="text-muted">Tenuta nel tempo</dt>
              <dd className="tabular-nums">{sel.evidence.spanDays} giorni</dd>
              <dt className="text-muted">Competenze</dt>
              <dd>{sel.skills.map((s) => SKILL_LABEL[s]).join(", ")}</dd>
            </dl>
            {sel.prerequisites.length > 0 && (
              <div className="mt-4 text-sm">
                <p className="text-muted">Si basa su</p>
                <ul className="mt-1">
                  {sel.prerequisites.map((t) => (
                    <li key={t}>
                      <button type="button" className="text-left underline-offset-4 hover:underline" onClick={() => setSelected(t)}>
                        {label(t)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-4 text-sm">
              Introdotto in{" "}
              <Link href={`/lesson/${sel.lessonId}`} className="font-medium text-accent underline-offset-4 hover:underline">
                {sel.lessonTitle}
              </Link>
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted">Seleziona un argomento per vedere le prove su cui si basa il suo stato e da quali argomenti dipende.</p>
        )}
      </aside>
    </div>
  );
}
