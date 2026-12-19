import type { Metadata } from "next";
import { getDb } from "@/server/db";
import { listLanguages } from "@/server/services/learning";
import { COURSES } from "@/content/registry";
import { loadShell } from "@/server/services/shell";
import { PageHeader } from "@/components/ui";
import { LanguageCard } from "./language-card";

export const metadata: Metadata = { title: "Le mie lingue" };

export default async function LanguagesPage() {
  const { user, courses } = await loadShell();
  const order = COURSES.map((c) => c.code);
  const languages = (await listLanguages(getDb())).filter((l) => l.status !== "planned").sort((a, b) => order.indexOf(a.code) - order.indexOf(b.code));
  return (
    <>
      <PageHeader
        title="Le mie lingue"
        lead="Ogni lingua ha un percorso, un profilo di competenze, un archivio lessicale e un ripasso indipendenti. Puoi studiarne più di una: i progressi non si mescolano."
      />
      <div className="grid gap-5 md:grid-cols-2">
        {languages.map((l) => {
          const e = courses.find((c) => c.language.code === l.code)?.enrollment ?? null;
          return (
            <LanguageCard
              key={l.code}
              code={l.code}
              nativeName={l.nativeName}
              name={l.name.it}
              description={l.config.grammar.notes.it}
              scriptName={l.config.script.name.it}
              limitations={l.config.limitations?.it ?? null}
              active={user.activeLanguage === l.code}
              enrollment={e ? { level: e.estimatedLevel, placement: e.placementStatus, xp: e.xp } : null}
            />
          );
        })}
      </div>
    </>
  );
}
