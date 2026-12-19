import type { Metadata } from "next";
import { getDb } from "@/server/db";
import { ACHIEVEMENTS, getWeakTopics, topicLabel } from "@/server/services/learner-model";
import { requireActiveCourse } from "@/server/services/shell";
import { Empty, LinkButton, PageHeader } from "@/components/ui";
import { PracticeStarter } from "./practice-starter";

export const metadata: Metadata = { title: "Recupero dei punti deboli" };

export default async function PracticePage() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const weak = await getWeakTopics(getDb(), user.id, lang.code, 4);
  return (
    <>
      <PageHeader
        title="Recupero dei punti deboli"
        lead="Una sessione costruita sugli argomenti in cui le tue risposte al primo tentativo sono più deboli, con priorità agli esercizi che hai sbagliato. Se la superi con almeno l'80%, quegli argomenti risalgono nel tuo profilo."
      />
      {weak.length === 0 ? (
        <Empty title="Nessun punto debole rilevato" action={<LinkButton href="/path">Continua il percorso</LinkButton>}>
          Servono prima alcune risposte nelle lezioni: il sistema individua le difficoltà dalle tue prestazioni reali, non da un questionario.
        </Empty>
      ) : (
        <PracticeStarter
          languageCode={lang.code}
          keyboard={lang.config.orthography.keyboard}
          achievements={ACHIEVEMENTS}
          topics={weak.map((w) => ({ label: topicLabel(w.topic), mastery: w.mastery }))}
        />
      )}
    </>
  );
}
