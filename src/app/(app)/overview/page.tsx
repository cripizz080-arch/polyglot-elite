import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/server/db";
import { getDashboard } from "@/server/services/dashboard";
import { recommendNext } from "@/server/services/recommend";
import { requireActiveCourse } from "@/server/services/shell";
import { SKILLS } from "@/content/types";
import { ActivityBars, ScoreBars } from "@/components/charts";
import { CefrTag, Empty, ERROR_LABEL, LinkButton, Meter, Section, SKILL_LABEL } from "@/components/ui";

export const metadata: Metadata = { title: "Panoramica" };

export default async function OverviewPage() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const d = await getDashboard(getDb(), user, lang.code);
  const recs = recommendNext({
    languageCode: lang.code,
    placementStatus: active.enrollment.placementStatus,
    due: d.due,
    weak: d.weak,
    errors: d.errors,
    skills: d.skills,
    next: d.map.next,
    reading: d.nextReading,
    todayXp: d.todayXp,
    dailyGoal: d.dailyGoal,
  });

  return (
    <>
      <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-sm text-muted">Ciao {user.displayName}, oggi studi</p>
          <h1 lang={lang.code} className="lang mt-1 text-[3.25rem] leading-none font-semibold tracking-tight">
            {lang.nativeName}
          </h1>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {d.map.estimatedLevel && <CefrTag level={d.map.estimatedLevel} />}
          <span className="max-w-56 text-muted">
            {d.map.estimatedLevel ? "livello stimato dall'app, non una certificazione" : "livello non ancora stimato"}.{" "}
            <Link href="/analytics" className="underline underline-offset-4">
              Livello per competenza
            </Link>
          </span>
        </div>
      </header>

      <dl className="mb-12 grid grid-cols-2 gap-x-8 gap-y-6 border-y border-rule py-6 md:grid-cols-4">
        <div>
          <dt className="text-sm text-muted">Obiettivo di oggi</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">
            {d.todayXp}
            <span className="text-base font-normal text-muted">/{d.dailyGoal}</span>
          </dd>
          <Meter value={d.todayXp / d.dailyGoal} label="Obiettivo giornaliero" className="mt-2" />
        </div>
        <div>
          <dt className="text-sm text-muted">Giorni consecutivi</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{d.streak}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Parole da ripassare</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{d.due}</dd>
          <dd className="text-xs text-muted">{d.srs.total} nel tuo archivio, {d.srs.mature} stabili</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Lezioni superate</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">
            {d.map.completed}
            <span className="text-base font-normal text-muted">/{d.map.total}</span>
          </dd>
        </div>
      </dl>

      <Section title="Cosa studiare adesso">
        {recs.length === 0 ? (
          <Empty title="Sei in pari">Hai completato tutte le lezioni pubblicate e non hai ripassi in scadenza. Prova una conversazione con il tutor.</Empty>
        ) : (
          <ol className="flex flex-col divide-y divide-rule">
            {recs.map((r, i) => (
              <li key={r.kind} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="max-w-2xl">
                  <p className="font-semibold">{r.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">{r.reason}</p>
                </div>
                <LinkButton href={r.href} variant={i === 0 ? "primary" : "secondary"}>
                  {r.kind === "review" ? "Ripassa" : r.kind === "placement" ? "Fai il test" : r.kind === "tutor" ? "Apri il tutor" : r.kind === "lesson" ? "Apri la lezione" : "Esercitati"}
                </LinkButton>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <div className="grid gap-x-12 md:grid-cols-2">
        <Section title="Profilo delle competenze" aside={<Link href="/analytics" className="underline-offset-4 hover:underline">Dettagli</Link>}>
          <ScoreBars
            rows={SKILLS.map((k) => {
              const s = d.skills[k];
              return { label: SKILL_LABEL[k]!, value: s && s.evidence >= 3 ? s.score : null, note: s ? `${s.evidence} risposte` : "nessuna risposta" };
            })}
          />
          <p className="mt-3 text-xs text-muted">Media mobile delle risposte al primo tentativo; «n.d.» finché le risposte sono meno di 3.</p>
        </Section>

        <Section title="Errori ricorrenti">
          {d.errors.length === 0 ? (
            <p className="text-sm text-muted">Nessun errore ripetuto almeno due volte. Gli errori vengono registrati per tipo e argomento a ogni risposta sbagliata.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {d.errors.map((e) => (
                <li key={`${e.errorType}-${e.topic}`} className="text-sm">
                  <p className="font-medium">{e.label}</p>
                  <p className="text-muted">
                    {ERROR_LABEL[e.errorType] ?? e.errorType}, {e.occurrences} volte
                  </p>
                  {e.lastExample && (
                    <p className="lang mt-0.5 text-[0.95rem]" lang={lang.code}>
                      {e.lastExample.given && (
                        <>
                          <span className="sr-only">Ultima risposta data: </span>
                          <del className="text-danger">{e.lastExample.given}</del>{" "}
                        </>
                      )}
                      <span className="sr-only">Forma corretta: </span>
                      <ins className="text-accent no-underline">{e.lastExample.expected}</ins>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Attività degli ultimi 30 giorni">
        <ActivityBars data={d.activity} goal={d.dailyGoal} />
      </Section>
    </>
  );
}
