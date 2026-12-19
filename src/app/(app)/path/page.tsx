import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/server/db";
import { getCourseMap, type CourseMapLesson } from "@/server/services/learning";
import { requireActiveCourse } from "@/server/services/shell";
import { CefrTag, LinkButton, Meter, PageHeader, SKILL_LABEL } from "@/components/ui";

export const metadata: Metadata = { title: "Percorso" };

const STATUS: Record<CourseMapLesson["status"], { label: string; dot: string }> = {
  completed: { label: "Superata", dot: "bg-accent border-accent" },
  in_progress: { label: "In corso", dot: "bg-paper border-accent" },
  available: { label: "Disponibile", dot: "bg-paper border-ink/50" },
  locked: { label: "Bloccata", dot: "bg-surface-2 border-rule" },
};

export default async function PathPage() {
  const { user, active } = await requireActiveCourse();
  const map = await getCourseMap(getDb(), user.id, active.language.code);
  const lang = active.language;

  return (
    <>
      <PageHeader
        title={`Percorso di ${lang.name.it.toLowerCase()}`}
        lead={
          <>
            {map.completed} lezioni superate su {map.total} pubblicate.{" "}
            {map.estimatedLevel ? `Livello stimato: ${map.estimatedLevel} (stima dell'app, non una certificazione).` : "Fai il test d'ingresso per partire dal livello giusto."}
          </>
        }
        actions={
          <>
            {map.next && <LinkButton href={`/lesson/${map.next.id}`}>{map.next.status === "in_progress" ? "Riprendi" : "Prossima lezione"}</LinkButton>}
            <LinkButton href="/practice" variant="secondary">
              Recupera i punti deboli
            </LinkButton>
          </>
        }
      />

      <ol className="flex flex-col gap-12">
        {map.levels.map((lv) => (
          <li key={lv.id}>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <CefrTag level={lv.cefr} muted={!lv.published} />
              <h2 className="font-serif text-2xl font-semibold">{lv.title}</h2>
              {lv.published && <span className="text-sm text-muted tabular-nums">{Math.round(lv.completion * 100)}%</span>}
            </div>
            <p className="mb-4 max-w-2xl text-[0.9375rem] text-muted">{lv.description}</p>

            {!lv.published ? (
              <details className="max-w-2xl rounded-md border border-dashed border-rule px-4 py-3 text-sm">
                <summary className="cursor-pointer text-muted">Livello in preparazione: i contenuti verranno pubblicati solo dopo la revisione linguistica. Obiettivi del livello</summary>
                <ul className="mt-3 flex flex-col gap-1.5">
                  {lv.canDo.map((c) => (
                    <li key={c.skill}>
                      <span className="font-medium">{SKILL_LABEL[c.skill]}:</span> {c.text}
                    </li>
                  ))}
                </ul>
              </details>
            ) : (
              <>
                <Meter value={lv.completion} label={`Completamento ${lv.cefr}`} className="mb-6 max-w-md" />
                {lv.modules.map((m) => (
                  <div key={m.id} className="mb-8">
                    <h3 className="mb-1 font-semibold">{m.title}</h3>
                    <p className="mb-4 max-w-2xl text-sm text-muted">{m.description}</p>
                    <div className="grid gap-6 md:grid-cols-2">
                      {m.units.map((u) => (
                        <section key={u.id} className="rounded-lg border border-rule bg-surface p-5">
                          <h4 className="font-semibold">{u.title}</h4>
                          <p className="mt-0.5 mb-4 text-sm text-muted">{u.goal}</p>
                          <ol className="relative flex flex-col">
                            {u.lessons.map((l) => {
                              const st = STATUS[l.status];
                              return (
                                <li key={l.id}>
                                  <Link
                                    href={`/lesson/${l.id}`}
                                    className={`group flex items-center gap-3 rounded-md px-2 py-2 hover:bg-surface-2 ${l.status === "locked" ? "text-muted" : ""}`}
                                  >
                                    <span aria-hidden className={`size-3 shrink-0 rounded-full border-2 ${st.dot}`} />
                                    <span className="min-w-0 flex-1">
                                      <span className={`block truncate ${l.kind === "unit_test" ? "font-semibold" : ""}`}>{l.title}</span>
                                      <span className="text-xs text-muted">
                                        {st.label}
                                        {l.bestScore !== null && l.status !== "locked" ? `, miglior risultato ${Math.round(l.bestScore * 100)}%` : ""}
                                        {l.kind === "unit_test" ? ", verifica" : `, ${l.estimatedMinutes} min`}
                                      </span>
                                    </span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ol>
                        </section>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
