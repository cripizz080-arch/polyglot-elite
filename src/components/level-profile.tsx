import { CEFR_ORDER } from "@/content/cefr";
import type { LevelProfile, LevelStats } from "@/server/engine/level-estimate";
import { CefrTag, SKILL_LABEL } from "@/components/ui";

const CONFIDENCE = { high: "stima solida", medium: "stima da consolidare", low: "stima debole" } as const;

const pct = (x: number) => `${Math.round(x * 100)}%`;

function cellLabel(cefr: string, st: LevelStats | undefined) {
  if (!st) return `${cefr}: nessuna prova`;
  const status = st.status === "demonstrated" ? "dimostrato" : st.status === "failing" ? "risultati insufficienti" : "in corso";
  return `${cefr}: ${status}, media ${pct(st.mean)} su ${st.n} ${st.n === 1 ? "prova" : "prove"} in ${st.days} ${st.days === 1 ? "giorno" : "giorni"}`;
}

/**
 * One row per skill: the CEFR ladder with the evidence at each level, then the estimate and why.
 * A filled step is demonstrated; a partly filled one is in progress (fill = mean score);
 * an outlined red step has clearly insufficient results.
 */
export function LevelProfileView({ profile }: { profile: LevelProfile & { evidenceCount: number } }) {
  return (
    <div>
      <p className="mb-5 max-w-3xl text-sm leading-relaxed text-muted">{profile.reason}</p>
      <ul className="flex flex-col divide-y divide-rule">
        {profile.skills.map((sk) => {
          const by = new Map(sk.levels.map((l) => [l.cefr, l]));
          return (
            <li key={sk.skill} className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[8rem_minmax(0,22rem)_1fr] md:items-start">
              <div className="font-semibold">{SKILL_LABEL[sk.skill]}</div>
              <div>
                <ol className="grid grid-cols-7 gap-1" aria-label={`Prove per livello in ${SKILL_LABEL[sk.skill]?.toLowerCase()}`}>
                  {CEFR_ORDER.map((c) => {
                    const st = by.get(c);
                    const label = cellLabel(c, st);
                    const fill = st ? (st.status === "demonstrated" ? 1 : Math.max(0.08, Math.min(1, st.mean))) : 0;
                    return (
                      <li key={c} title={label} className="flex flex-col items-center gap-1">
                        <span className={`relative block h-3 w-full overflow-hidden rounded-sm ${st?.status === "failing" ? "border border-danger bg-transparent" : "bg-surface-2"}`}>
                          {st && st.status !== "failing" && (
                            <span className={`absolute inset-y-0 left-0 block ${st.status === "demonstrated" ? "bg-accent" : "bg-accent/45"}`} style={{ width: `${Math.round(fill * 100)}%` }} />
                          )}
                        </span>
                        <span className={`text-[0.7rem] tabular-nums ${sk.level === c ? "font-semibold text-ink" : "text-muted"}`}>{c}</span>
                        <span className="sr-only">{label}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
              <div className="text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  {sk.level ? <CefrTag level={sk.level} muted={sk.fromPlacement} /> : <span className="text-muted">n.d.</span>}
                  <span className="text-muted">{sk.fromPlacement ? "dal test d'ingresso" : sk.level ? CONFIDENCE[sk.confidence] : "nessun livello dimostrato"}</span>
                </div>
                <p className="mt-1 leading-relaxed text-muted">{sk.reason}</p>
                {sk.next && sk.next.missing.length > 0 && (
                  <p className="mt-1 leading-relaxed">
                    Per {sk.next.cefr}: {sk.next.missing.join(", ")}.
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 max-w-3xl text-xs leading-relaxed text-muted">
        Un livello conta come dimostrato con almeno il 70% di media su prove sufficienti, in almeno due giorni diversi e con risultati costanti, oppure con una sezione d&apos;esame
        superata a quel livello. Le prove recenti pesano di più (dimezzano il peso ogni 90 giorni). È una stima dell&apos;app basata su {profile.evidenceCount}{" "}
        {profile.evidenceCount === 1 ? "prova" : "prove"}, non una certificazione QCER.
      </p>
    </div>
  );
}
