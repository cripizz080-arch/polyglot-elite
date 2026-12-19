import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/server/db";
import { listReadings, type ReadingFit } from "@/server/services/reading";
import { requireActiveCourse } from "@/server/services/shell";
import { CefrTag, Empty, PageHeader, Section } from "@/components/ui";
import { GENRE_LABEL } from "./labels";

export const metadata: Metadata = { title: "Reading Studio" };

const FIT: Record<ReadingFit, { label: string; cls: string }> = {
  recommended: { label: "Consigliato", cls: "bg-accent text-accent-ink" },
  easy: { label: "Facile per te", cls: "bg-surface-2 text-muted" },
  challenging: { label: "Impegnativo", cls: "bg-warn-soft text-ink" },
};

const pct = (v: number) => `${Math.round(v * 100)}%`;

export default async function ReadingIndex() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const { level, readings } = await listReadings(getDb(), user, lang.code);
  const recommended = readings.filter((r) => r.fit === "recommended");
  const others = readings.filter((r) => r.fit !== "recommended");

  return (
    <>
      <PageHeader
        title="Reading Studio"
        lead={`Testi graduati di ${lang.name.it.toLowerCase()}, dall'A1 ai testi letterari autentici. Tocca una parola per significato, pronuncia e forme; mostra la traduzione di un paragrafo solo dopo averlo letto; le note spiegano le strutture nel contesto. Le domande finali verificano la comprensione e contano solo al primo tentativo.`}
      />

      <p className="mb-8 max-w-2xl text-[0.9375rem] leading-relaxed">
        {level ? (
          <>
            Il tuo livello stimato è <strong>{level}</strong>. Ti consigliamo i testi del tuo livello e di quello appena sopra: si capisce quasi tutto, e quello che manca si ricava dal contesto.
          </>
        ) : (
          <>Non hai ancora un livello stimato: fai il test d&apos;ingresso dalla pagina della lingua, oppure comincia dai testi A1.</>
        )}
      </p>

      {readings.length === 0 && <Empty title="Nessun testo disponibile">I testi di questa lingua non sono ancora stati pubblicati.</Empty>}

      {recommended.length > 0 && (
        <Section title="Per il tuo livello">
          <ReadingList items={recommended} langCode={lang.code} />
        </Section>
      )}
      {others.length > 0 && (
        <Section title={recommended.length > 0 ? "Altri testi" : "Tutti i testi"}>
          <ReadingList items={others} langCode={lang.code} />
        </Section>
      )}
    </>
  );
}

function ReadingList({ items, langCode }: { items: Awaited<ReturnType<typeof listReadings>>["readings"]; langCode: string }) {
  return (
    <ul className="divide-y divide-rule/70">
      {items.map((r) => (
        <li key={r.id}>
          <Link href={`/reading/${encodeURIComponent(r.id)}`} className="group grid gap-x-5 gap-y-1 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto]">
            <div className="pt-1">
              <CefrTag level={r.cefr} muted={r.fit === "easy"} />
            </div>
            <div className="min-w-0">
              <p lang={langCode} className="lang text-[1.35rem] leading-snug group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
                {r.title}
              </p>
              <p className="mt-1 text-[0.9375rem] text-muted">{r.subtitle.it}</p>
              <p className="mt-2 text-sm text-muted">
                {GENRE_LABEL[r.genre] ?? r.genre}, {r.wordCount} parole
                {r.profile ? `, circa ${r.profile.minutes} min, lessico di difficoltà ${r.profile.lexicalDifficulty}` : ""}
                {r.source.kind === "public_domain" || r.source.kind === "licensed" ? `. Testo autentico: ${r.source.author}${r.source.year ? `, ${r.source.year}` : ""}` : ""}
                {r.glossedSaved > 0 ? `. ${r.glossedSaved} di ${r.glossed} parole del glossario nel ripasso` : ""}
              </p>
            </div>
            <div className="flex flex-row items-start gap-3 pt-1 sm:flex-col sm:items-end">
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${FIT[r.fit].cls}`}>{FIT[r.fit].label}</span>
              {r.done && r.firstScore !== null && (
                <span className="text-sm text-muted tabular-nums">
                  Comprensione {pct(r.firstScore)}
                  {r.bestScore !== null && r.bestScore > r.firstScore ? `, poi ${pct(r.bestScore)}` : ""}
                </span>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
