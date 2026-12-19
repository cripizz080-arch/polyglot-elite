import type { Metadata } from "next";
import { getDb } from "@/server/db";
import { getKnowledgeMap, KNOWLEDGE_STATES, STATE_LABEL } from "@/server/services/knowledge";
import { requireActiveCourse } from "@/server/services/shell";
import { Empty, LinkButton, PageHeader } from "@/components/ui";
import { KnowledgeGrid } from "./knowledge-grid";

export const metadata: Metadata = { title: "Knowledge Map" };

export default async function KnowledgePage() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const { nodes, counts } = await getKnowledgeMap(getDb(), user.id, lang.code);
  const studied = nodes.length - counts.not_started;

  return (
    <>
      <PageHeader
        title="Knowledge Map"
        lead={`Tutti gli argomenti del corso di ${lang.name.it.toLowerCase()} con il loro stato di acquisizione. Lo stato dipende solo dalle tue risposte al primo tentativo: precisione, numero di prove, giorni diversi e tenuta nel tempo. Aver completato una lezione non basta per risultare «acquisito».`}
      />
      <dl className="mb-10 grid grid-cols-3 gap-x-6 gap-y-4 sm:grid-cols-6">
        {KNOWLEDGE_STATES.map((s, i) => (
          <div key={s}>
            <dt className="flex items-center gap-2 text-sm text-muted">
              <span aria-hidden className="size-3 rounded-sm border border-ink/10" style={{ background: `var(--k${i})` }} />
              {STATE_LABEL[s]}
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{counts[s]}</dd>
          </div>
        ))}
      </dl>
      {studied === 0 ? (
        <div className="mb-10">
          <Empty title="La mappa si colora studiando" action={<LinkButton href="/path">Apri il percorso</LinkButton>}>
            Ogni argomento passa da «Introdotto» quando apri la lezione fino a «Padronanza avanzata» quando lo usi correttamente in giorni diversi per almeno una settimana.
          </Empty>
        </div>
      ) : null}
      <KnowledgeGrid nodes={nodes} labels={STATE_LABEL} states={[...KNOWLEDGE_STATES]} />
      <section className="mt-12 max-w-3xl text-sm leading-relaxed text-muted">
        <h2 className="mb-2 font-semibold text-ink">Come viene calcolato lo stato</h2>
        <p>
          Introdotto: lezione aperta o meno di 3 risposte. In acquisizione: padronanza sotto il 60%. Consolidamento: almeno 60%. Acquisito: almeno 80% con 6 risposte in 2 giorni diversi. Padronanza avanzata: almeno 90% con 10 risposte in 3 giorni diversi e risposte corrette distanti almeno 7 giorni. La padronanza è una media mobile che pesa di più le risposte recenti, quindi uno stato può anche scendere.
        </p>
      </section>
    </>
  );
}
