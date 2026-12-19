import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/server/db";
import { listWritingTasks, writingAnalysis } from "@/server/services/writing";
import type { ReadingFit } from "@/server/services/reading";
import { requireActiveCourse } from "@/server/services/shell";
import { grammarCheckerConfigured } from "@/server/language/grammar";
import { getTutorProvider } from "@/server/ai";
import { CefrTag, Empty, Meter, Notice, PageHeader, Section } from "@/components/ui";
import { REGISTER_LABEL, WRITING_GENRE_LABEL, CATEGORY_STYLE } from "@/lib/writing-labels";

export const metadata: Metadata = { title: "Writing Lab" };

const FIT: Record<ReadingFit, { label: string; cls: string }> = {
  recommended: { label: "Consigliato", cls: "bg-accent text-accent-ink" },
  easy: { label: "Facile per te", cls: "bg-surface-2 text-muted" },
  challenging: { label: "Impegnativo", cls: "bg-warn-soft text-ink" },
};
const pct = (v: number) => `${Math.round(v * 100)}%`;
type Item = Awaited<ReturnType<typeof listWritingTasks>>[number];

export default async function WritingIndex() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const db = getDb();
  const [tasks, analysis] = await Promise.all([listWritingTasks(db, user, lang.code), writingAnalysis(db, user, lang.code)]);
  const grammar = grammarCheckerConfigured();
  const ai = getTutorProvider() !== null;
  const recommended = tasks.filter((t) => t.fit === "recommended");
  const others = tasks.filter((t) => t.fit !== "recommended");

  return (
    <div data-lab="writing">
      <PageHeader
        title="Writing Lab"
        lead={`Scrivi in ${lang.name.it.toLowerCase()}: messaggi, email, lettere, recensioni, riassunti, saggi. Il controllo ti mostra dove sono i problemi e di che tipo sono, ma non li corregge al posto tuo: prova a sistemarli da solo, poi consegna. Alla consegna ricevi la valutazione, le correzioni spiegate e un testo modello.`}
      />

      {!grammar && !ai && (
        <div className="mb-8 max-w-2xl">
          <Notice tone="warn" title="Correzione non disponibile su questo server">
            Non sono configurati né il correttore automatico (LanguageTool) né un servizio AI: puoi scrivere e salvare i testi, ma non riceverai correzioni. La configurazione è descritta in docs/OPERATIONS.md.
          </Notice>
        </div>
      )}
      {grammar && !ai && (
        <div className="mb-8 max-w-2xl">
          <Notice title="Correzione automatica senza AI">
            I testi sono controllati da LanguageTool, che trova molti errori di grammatica e ortografia ma non tutti, e non valuta contenuto, coerenza e registro. Il punteggio si basa quindi solo su criteri misurabili: lo vedrai indicato nella valutazione.
          </Notice>
        </div>
      )}

      {tasks.length === 0 && <Empty title="Nessuna consegna disponibile">Le consegne di scrittura di questa lingua non sono ancora state pubblicate.</Empty>}
      {recommended.length > 0 && (
        <Section title="Per il tuo livello" aside={active.enrollment.estimatedLevel ? `Livello stimato ${active.enrollment.estimatedLevel}` : undefined}>
          <TaskList items={recommended} langCode={lang.code} />
        </Section>
      )}
      {others.length > 0 && (
        <Section title={recommended.length > 0 ? "Altre consegne" : "Tutte le consegne"}>
          <TaskList items={others} langCode={lang.code} />
        </Section>
      )}

      {tasks.length > 0 && (
        <Section title="Come scrivi" aside={analysis.texts > 0 ? `${analysis.texts} testi, ${analysis.words} parole` : undefined}>
          {analysis.texts === 0 ? (
            <p className="max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
              Dopo la prima consegna vedrai qui gli errori per categoria (contati sulla prima versione, quella scritta senza aiuto), quanti ne correggi da solo e l&apos;andamento dei punteggi.
            </p>
          ) : (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
              <div>
                <h3 className="text-sm text-muted">Errori nella prima versione, ogni 100 parole</h3>
                {analysis.byCategory.length === 0 ? (
                  <p className="mt-2 text-[0.9375rem]">Nessun errore trovato nelle prime versioni.</p>
                ) : (
                  <ul className="mt-3 space-y-2.5">
                    {analysis.byCategory.map((c) => (
                      <li key={c.category} className="grid grid-cols-[8rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-sm">
                        <span className="flex items-center gap-2">
                          <span aria-hidden className={`size-2.5 rounded-full ${CATEGORY_STYLE[c.category]?.dot ?? "bg-muted"}`} />
                          {c.label}
                        </span>
                        <Meter value={Math.min(1, c.per100 / 10)} label={`${c.label}: ${c.per100} ogni 100 parole`} />
                        <span className="text-right tabular-nums text-muted">{String(c.per100).replace(".", ",")}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="text-[0.9375rem] leading-relaxed">
                {analysis.selfCorrectionRate !== null && (
                  <p>
                    Hai corretto da solo <strong>{pct(analysis.selfCorrectionRate)}</strong> dei problemi segnalati al primo controllo, senza guardare la soluzione.
                  </p>
                )}
                {analysis.scores.length > 0 && (
                  <p className="mt-2 text-muted">
                    Punteggi delle ultime consegne: {analysis.scores.slice(-6).map((s) => pct(s.score)).join(", ")}.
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

function TaskList({ items, langCode }: { items: Item[]; langCode: string }) {
  void langCode;
  return (
    <ul className="divide-y divide-rule/70">
      {items.map((t) => (
        <li key={t.id}>
          <Link href={`/writing/${encodeURIComponent(t.id)}`} className="group grid gap-x-5 gap-y-1 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto]">
            <div className="pt-1">
              <CefrTag level={t.cefr} muted={t.fit === "easy"} />
            </div>
            <div className="min-w-0">
              <p className="text-[1.25rem] leading-snug group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{t.title}</p>
              <p className="mt-1 text-sm text-muted">
                {WRITING_GENRE_LABEL[t.genre]}, {REGISTER_LABEL[t.register]}, {t.words.min}–{t.words.max} parole, circa {t.minutes} minuti
              </p>
            </div>
            <div className="flex flex-row flex-wrap items-start gap-3 pt-1 sm:flex-col sm:items-end">
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${FIT[t.fit].cls}`}>{FIT[t.fit].label}</span>
              {t.bestScore !== null && (
                <span className="text-sm text-muted tabular-nums">
                  {t.submissions === 1 ? "Consegnato" : `Consegnato ${t.submissions} volte`}, migliore {pct(t.bestScore)}
                </span>
              )}
              {t.draft && <span className="text-sm text-muted">Bozza in corso</span>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
