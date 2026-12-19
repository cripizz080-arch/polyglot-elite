import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { examReview, getExam } from "@/server/services/exam";
import { LearningError } from "@/server/services/learning";
import { CefrTag, LinkButton, Notice, Section } from "@/components/ui";
import { EXAM_SECTION_LABEL, EXAM_SECTIONS, OUTCOME } from "@/lib/exam-labels";
import { KIND_LABEL, type ListeningKind } from "@/lib/listening-labels";
import { SPEAKING_CRITERIA, SPEAKING_CRITERION_LABEL } from "@/lib/writing-labels";
import { ExamRunner } from "./runner";

export const metadata: Metadata = { title: "Esame (Examination Center)" };

type Params = { params: Promise<{ eid: string }> };
const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${Math.round(v * 100)}%`);

export default async function ExamPage({ params }: Params) {
  const user = await requireUser();
  const { eid } = await params;
  const db = getDb();
  const exam = await getExam(db, user, eid).catch((e: unknown) => {
    if (e instanceof LearningError && e.code === "not_found") return null;
    throw e;
  });
  if (!exam) notFound();
  if (exam.status === "active") return <ExamRunner initial={exam} />;
  if (exam.status === "abandoned")
    return (
      <div className="max-w-xl">
        <Link href="/exams" className="text-sm text-muted hover:text-ink">
          Examination Center
        </Link>
        <div className="mt-6">
          <Notice title="Esame abbandonato">Questa simulazione è stata abbandonata prima della fine e non ha un risultato.</Notice>
        </div>
        <LinkButton href="/exams" className="mt-6">
          Torna all&apos;Examination Center
        </LinkButton>
      </div>
    );

  const review = await examReview(db, user, eid);
  const r = exam.result!;
  const out = OUTCOME[String(r.passed) as keyof typeof OUTCOME];
  const threshold = Math.round(r.threshold * 100);
  const provisional = EXAM_SECTIONS.some((x) => r.sections[x].provisional);

  return (
    <div data-lab="exams" className="max-w-4xl">
      <Link href="/exams" className="text-sm text-muted hover:text-ink">
        Examination Center
      </Link>
      <header className="mt-3 mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <CefrTag level={exam.level} />
          <h1 className="font-serif text-[2rem] leading-tight font-semibold tracking-tight">Risultato della simulazione {exam.level}</h1>
        </div>
        <p className="mt-2 text-[0.9375rem] text-muted">
          {exam.languageName}, conclusa il {exam.completedAt ? new Intl.DateTimeFormat("it-IT", { dateStyle: "long" }).format(exam.completedAt) : ""}. Stima di Polyglot Elite: non è una certificazione
          ufficiale.
        </p>
      </header>

      <div className="mb-10 grid gap-6 rounded-lg border border-rule bg-surface p-6 sm:grid-cols-[auto_1fr] sm:items-center">
        <div>
          <p className="font-serif text-5xl font-semibold tabular-nums">{pct(r.overall)}</p>
          <span className={`mt-2 inline-block rounded px-2 py-0.5 text-sm ${out.cls}`}>{out.label}</span>
        </div>
        <p className="text-[0.9375rem] leading-relaxed text-muted">
          {r.passed === null ? "Una sezione non ha potuto essere valutata su questo server, quindi l'esito resta aperto." : `Soglia: ${threshold}% in ogni sezione e di media.`}
          {provisional && " Le sezioni indicate come provvisorie sono state valutate senza AI, solo su criteri misurabili."}
        </p>
      </div>

      <Section title="Le quattro sezioni">
        <ul className="grid gap-4 sm:grid-cols-2">
          {EXAM_SECTIONS.map((x) => {
            const sec = r.sections[x];
            const st = exam.sections[x];
            return (
              <li key={x} className="rounded-lg border border-rule p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium">{EXAM_SECTION_LABEL[x]}</p>
                  <p className="text-lg font-semibold tabular-nums">{pct(sec.score)}</p>
                </div>
                <div
                  className="relative mt-3 h-1.5 w-full rounded-full bg-surface-2"
                  role="meter"
                  aria-label={EXAM_SECTION_LABEL[x]}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round((sec.score ?? 0) * 100)}
                >
                  <div className={`h-full rounded-full ${sec.passed === false ? "bg-warn" : "bg-accent"}`} style={{ width: `${Math.round((sec.score ?? 0) * 100)}%` }} />
                  <div className="absolute -top-1 h-3.5 w-px bg-ink" style={{ left: `${threshold}%` }} title={`Soglia ${threshold}%`} />
                </div>
                <p className="mt-2 text-sm text-muted">
                  {sec.passed === null ? "Non valutata" : sec.passed ? "Sopra la soglia" : "Sotto la soglia"}
                  {sec.provisional ? ", provvisoria" : ""}
                  {st.overtime ? ", consegnata dopo la scadenza" : ""}
                  {r.levelsShown[x as "writing" | "speaking"] ? `. Livello mostrato: ${r.levelsShown[x as "writing" | "speaking"]}` : ""}
                </p>
                {st.note && <p className="mt-2 text-sm">{st.note}</p>}
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Su cosa lavorare">
        {r.weaknesses.length === 0 ? (
          <p className="text-[0.9375rem]">Nessuna debolezza evidente in questa prova.</p>
        ) : (
          <ul className="space-y-2">
            {r.weaknesses.map((w, i) => (
              <li key={i} className="text-[0.9375rem]">
                <span className="text-muted">{EXAM_SECTION_LABEL[w.section]}:</span> <span className="font-medium">{w.label}</span>. {w.detail}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <LinkButton variant="secondary" href="/reading">
            Reading Studio
          </LinkButton>
          <LinkButton variant="secondary" href="/listening">
            Listening Lab
          </LinkButton>
          <LinkButton variant="secondary" href="/writing">
            Writing Lab
          </LinkButton>
          <LinkButton variant="secondary" href="/speaking">
            Speaking Studio
          </LinkButton>
        </div>
      </Section>

      <Section title="Correzione: comprensione">
        <div className="grid gap-6 sm:grid-cols-2">
          {(["reading", "listening"] as const).map((x) => (
            <div key={x}>
              <h3 className="mb-2 text-sm text-muted">{EXAM_SECTION_LABEL[x]}</h3>
              <ol className="space-y-1.5 text-[0.9375rem]">
                {review[x].items.map((it, i) => (
                  <li key={it.id} className="flex gap-2">
                    <span
                      className={`w-5 shrink-0 ${it.score >= 1 ? "text-accent" : it.score > 0 ? "text-warn" : "text-danger"}`}
                      aria-label={it.score >= 1 ? "Corretta" : it.score > 0 ? "Parziale" : "Errata"}
                    >
                      {it.score >= 1 ? "✓" : it.score > 0 ? "≈" : "✗"}
                    </span>
                    <span>
                      Domanda {i + 1}
                      {x === "listening" ? ` (${KIND_LABEL[it.kind as ListeningKind]?.toLowerCase() ?? it.kind})` : ""}
                      {it.answered === false ? <span className="text-muted">, senza risposta</span> : null}
                      {it.expected ? <span className="text-muted">. Risposta attesa: {it.expected}</span> : null}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </Section>

      {review.writing && (
        <Section title="Correzione: produzione scritta">
          <p className="rounded-lg border border-rule p-4 font-serif leading-relaxed whitespace-pre-wrap">{review.writing.text}</p>
          {review.writing.issues.length > 0 && (
            <ul className="mt-4 space-y-2 text-[0.9375rem]">
              {review.writing.issues.map((i, k) => (
                <li key={k}>
                  <span className="text-muted">{i.category}:</span> «{i.fragment}»{i.correction ? ` → «${i.correction}»` : ""}
                  {i.explanation ? `. ${i.explanation}` : ""}
                </li>
              ))}
            </ul>
          )}
          {review.writing.review?.priorities.length ? <p className="mt-4 text-[0.9375rem]">Priorità: {review.writing.review.priorities.join("; ")}</p> : null}
        </Section>
      )}

      {review.speaking?.report && (
        <Section title="Correzione: produzione orale">
          <ul className="grid gap-3 sm:grid-cols-3">
            {SPEAKING_CRITERIA.map((k) => {
              const c = review.speaking!.report!.criteria[k];
              return (
                <li key={k} className="rounded-md bg-surface-2 px-3 py-2 text-sm">
                  <span className="text-muted">{SPEAKING_CRITERION_LABEL[k]}</span>
                  <span className="float-right tabular-nums">{c?.score === null || c?.score === undefined ? "non valutato" : pct(c.score)}</span>
                </li>
              );
            })}
          </ul>
          <ol className="mt-5 space-y-3">
            {review.speaking.turns.map((t) => (
              <li key={t.index}>
                <p className="text-sm text-muted">{t.prompt}</p>
                <p className="mt-1 rounded-lg border border-rule px-4 py-2">{t.transcript}</p>
              </li>
            ))}
          </ol>
        </Section>
      )}

      <LinkButton href="/exams">Torna all&apos;Examination Center</LinkButton>
    </div>
  );
}
