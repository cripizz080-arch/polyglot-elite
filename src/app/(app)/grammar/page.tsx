import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/server/db";
import { getCourseMap } from "@/server/services/learning";
import { requireActiveCourse } from "@/server/services/shell";
import { CefrTag, PageHeader, Section } from "@/components/ui";

export const metadata: Metadata = { title: "Grammar Academy" };

export default async function GrammarIndex() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const g = lang.config.grammar;
  const map = await getCourseMap(getDb(), user.id, lang.code);
  const published = map.levels.filter((l) => l.published);

  return (
    <>
      <PageHeader
        title="Grammar Academy"
        lead={`La teoria di tutte le lezioni di ${lang.name.it.toLowerCase()}, consultabile in qualsiasi ordine, anche prima di arrivarci nel percorso. Ogni argomento ha regole, esempi con audio, errori tipici per un italofono ed esercizi nella lezione corrispondente.`}
      />

      <Section title={`Come funziona il ${lang.name.it.toLowerCase()}`}>
        <div className="grid gap-x-12 gap-y-5 md:grid-cols-2">
          <p className="max-w-prose leading-relaxed">{g.notes.it}</p>
          <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 text-[0.9375rem]">
            <dt className="text-muted">Ordine delle parole</dt>
            <dd>{g.wordOrder}</dd>
            <dt className="text-muted">Pronuncia</dt>
            <dd>{lang.config.phonology.notes.it}</dd>
            <dt className="text-muted">Registri</dt>
            <dd>{lang.config.registers.map((r) => r.it).join("; ")}</dd>
          </dl>
        </div>
      </Section>

      {published.map((lv) => (
        <Section key={lv.id} title={`${lv.cefr}: ${lv.title}`}>
          <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
            {lv.modules.flatMap((m) =>
              m.units.map((u) => (
                <div key={u.id}>
                  <h3 className="mb-2 font-semibold">{u.title}</h3>
                  <ul className="flex flex-col">
                    {u.lessons
                      .filter((l) => l.kind === "lesson")
                      .map((l) => (
                        <li key={l.id}>
                          <Link href={`/grammar/${l.id}`} className="flex items-baseline justify-between gap-3 border-b border-rule py-2 hover:text-accent">
                            <span>{l.title}</span>
                            <span className="shrink-0 text-xs text-muted">{l.status === "completed" ? "superata" : l.status === "locked" ? "non ancora nel percorso" : "da studiare"}</span>
                          </Link>
                        </li>
                      ))}
                  </ul>
                </div>
              )),
            )}
          </div>
        </Section>
      ))}

      <p className="mt-4 flex items-center gap-2 text-sm text-muted">
        <CefrTag level="A2" muted />
        <span>I livelli dall&apos;A2 al C2 vengono aggiunti man mano che i contenuti superano la revisione linguistica.</span>
      </p>
    </>
  );
}
