import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/server/db";
import {
  listSpeakingTasks,
  speakingAnalysis,
  speakingServices,
} from "@/server/services/speaking";
import type { ReadingFit } from "@/server/services/reading";
import { requireActiveCourse } from "@/server/services/shell";
import {
  CefrTag,
  Empty,
  Meter,
  Notice,
  PageHeader,
  Section,
} from "@/components/ui";
import {
  CATEGORY_STYLE,
  SPEAKING_CRITERIA,
  SPEAKING_CRITERION_LABEL,
  SPEAKING_KIND_LABEL,
} from "@/lib/writing-labels";

export const metadata: Metadata = { title: "Speaking Studio" };

const FIT: Record<ReadingFit, { label: string; cls: string }> = {
  recommended: { label: "Consigliato", cls: "bg-accent text-accent-ink" },
  easy: { label: "Facile per te", cls: "bg-surface-2 text-muted" },
  challenging: { label: "Impegnativo", cls: "bg-warn-soft text-ink" },
};
const pct = (v: number) => `${Math.round(v * 100)}%`;
type Item = Awaited<ReturnType<typeof listSpeakingTasks>>[number];

export default async function SpeakingIndex() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const db = getDb();
  const [tasks, analysis] = await Promise.all([
    listSpeakingTasks(db, user, lang.code),
    speakingAnalysis(db, user, lang.code),
  ]);
  const services = speakingServices();
  const recommended = tasks.filter((t) => t.fit === "recommended");
  const others = tasks.filter((t) => t.fit !== "recommended");

  return (
    <div data-lab="speaking">
      <PageHeader
        title="Speaking Studio"
        lead={`Parla in ${lang.name.it.toLowerCase()}: leggi ad alta voce, rispondi a domande che senti una alla volta, descrivi, esponi, argomenta, sostieni una conversazione. Ogni sessione si chiude con una valutazione per criterio e l'elenco degli errori da correggere.`}
      />

      <div className="mb-8 max-w-2xl space-y-4">
        {!services.stt && (
          <Notice
            tone="warn"
            title="Trascrizione con il riconoscimento vocale del browser"
          >
            Su questo server non è configurato un riconoscitore vocale: la voce
            viene trascritta dal browser (serve Chrome, Edge o Safari). In
            questo modo si ottiene solo il testo, senza tempi né affidabilità
            delle parole, quindi fluidità e pronuncia non vengono misurate. La
            configurazione del riconoscitore è descritta in docs/OPERATIONS.md.
          </Notice>
        )}
        {!services.ai && (
          <Notice title="Valutazione senza AI">
            Le conversazioni simulate richiedono l&apos;interlocutore AI, che
            non è configurato: restano disponibili gli altri compiti.
            Grammatica, lessico, fluidità e pronuncia sono valutati con misure
            automatiche; coerenza e adeguatezza della risposta richiedono
            l&apos;AI e risultano non valutate.
          </Notice>
        )}
      </div>

      {tasks.length === 0 && (
        <Empty title="Nessun compito disponibile">
          I compiti orali di questa lingua non sono ancora stati pubblicati.
        </Empty>
      )}
      {recommended.length > 0 && (
        <Section
          title="Per il tuo livello"
          aside={
            active.enrollment.estimatedLevel
              ? `Livello stimato ${active.enrollment.estimatedLevel}`
              : undefined
          }
        >
          <TaskList items={recommended} ai={services.ai} />
        </Section>
      )}
      {others.length > 0 && (
        <Section
          title={recommended.length > 0 ? "Altri compiti" : "Tutti i compiti"}
        >
          <TaskList items={others} ai={services.ai} />
        </Section>
      )}

      {tasks.length > 0 && (
        <Section
          title="Come parli"
          aside={
            analysis.sessions > 0
              ? `${analysis.sessions} sessioni, ${analysis.speakingTime} minuti di parlato`
              : undefined
          }
        >
          {analysis.sessions === 0 ? (
            <p className="max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
              Dopo la prima sessione vedrai qui la media di ogni criterio, gli
              errori per categoria e l&apos;andamento dei punteggi.
            </p>
          ) : (
            <div className="grid gap-10 lg:grid-cols-2">
              <div>
                <h3 className="text-sm text-muted">Media per criterio</h3>
                <ul className="mt-3 space-y-2.5">
                  {SPEAKING_CRITERIA.map((key) => {
                    const mean = analysis.criteria[key];
                    return (
                      <li
                        key={key}
                        className="grid grid-cols-[9rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-sm"
                      >
                        <span>{SPEAKING_CRITERION_LABEL[key]}</span>
                        {mean === null ? (
                          <span className="text-muted">
                            non ancora valutato
                          </span>
                        ) : (
                          <Meter
                            value={mean}
                            label={`${SPEAKING_CRITERION_LABEL[key]}: ${pct(mean)}`}
                          />
                        )}
                        <span className="text-right tabular-nums text-muted">
                          {mean === null ? "" : pct(mean)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div>
                <h3 className="text-sm text-muted">Errori registrati</h3>
                {analysis.errors.length === 0 ? (
                  <p className="mt-2 text-[0.9375rem]">
                    Nessun errore registrato finora.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2 text-sm">
                    {analysis.errors.map((e) => (
                      <li key={e.category} className="flex items-center gap-2">
                        <span
                          aria-hidden
                          className={`size-2.5 rounded-full ${CATEGORY_STYLE[e.category]?.dot ?? "bg-muted"}`}
                        />
                        <span>{e.label}</span>
                        <span className="ml-auto tabular-nums text-muted">
                          {e.n}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {analysis.scores.length > 0 && (
                  <p className="mt-4 text-sm text-muted">
                    Punteggi delle ultime sessioni:{" "}
                    {analysis.scores
                      .slice(-6)
                      .map((s) => pct(s.score))
                      .join(", ")}
                    .
                  </p>
                )}
              </div>
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

function TaskList({ items, ai }: { items: Item[]; ai: boolean }) {
  return (
    <ul className="divide-y divide-rule/70">
      {items.map((t) => {
        const blocked = t.needsAi && !ai;
        const detail =
          t.kind === "roleplay"
            ? "conversazione con l'AI"
            : t.turns && t.turns > 1
              ? `${t.turns} risposte di ${t.speakSeconds} secondi`
              : `fino a ${minutes(t.speakSeconds)}`;
        return (
          <li key={t.id}>
            <Link
              href={`/speaking/${encodeURIComponent(t.id)}`}
              className="group grid gap-x-5 gap-y-1 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto]"
            >
              <div className="pt-1">
                <CefrTag level={t.cefr} muted={t.fit === "easy" || blocked} />
              </div>
              <div className="min-w-0">
                <p
                  className={`text-[1.25rem] leading-snug group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 ${blocked ? "text-muted" : ""}`}
                >
                  {t.title}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {SPEAKING_KIND_LABEL[t.kind]}, {detail}
                </p>
              </div>
              <div className="flex flex-row flex-wrap items-start gap-3 pt-1 sm:flex-col sm:items-end">
                {blocked ? (
                  <span className="rounded bg-surface-2 px-2 py-0.5 text-xs text-muted">
                    Richiede l&apos;AI
                  </span>
                ) : (
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium ${FIT[t.fit].cls}`}
                  >
                    {FIT[t.fit].label}
                  </span>
                )}
                {t.bestScore !== null && (
                  <span className="text-sm text-muted tabular-nums">
                    {t.sessions === 1 ? "Svolto" : `Svolto ${t.sessions} volte`}
                    , migliore {pct(t.bestScore)}
                  </span>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function minutes(sec: number) {
  if (sec < 60) return `${sec} secondi`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  const mm = m === 1 ? "1 minuto" : `${m} minuti`;
  return s ? `${mm} e ${s} secondi` : mm;
}
