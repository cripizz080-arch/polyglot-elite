import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/server/db";
import { examOverview } from "@/server/services/exam";
import { requireActiveCourse } from "@/server/services/shell";
import { CefrTag, LinkButton, Notice, PageHeader, Section } from "@/components/ui";
import { EXAM_LEVEL_NOTE, EXAM_SECTION_LABEL, OUTCOME } from "@/lib/exam-labels";
import { StartExam } from "./start-button";

export const metadata: Metadata = { title: "Examination Center" };

const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${Math.round(v * 100)}%`);
const date = (d: Date | null) =>
  d
    ? new Intl.DateTimeFormat("it-IT", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(d)
    : "";

export default async function ExamsIndex() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const o = await examOverview(getDb(), user, lang.code);
  const threshold = Math.round(o.threshold * 100);

  return (
    <div data-lab="exams">
      <PageHeader
        title="Examination Center"
        lead={`Simulazioni d'esame di ${lang.name.it.toLowerCase()} dall'A1 al C2, con quattro prove a tempo: comprensione scritta, comprensione orale, produzione scritta e produzione orale. Durante la prova non ricevi correzioni: il risultato arriva alla fine, sezione per sezione.`}
      />

      <div className="mb-8 max-w-2xl space-y-3">
        <Notice title="Una simulazione, non una certificazione">
          Il formato si ispira alle certificazioni ufficiali (Cambridge, DELE, Goethe-Zertifikat, TORFL), ma il risultato è una stima di Polyglot Elite e non ha valore legale. Per un certificato
          riconosciuto serve l&apos;esame presso un ente autorizzato.
        </Notice>
        {(!o.services.ai || !o.services.stt) && (
          <Notice tone="warn" title="Valutazione parziale su questo server">
            {!o.services.ai &&
              "Senza un servizio AI la produzione scritta e orale è valutata solo su criteri misurabili (errori, fluidità, chiarezza), e il punteggio di quelle sezioni è indicato come provvisorio. "}
            {!o.services.stt && "Senza riconoscimento vocale sul server, la prova orale usa quello del browser (Chrome o Edge), senza misure di fluidità."}
          </Notice>
        )}
      </div>

      {o.active && (
        <Section title="Esame in corso">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-rule bg-surface p-5">
            <div className="flex items-center gap-3">
              <CefrTag level={o.active.level} />
              <p>
                Simulazione {o.active.level}, iniziata il {date(o.active.startedAt)}. Sezioni consegnate: {o.active.done} di 4.
              </p>
            </div>
            <LinkButton href={`/exams/${o.active.id}`}>Riprendi l&apos;esame</LinkButton>
          </div>
        </Section>
      )}

      <Section title="Livelli" aside={o.estimatedLevel ? `Il tuo livello stimato: ${o.estimatedLevel}` : undefined}>
        <p className="mb-5 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
          Per superare la simulazione servono almeno il {threshold}% in ognuna delle quattro sezioni e il {threshold}% di media. Ogni sezione ha il suo tempo, che parte quando la apri; l&apos;ascolto
          si può riprodurre due volte.
        </p>
        <ul className="divide-y divide-rule border-y border-rule">
          {o.levels.map((l) => (
            <li key={l.level} className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="flex max-w-xl items-start gap-3">
                <CefrTag level={l.level} muted={!l.available} />
                <div>
                  <p className="font-medium">Simulazione {l.level}</p>
                  <p className="text-sm text-muted">{l.available ? EXAM_LEVEL_NOTE[l.level] : "Mancano ancora i materiali di una delle sezioni."}</p>
                </div>
              </div>
              {l.available && <StartExam lang={lang.code} level={l.level} disabled={o.active !== null} />}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Storico" aside={o.history.length ? `${o.history.length} ${o.history.length === 1 ? "esame concluso" : "esami conclusi"}` : undefined}>
        {o.history.length === 0 ? (
          <p className="text-[0.9375rem] text-muted">Qui troverai i risultati delle simulazioni concluse, con il punteggio di ogni sezione.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="text-muted">
                <tr className="border-b border-rule">
                  <th className="py-2 pr-3 font-normal">Livello</th>
                  <th className="py-2 pr-3 font-normal">Data</th>
                  {(["reading", "listening", "writing", "speaking"] as const).map((x) => (
                    <th key={x} className="py-2 pr-3 font-normal">
                      {EXAM_SECTION_LABEL[x]}
                    </th>
                  ))}
                  <th className="py-2 pr-3 font-normal">Totale</th>
                  <th className="py-2 font-normal">Esito</th>
                </tr>
              </thead>
              <tbody>
                {o.history.map((h) => {
                  const out = OUTCOME[String(h.passed) as keyof typeof OUTCOME];
                  return (
                    <tr key={h.id} className="border-b border-rule">
                      <td className="py-2.5 pr-3">
                        <Link href={`/exams/${h.id}`} className="underline decoration-1 underline-offset-4">
                          {h.level}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-3 text-muted">{date(h.completedAt)}</td>
                      {(["reading", "listening", "writing", "speaking"] as const).map((x) => (
                        <td key={x} className="py-2.5 pr-3 tabular-nums">
                          {pct(h.sections?.[x].score)}
                        </td>
                      ))}
                      <td className="py-2.5 pr-3 font-medium tabular-nums">{pct(h.score)}</td>
                      <td className="py-2.5">
                        <span className={`rounded px-2 py-0.5 text-xs ${out.cls}`}>{out.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}
