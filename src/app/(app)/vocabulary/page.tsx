import type { Metadata } from "next";
import { getDb } from "@/server/db";
import { listCards, srsStats } from "@/server/services/srs";
import { requireActiveCourse } from "@/server/services/shell";
import { PageHeader, Section } from "@/components/ui";
import { ReviewSession } from "./review-session";
import { Dictionary } from "./dictionary";

export const metadata: Metadata = { title: "Vocabulary Lab" };

const STATE_LABEL = { new: "nuova", learning: "in apprendimento", review: "in ripasso", relearning: "da riapprendere" } as const;

export default async function VocabularyPage() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const db = getDb();
  const [stats, cards] = await Promise.all([srsStats(db, user.id, lang.code), listCards(db, user, lang.code)]);
  const due = cards.filter((c) => c.isDue).length;
  const fmt = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short" });

  return (
    <>
      <PageHeader
        title="Vocabulary Lab"
        lead="Le parole delle lezioni superate entrano nel ripasso dilazionato (algoritmo FSRS): tornano quando stai per dimenticarle. Le prime volte le riconosci, poi le devi produrre scrivendole: una parola è stabile solo quando la sai richiamare dopo settimane."
      />

      <Section title="Ripasso di oggi" aside={`${stats.total} parole nell'archivio, ${stats.mature} stabili (stabilità ≥ 21 giorni)`}>
        <ReviewSession languageCode={lang.code} locale={lang.config.speech.locale} keyboard={lang.config.orthography.keyboard} dueCount={due} pace={user.pace} />
      </Section>

      <Section title="Dizionario del corso">
        <Dictionary languageCode={lang.code} locale={lang.config.speech.locale} />
      </Section>

      {cards.length > 0 && (
        <Section title="Il tuo archivio lessicale">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[0.9375rem]">
              <thead>
                <tr className="border-b border-rule text-sm text-muted">
                  <th className="py-2 pr-4 font-medium">Parola</th>
                  <th className="py-2 pr-4 font-medium">Significato</th>
                  <th className="py-2 pr-4 font-medium">Stato</th>
                  <th className="py-2 pr-4 font-medium">Stabilità</th>
                  <th className="py-2 font-medium">Prossimo ripasso</th>
                </tr>
              </thead>
              <tbody>
                {cards.map((c) => (
                  <tr key={c.id} className="border-b border-rule/70">
                    <td lang={lang.code} className="lang py-2 pr-4 text-[1.05rem]">
                      {c.term}
                    </td>
                    <td className="py-2 pr-4">{c.translation}</td>
                    <td className="py-2 pr-4 text-muted">
                      {STATE_LABEL[c.state]}
                      {c.lapses > 0 ? `, dimenticata ${c.lapses} ${c.lapses === 1 ? "volta" : "volte"}` : ""}
                    </td>
                    <td className="py-2 pr-4 text-muted tabular-nums">{c.reps === 0 ? "n.d." : `${c.stability.toFixed(c.stability < 10 ? 1 : 0)} g`}</td>
                    <td className="py-2 text-muted tabular-nums">{c.isDue ? "oggi" : fmt.format(c.due)}</td>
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
