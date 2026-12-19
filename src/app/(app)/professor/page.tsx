import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/server/db";
import { getTutorProvider } from "@/server/ai";
import { cefrIndex } from "@/content/cefr";
import { listConversations, ROLEPLAY_SCENARIOS, TUTOR_MODES, tutorDailyLimit, tutorMessagesToday, type TutorModeGroup } from "@/server/services/tutor";
import { requireActiveCourse } from "@/server/services/shell";
import { Notice, PageHeader, Section } from "@/components/ui";
import { ModePicker } from "./mode-picker";

export const metadata: Metadata = { title: "AI Professor" };

const GROUPS: { id: TutorModeGroup; title: string }[] = [
  { id: "method", title: "Metodo di insegnamento" },
  { id: "conversation", title: "Conversazione" },
  { id: "specialised", title: "Ambiti specialistici" },
];

export default async function ProfessorPage() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const db = getDb();
  const level = active.enrollment.estimatedLevel ?? "A0";
  const configured = getTutorProvider() !== null;
  const [conversations, used] = await Promise.all([listConversations(db, user.id, lang.code), tutorMessagesToday(db, user.id)]);
  const limit = tutorDailyLimit();
  const modes = Object.entries(TUTOR_MODES).map(([id, m]) => ({ id, title: m.title, description: m.description, group: m.group, minLevel: m.minLevel, available: cefrIndex(level) >= cefrIndex(m.minLevel) }));
  const fmt = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <>
      <PageHeader
        title="AI Professor"
        lead={`Un tutor che conosce il tuo livello stimato (${level}), gli argomenti che hai acquisito, quelli deboli e i tuoi errori ricorrenti di ${lang.name.it.toLowerCase()}. Corregge ogni messaggio distinguendo il tipo di errore e spiegando la regola.`}
      />

      {!configured ? (
        <div className="mb-8">
          <Notice tone="warn" title="Tutor AI non configurato su questo server">
            Per attivarlo, chi gestisce l&apos;installazione deve impostare una chiave del fornitore AI nelle variabili d&apos;ambiente del server (ANTHROPIC_API_KEY, oppure AI_PROVIDER=openai con OPENAI_API_KEY o un server compatibile). Le istruzioni sono in docs/AI_SYSTEM.md. Puoi comunque preparare una conversazione: i messaggi verranno rifiutati finché il tutor non è attivo.
          </Notice>
        </div>
      ) : (
        <p className="mb-8 text-sm text-muted">
          Messaggi inviati nelle ultime 24 ore: {used} su {limit}. Le risposte sono generate da un modello linguistico: possono contenere imprecisioni, e il tutor è istruito a non segnalare errori di cui non è sicuro.
        </p>
      )}

      <ModePicker languageCode={lang.code} level={level} groups={GROUPS} modes={modes} scenarios={ROLEPLAY_SCENARIOS} />

      {conversations.length > 0 && (
        <Section title="Conversazioni recenti" className="mt-12">
          <ul className="divide-y divide-rule">
            {conversations.map((c) => (
              <li key={c.id}>
                <Link href={`/professor/${c.id}`} className="flex items-baseline justify-between gap-4 py-3 hover:text-accent">
                  <span>
                    {c.title}
                    <span className="ml-2 text-sm text-muted">{TUTOR_MODES[c.mode].title}, livello {c.level}</span>
                  </span>
                  <span className="shrink-0 text-sm text-muted tabular-nums">{fmt.format(c.updatedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
