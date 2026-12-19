import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/server/db";
import { getAnalytics } from "@/server/services/analytics";
import { getDashboard, lessonHistory } from "@/server/services/dashboard";
import { getKnowledgeMap } from "@/server/services/knowledge";
import { levelProfile } from "@/server/services/level";
import { LevelProfileView } from "@/components/level-profile";
import { recommendNext } from "@/server/services/recommend";
import { requireActiveCourse } from "@/server/services/shell";
import { SKILLS } from "@/content/types";
import { ActivityBars, ScoreBars } from "@/components/charts";
import { CefrTag, ERROR_LABEL, LinkButton, PageHeader, Section, SKILL_LABEL } from "@/components/ui";

export const metadata: Metadata = { title: "Analytics" };

const KIND_LABEL = { placement: "Test d'ingresso", unit_test: "Verifica di unità", module_test: "Verifica di modulo", level_exam: "Esame di livello" } as const;
const secs = (ms: number | null) => (ms === null ? "n.d." : `${(ms / 1000).toFixed(1)} s`);

export default async function AnalyticsPage() {
  const { user, active } = await requireActiveCourse();
  const lang = active.language;
  const db = getDb();
  const [a, d, km, history, profile] = await Promise.all([
    getAnalytics(db, user.id, lang.code),
    getDashboard(db, user, lang.code),
    getKnowledgeMap(db, user.id, lang.code),
    lessonHistory(db, user.id, lang.code, 15),
    levelProfile(db, user.id, lang.code),
  ]);
  const recs = recommendNext({ languageCode: lang.code, placementStatus: active.enrollment.placementStatus, due: d.due, weak: d.weak, errors: d.errors, skills: d.skills, next: d.map.next, reading: d.nextReading, todayXp: d.todayXp, dailyGoal: d.dailyGoal });
  const studied = km.nodes.length - km.counts.not_started;
  const stable = km.counts.acquired + km.counts.advanced;
  const totalErrors = a.byError.reduce((x, e) => x + e.n, 0);
  const fmt = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric" });

  return (
    <>
      <PageHeader
        title="Analytics"
        lead={`Che cosa sai davvero fare in ${lang.name.it.toLowerCase()}: precisione al primo tentativo, velocità, tenuta della memoria, errori. Tutti i dati vengono dalle tue risposte; nessuna cifra è stimata a parte il livello QCER, che è indicato come tale.`}
      />

      <dl className="mb-12 grid grid-cols-2 gap-x-8 gap-y-6 border-y border-rule py-6 md:grid-cols-4">
        <div>
          <dt className="text-sm text-muted">Livello del corso</dt>
          <dd className="mt-1">{d.map.estimatedLevel ? <CefrTag level={d.map.estimatedLevel} /> : <span className="text-muted">n.d.</span>}</dd>
          <dd className="mt-1 text-xs text-muted">stima dell&apos;app, non certificazione</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Ampiezza lessicale</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{d.srs.total}</dd>
          <dd className="text-xs text-muted">parole in ripasso, {d.srs.mature} stabili</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Ritenzione</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{a.retention ? `${Math.round(a.retention.rate * 100)}%` : "n.d."}</dd>
          <dd className="text-xs text-muted">{a.retention ? `parole ricordate su ${a.retention.reviews} ripassi dopo almeno un giorno` : "serve almeno un ripasso a distanza di un giorno"}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Stabilità delle conoscenze</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">
            {stable}
            <span className="text-base font-normal text-muted">/{studied}</span>
          </dd>
          <dd className="text-xs text-muted">argomenti acquisiti su quelli affrontati</dd>
        </div>
      </dl>

      <Section title="Livello per competenza" aside={profile.overall ? `stima complessiva ${profile.overall}` : undefined}>
        <LevelProfileView profile={profile} />
      </Section>

      <Section title="Suggerimenti motivati">
        {recs.length === 0 ? (
          <p className="text-sm text-muted">Nessun suggerimento: sei in pari con percorso e ripassi.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {recs.map((r) => (
              <li key={r.kind} className="max-w-3xl">
                <Link href={r.href} className="font-semibold underline-offset-4 hover:underline">
                  {r.title}
                </Link>
                <p className="text-sm leading-relaxed text-muted">{r.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className="grid gap-x-12 md:grid-cols-2">
        <Section title="Precisione per competenza">
          <ScoreBars
            rows={SKILLS.map((k) => {
              const row = a.bySkill.find((x) => x.skill === k);
              return { label: SKILL_LABEL[k]!, value: row ? row.accuracy : null, note: row ? `${row.answers} risposte, tempo mediano ${secs(row.median_ms)}` : "nessuna risposta" };
            })}
          />
          <table className="mt-5 w-full text-left text-sm tabular-nums">
            <thead>
              <tr className="border-b border-rule text-muted">
                <th className="py-1 font-medium">Competenza</th>
                <th className="py-1 font-medium">Risposte</th>
                <th className="py-1 font-medium">Tempo mediano</th>
              </tr>
            </thead>
            <tbody>
              {a.bySkill.map((r) => (
                <tr key={r.skill} className="border-b border-rule/60">
                  <td className="py-1">{SKILL_LABEL[r.skill]}</td>
                  <td>{r.answers}</td>
                  <td>{secs(r.median_ms)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title="Errori per tipo" aside={totalErrors ? `${totalErrors} in totale` : undefined}>
          {a.byError.length === 0 ? (
            <p className="text-sm text-muted">Nessun errore registrato.</p>
          ) : (
            <ScoreBars rows={a.byError.map((e) => ({ label: ERROR_LABEL[e.errorType] ?? e.errorType, value: e.n / totalErrors, note: `${e.n} errori` }))} />
          )}
          <p className="mt-3 text-xs text-muted">Quota sul totale degli errori, da esercizi e conversazioni con il tutor.</p>
        </Section>
      </div>

      <Section title="Andamento settimanale">
        {a.weekly.length === 0 ? (
          <p className="text-sm text-muted">Ancora nessuna risposta nelle ultime 12 settimane.</p>
        ) : (
          <table className="w-full max-w-2xl text-left text-sm tabular-nums">
            <thead>
              <tr className="border-b border-rule text-muted">
                <th className="py-1.5 font-medium">Settimana dal</th>
                <th className="py-1.5 font-medium">Risposte</th>
                <th className="py-1.5 font-medium">Precisione</th>
                <th className="py-1.5 font-medium">Tempo mediano</th>
              </tr>
            </thead>
            <tbody>
              {a.weekly.map((w) => (
                <tr key={w.week} className="border-b border-rule/60">
                  <td className="py-1.5">{fmt.format(new Date(`${w.week}T12:00:00Z`))}</td>
                  <td>{w.answers}</td>
                  <td>
                    <span className="inline-flex items-center gap-2">
                      <span className="inline-block h-1.5 w-20 overflow-hidden rounded-full bg-surface-2">
                        <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round(w.accuracy * 100)}%` }} />
                      </span>
                      {Math.round(w.accuracy * 100)}%
                    </span>
                  </td>
                  <td>{secs(w.median_ms)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="mt-8">
          <ActivityBars data={d.activity} goal={d.dailyGoal} />
        </div>
      </Section>

      <div className="grid gap-x-12 md:grid-cols-2">
        <Section title="Verifiche e livello stimato">
          {a.assessments.length === 0 ? (
            <p className="text-sm text-muted">Nessuna verifica ancora.</p>
          ) : (
            <ul className="divide-y divide-rule text-sm">
              {a.assessments.map((x) => (
                <li key={`${x.refId}-${x.createdAt.toISOString()}`} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {KIND_LABEL[x.kind]}
                    <span className="block text-xs text-muted">{fmt.format(x.createdAt)}</span>
                  </span>
                  <span className="flex items-center gap-2 tabular-nums">
                    {Math.round(x.score * 100)}%{x.level && <CefrTag level={x.level} />}
                    {x.kind !== "placement" && <span className={x.passed ? "text-accent" : "text-danger"}>{x.passed ? "superata" : "non superata"}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Cronologia delle sessioni">
          {history.length === 0 ? (
            <p className="text-sm text-muted">Nessuna sessione conclusa.</p>
          ) : (
            <ul className="divide-y divide-rule text-sm">
              {history.map(({ attempt, lesson }) => (
                <li key={attempt.id} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {lesson ? (
                      <Link href={`/lesson/${lesson.id}`} className="underline-offset-4 hover:underline">
                        {lesson.title.it}
                      </Link>
                    ) : (
                      "Recupero dei punti deboli"
                    )}
                    <span className="block text-xs text-muted">{attempt.completedAt ? fmt.format(attempt.completedAt) : ""}</span>
                  </span>
                  <span className={`tabular-nums ${attempt.passed ? "" : "text-danger"}`}>{Math.round((attempt.score ?? 0) * 100)}%</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="mt-4">
        <LinkButton href="/knowledge" variant="secondary">
          Apri la Knowledge Map
        </LinkButton>
      </div>
    </>
  );
}
