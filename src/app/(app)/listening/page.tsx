import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/server/db";
import { listeningAnalysis, listListenings } from "@/server/services/listening";
import type { ReadingFit } from "@/server/services/reading";
import { requireActiveCourse } from "@/server/services/shell";
import { CefrTag, Empty, Meter, PageHeader, Section } from "@/components/ui";
import { formatClock, KIND_LABEL, LISTENING_GENRE_LABEL, PACE_LABEL } from "@/lib/listening-labels";

export const metadata: Metadata = { title: "Listening Lab" };

const FIT: Record<ReadingFit, { label: string; cls: string }> = {
  recommended: { label: "Consigliato", cls: "bg-accent text-accent-ink" },
  easy: { label: "Facile per te", cls: "bg-surface-2 text-muted" },
  challenging: { label: "Impegnativo", cls: "bg-warn-soft text-ink" },
};

const pct = (v: number) => `${Math.round(v * 100)}%`;
const ERROR_IT: Record<string, string> = { comprehension: "parole fraintese o mancanti", spelling: "ortografia", accent: "accenti grafici" };

type Item = Awaited<ReturnType<typeof listListenings>>["listenings"][number];

export default async function ListeningIndex() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const db = getDb();
  const [{ level, listenings, suggestion }, analysis] = await Promise.all([listListenings(db, user, lang.code), listeningAnalysis(db, user, lang.code)]);
  const recommended = listenings.filter((r) => r.fit === "recommended");
  const others = listenings.filter((r) => r.fit !== "recommended");
  const dictationErrors = Object.entries(analysis.dictationErrors).sort((a, b) => b[1] - a[1]);

  return (
    <>
      <PageHeader
        title="Listening Lab"
        lead={`Ascolti graduati di ${lang.name.it.toLowerCase()} con voci e accenti diversi: dialoghi, interviste, messaggi, lezioni. Ascolta senza testo, regola la velocità, riascolta le singole battute. La trascrizione c'è, ma solo quando la chiedi: da quel momento le risposte a quell'ascolto non contano più per il profilo, perché leggere non è ascoltare.`}
      />

      {listenings.length === 0 && <Empty title="Nessun ascolto disponibile">Gli ascolti di questa lingua non sono ancora stati pubblicati.</Empty>}

      {suggestion && (
        <section aria-labelledby="next-title" className="mb-10 max-w-2xl rounded-lg border border-rule bg-surface px-5 py-5">
          <h2 id="next-title" className="text-sm text-muted">
            Da ascoltare adesso
          </h2>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <CefrTag level={suggestion.cefr} />
            <Link href={`/listening/${encodeURIComponent(suggestion.id)}${suggestion.rate !== 1 ? `?rate=${suggestion.rate}` : ""}`} lang={lang.code} className="lang text-[1.35rem] leading-snug font-semibold underline-offset-4 hover:underline">
              {suggestion.title}
            </Link>
          </p>
          <p className="mt-2 text-[0.9375rem] leading-relaxed">{suggestion.reason}</p>
          {suggestion.rate !== 1 && <p className="mt-1 text-sm text-muted">Il lettore partirà a velocità {String(suggestion.rate).replace(".", ",")}×.</p>}
        </section>
      )}

      {recommended.length > 0 && (
        <Section title="Per il tuo livello" aside={level ? `Livello stimato ${level}` : undefined}>
          <ListeningList items={recommended} langCode={lang.code} />
        </Section>
      )}
      {others.length > 0 && (
        <Section title={recommended.length > 0 ? "Altri ascolti" : "Tutti gli ascolti"}>
          <ListeningList items={others} langCode={lang.code} />
        </Section>
      )}

      {listenings.length > 0 && (
        <Section title="Come ascolti" aside={analysis.answered > 0 ? `${analysis.answered} risposte al primo tentativo` : undefined}>
          {analysis.answered === 0 ? (
            <p className="max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
              Qui vedrai i risultati per tipo di attività (comprensione generale, dettagli, conversazione, informazioni implicite, riconoscimento delle parole, dettato) e il tipo su cui concentrarti. Si basa solo sulle prime risposte date senza trascrizione.
            </p>
          ) : (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {analysis.byKind.map((k) => (
                  <div key={k.kind}>
                    <dt className="flex items-baseline justify-between gap-3 text-sm">
                      <span>{k.label}</span>
                      <span className="text-muted tabular-nums">{k.score === null ? "nessuna risposta" : `${pct(k.score)} su ${k.answered}`}</span>
                    </dt>
                    <dd className="mt-1.5">{k.score !== null ? <Meter value={k.score} label={`${k.label}: ${pct(k.score)}`} /> : <div className="h-1.5 rounded-full bg-surface-2" />}</dd>
                  </div>
                ))}
              </dl>
              <div className="text-[0.9375rem] leading-relaxed">
                {analysis.weakest ? (
                  <>
                    <p className="font-semibold">Su cui lavorare: {analysis.weakest.label.toLowerCase()} ({pct(analysis.weakest.score)})</p>
                    <p className="mt-1">{analysis.weakest.advice}</p>
                  </>
                ) : (
                  <p className="text-muted">Nessun tipo di attività sotto il 75% con almeno tre risposte: per ora non emerge un punto debole.</p>
                )}
                {dictationErrors.length > 0 && <p className="mt-3 text-sm text-muted">Nei dettati sbagliati: {dictationErrors.map(([t, n]) => `${ERROR_IT[t] ?? t} ${n}`).join(", ")}.</p>}
              </div>
            </div>
          )}
        </Section>
      )}
    </>
  );
}

function ListeningList({ items, langCode }: { items: Item[]; langCode: string }) {
  return (
    <ul className="divide-y divide-rule/70">
      {items.map((r) => (
        <li key={r.id}>
          <Link href={`/listening/${encodeURIComponent(r.id)}`} className="group grid gap-x-5 gap-y-1 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto]">
            <div className="pt-1">
              <CefrTag level={r.cefr} muted={r.fit === "easy"} />
            </div>
            <div className="min-w-0">
              <p lang={langCode} className="lang text-[1.35rem] leading-snug group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
                {r.title}
              </p>
              <p className="mt-1 text-[0.9375rem] text-muted">{r.subtitle}</p>
              <p className="mt-2 text-sm text-muted">
                {LISTENING_GENRE_LABEL[r.genre as keyof typeof LISTENING_GENRE_LABEL] ?? r.genre}, {formatClock(r.durationMs)}, {PACE_LABEL[r.pace as keyof typeof PACE_LABEL] ?? r.pace}. {r.speakers === 1 ? "Una voce" : `${r.speakers} voci`}: {r.accents.join(", ")}.
              </p>
              <p className="mt-1 text-sm text-muted">{r.kinds.map((k) => KIND_LABEL[k]).join(", ")}</p>
            </div>
            <div className="flex flex-row flex-wrap items-start gap-3 pt-1 sm:flex-col sm:items-end">
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${FIT[r.fit].cls}`}>{FIT[r.fit].label}</span>
              {r.done && r.firstScore !== null && (
                <span className="text-sm text-muted tabular-nums">
                  Primo ascolto {pct(r.firstScore)}
                  {r.unaided === false ? " con trascrizione" : ""}
                  {r.bestScore !== null && r.bestScore > r.firstScore ? `, poi ${pct(r.bestScore)}` : ""}
                </span>
              )}
              {!r.done && r.plays > 0 && <span className="text-sm text-muted">In corso</span>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
