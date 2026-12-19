import type { Metadata } from "next";
import { getDb } from "@/server/db";
import { listCards, srsStats } from "@/server/services/srs";
import { requireActiveCourse } from "@/server/services/shell";
import { PageHeader, Section } from "@/components/ui";
import { ReviewSession } from "./review-session";
import { Dictionary } from "./dictionary";

export const metadata: Metadata = { title: "Vocabulary Lab" };

const STATE_LABEL = { new: "nuova", learning: "in apprendimento", review: "in ripasso", relearning: "da riapprendere" } as const;
const MASTERY_LABEL = { new: "da imparare", fragile: "fragile", consolidating: "in consolidamento", stable: "stabile", active: "attiva" } as const;

export default async function VocabularyPage() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const db = getDb();
  const [stats, cards] = await Promise.all([srsStats(db, user.id, lang.code), listCards(db, user, lang.code)]);
  const due = cards.filter((c) => c.isDue).length;
  const fmt = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short" });
  const fmtLong = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric" });
  const activeWords = cards.filter((c) => c.mastery === "active").length;

  return (
    <>
      <PageHeader
        title="Vocabulary Lab"
        lead="Le parole delle lezioni superate, e quelle che salvi da letture, ascolti e correzioni dei tuoi testi, entrano nel ripasso dilazionato (algoritmo FSRS): tornano quando stai per dimenticarle. Le prime volte le riconosci, poi le devi produrre scrivendole. Una parola è stabile quando la richiami dopo settimane, attiva quando la usi anche tu scrivendo o parlando."
      />

      <Section title="Ripasso di oggi" aside={`${stats.total} parole nell'archivio, ${stats.mature} stabili (stabilità ≥ 21 giorni)`}>
        <ReviewSession languageCode={lang.code} locale={lang.config.speech.locale} keyboard={lang.config.orthography.keyboard} dueCount={due} pace={user.pace} />
      </Section>

      <Section title="Dizionario del corso">
        <Dictionary languageCode={lang.code} locale={lang.config.speech.locale} />
      </Section>

      {cards.length > 0 && (
        <Section title="Il tuo archivio lessicale" aside={`${activeWords} ${activeWords === 1 ? "parola attiva" : "parole attive"}: stabili e già usate da te`}>
          <p className="mb-4 max-w-3xl text-sm leading-relaxed text-muted">
            Per ogni parola: quando è entrata nel ripasso, quante volte l&apos;hai incontrata in letture e ascolti completati, quante volte l&apos;hai usata scrivendo o parlando, e come sono andati i
            ripassi. Le parole si riconoscono dalle loro forme flesse registrate nel dizionario: una forma che il dizionario non conosce non viene contata.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[0.9375rem]">
              <thead>
                <tr className="border-b border-rule text-sm text-muted">
                  <th className="py-2 pr-4 font-medium">Parola</th>
                  <th className="py-2 pr-4 font-medium">Padronanza</th>
                  <th className="py-2 pr-4 font-medium">Ripassi</th>
                  <th className="py-2 pr-4 font-medium">Incontrata</th>
                  <th className="py-2 pr-4 font-medium">Usata</th>
                  <th className="py-2 font-medium">Prossimo ripasso</th>
                </tr>
              </thead>
              <tbody>
                {cards.map((c) => (
                  <tr key={c.id} className="border-b border-rule/70 align-top">
                    <td className="py-2.5 pr-4">
                      <span lang={lang.code} className="lang text-[1.05rem]">
                        {c.term}
                      </span>
                      <span className="block">{c.translation}</span>
                      {c.example && c.example !== c.term && (
                        <span lang={lang.code} className="lang mt-0.5 block max-w-md text-sm text-muted">
                          {c.example}
                        </span>
                      )}
                      <span className="mt-0.5 block text-xs text-muted">
                        {c.source}, aggiunta il {fmtLong.format(c.addedAt)}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">
                      {MASTERY_LABEL[c.mastery]}
                      <span className="block text-xs text-muted tabular-nums">
                        {c.reps === 0 ? STATE_LABEL[c.state] : `stabilità ${c.stability.toFixed(c.stability < 10 ? 1 : 0)} g`}
                        {c.lapses > 0 ? `, dimenticata ${c.lapses} ${c.lapses === 1 ? "volta" : "volte"}` : ""}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 tabular-nums">
                      {c.right + c.wrong === 0 ? (
                        <span className="text-muted">nessuno</span>
                      ) : (
                        <>
                          {c.right} giusti
                          <span className="block text-xs text-muted">{c.wrong} sbagliati</span>
                        </>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 tabular-nums">
                      {c.exposures === 0 ? <span className="text-muted">mai</span> : `${c.exposures} ${c.exposures === 1 ? "volta" : "volte"}`}
                      {c.lastSeenAt && <span className="block text-xs text-muted">ultima il {fmt.format(c.lastSeenAt)}</span>}
                    </td>
                    <td className="py-2.5 pr-4 tabular-nums">
                      {c.uses === 0 ? <span className="text-muted">mai</span> : `${c.uses} ${c.uses === 1 ? "volta" : "volte"}`}
                      {c.lastUsedAt && <span className="block text-xs text-muted">ultima il {fmt.format(c.lastUsedAt)}</span>}
                    </td>
                    <td className="py-2.5 text-muted tabular-nums">{c.isDue ? "oggi" : fmt.format(c.due)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </>
  );
}
