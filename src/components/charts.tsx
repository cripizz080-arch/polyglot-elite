"use client";

/**
 * Small, dependency-free charts. One series each, single accent hue (magnitude),
 * thin marks anchored to the baseline, per-mark hover tooltip, and a data table
 * behind a disclosure so nothing is conveyed by the picture alone.
 */
import { useState } from "react";

const fmtDay = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("it-IT", { day: "numeric", month: "short", timeZone: "UTC" });

export function ActivityBars({ data, goal }: { data: { day: string; xp: number; exercises: number; reviews: number }[]; goal: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(goal, ...data.map((d) => d.xp), 1);
  const H = 120;
  const n = data.length;
  const h = hover !== null ? data[hover] : null;
  return (
    <figure>
      <div className="relative">
        <svg viewBox={`0 0 ${n * 10} ${H}`} preserveAspectRatio="none" className="h-32 w-full" role="img" aria-label={`Punti esperienza negli ultimi ${n} giorni`} onMouseLeave={() => setHover(null)}>
          {/* goal line */}
          <line x1={0} x2={n * 10} y1={H - (goal / max) * H} y2={H - (goal / max) * H} stroke="var(--muted)" strokeDasharray="3 3" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          {data.map((d, i) => {
            const bh = d.xp > 0 ? Math.max(2, (d.xp / max) * H) : 0;
            return (
              <g key={d.day} onMouseEnter={() => setHover(i)}>
                <rect x={i * 10} y={0} width={10} height={H} fill="transparent" />
                {bh > 0 && <rect x={i * 10 + 2} y={H - bh} width={6} height={bh} rx={1.5} fill={hover === i ? "var(--ink)" : "var(--accent)"} />}
              </g>
            );
          })}
          <line x1={0} x2={n * 10} y1={H - 0.5} y2={H - 0.5} stroke="var(--rule)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        </svg>
        {h && hover !== null && (
          <div className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-paper" style={{ left: `${((hover + 0.5) / n) * 100}%` }}>
            <p className="font-semibold">{fmtDay(h.day)}</p>
            <p>
              {h.xp} punti, {h.exercises} esercizi, {h.reviews} ripassi
            </p>
          </div>
        )}
      </div>
      <figcaption className="mt-1 flex justify-between text-xs text-muted">
        <span>{fmtDay(data[0]!.day)}</span>
        <span>linea tratteggiata: obiettivo giornaliero ({goal} punti)</span>
        <span>oggi</span>
      </figcaption>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted">Mostra i dati</summary>
        <table className="mt-2 w-full text-left text-sm tabular-nums">
          <thead>
            <tr className="border-b border-rule text-muted">
              <th className="py-1 font-medium">Giorno</th>
              <th className="py-1 font-medium">Punti</th>
              <th className="py-1 font-medium">Esercizi</th>
              <th className="py-1 font-medium">Ripassi</th>
            </tr>
          </thead>
          <tbody>
            {data
              .filter((d) => d.xp || d.exercises || d.reviews)
              .map((d) => (
                <tr key={d.day} className="border-b border-rule/60">
                  <td className="py-1">{fmtDay(d.day)}</td>
                  <td>{d.xp}</td>
                  <td>{d.exercises}</td>
                  <td>{d.reviews}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** Horizontal bars for 0..1 scores; entries without evidence are shown as "not measured". */
export function ScoreBars({ rows }: { rows: { label: string; value: number | null; note?: string }[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-3 text-sm" title={r.note}>
          <span>{r.label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-surface-2">
            {r.value !== null && <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round(r.value * 100)}%` }} />}
          </span>
          <span className="text-right text-muted tabular-nums">{r.value === null ? "n.d." : `${Math.round(r.value * 100)}%`}</span>
        </li>
      ))}
    </ul>
  );
}
