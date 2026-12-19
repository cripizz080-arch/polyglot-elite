"use client";

/**
 * Runs a practice session (lesson or weak-point remediation):
 * every exercise is graded on the server; wrong answers come back at the end of the
 * queue once (retries are practice: only the first try is scored). Finishing the
 * session asks the server for the summary (score, pass/fail, new SRS cards…).
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { StartedSession, CompletionSummary } from "@/server/services/learning";
import { api, errorMessage } from "@/lib/client/api";
import { Exercise, ResultPanel, type CheckOutcome, type ExerciseEnv } from "@/components/exercise";
import { Button, LinkButton, Meter, Notice, SKILL_LABEL } from "@/components/ui";

type QueueItem = { index: number; retry: boolean };

export function SessionRunner({
  session,
  keyboard,
  achievements,
  exitHref,
  retryHref,
}: {
  session: StartedSession;
  keyboard: string[][];
  achievements: Record<string, { title: string; description: string }>;
  exitHref: string;
  retryHref?: string;
}) {
  const env: ExerciseEnv = { locale: session.speechLocale, langCode: session.languageCode, keyboard };
  const total = session.exercises.length;
  const [queue, setQueue] = useState<QueueItem[]>(() => session.exercises.map((_, index) => ({ index, retry: false })));
  const [step, setStep] = useState(0); // position in queue
  const [result, setResult] = useState<CheckOutcome | null>(null);
  const [firstTryDone, setFirstTryDone] = useState(0);
  const [summary, setSummary] = useState<CompletionSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const shownAt = useRef(0); // set when each item is shown (effect below)
  const nextRef = useRef<HTMLButtonElement>(null);

  const current = queue[step];
  const ex = current ? session.exercises[current.index] : undefined;

  useEffect(() => {
    shownAt.current = Date.now();
  }, [step]);
  useEffect(() => {
    if (result) nextRef.current?.focus();
  }, [result]);

  const finish = useCallback(async () => {
    setFinishing(true);
    setError(null);
    try {
      setSummary(await api<CompletionSummary>(`/sessions/${session.attemptId}/complete`, { method: "POST", body: {} }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setFinishing(false);
    }
  }, [session.attemptId]);

  async function check(answer: unknown) {
    if (!ex || !current) return;
    setError(null);
    try {
      const r = await api<CheckOutcome & { firstTry: boolean }>(`/sessions/${session.attemptId}/check`, {
        body: { exerciseId: ex.id, answer, responseMs: Date.now() - shownAt.current },
      });
      setResult(r);
      if (!current.retry) setFirstTryDone((n) => n + 1);
      // One more go at the end of the session for anything not fully right (skips excluded).
      if (!current.retry && (r.verdict === "incorrect" || r.verdict === "almost")) setQueue((q) => [...q, { index: current.index, retry: true }]);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function next() {
    setResult(null);
    if (step + 1 >= queue.length) void finish();
    else setStep((s) => s + 1);
  }

  if (summary) return <Summary summary={summary} achievements={achievements} exitHref={exitHref} retryHref={retryHref} />;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8 flex items-center gap-4">
        <Link href={exitHref} className="text-sm text-muted hover:text-ink">
          Esci
        </Link>
        <Meter value={firstTryDone / total} label="Avanzamento della sessione" className="flex-1" />
        <span className="text-sm text-muted tabular-nums">
          {Math.min(firstTryDone, total)}/{total}
        </span>
      </div>

      {error && (
        <div className="mb-6">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}

      {ex && !finishing ? (
        <>
          {current?.retry && <p className="mb-3 text-sm font-medium text-warn">Secondo tentativo: non cambia il punteggio, serve a fissare la forma giusta.</p>}
          <Exercise key={`${step}-${ex.id}`} ex={ex.view} env={env} onCheck={check} result={result} />
          {result && (
            <div className="mt-6 flex flex-col gap-4">
              <ResultPanel result={result} env={env} />
              <div>
                <Button ref={nextRef} onClick={next}>
                  {step + 1 >= queue.length ? "Concludi la sessione" : "Continua"}
                </Button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="py-16 text-center text-muted">
          {finishing ? "Calcolo del risultato…" : <Button onClick={() => void finish()}>Concludi la sessione</Button>}
        </div>
      )}
    </div>
  );
}

function Summary({ summary: s, achievements, exitHref, retryHref }: { summary: CompletionSummary; achievements: Record<string, { title: string; description: string }>; exitHref: string; retryHref?: string }) {
  const pct = Math.round(s.score * 100);
  return (
    <div className="mx-auto max-w-2xl animate-reveal">
      <p className="text-sm text-muted">{s.passed ? "Sessione superata" : "Sessione non ancora superata"}</p>
      <p className="mt-1 font-serif text-[4.5rem] leading-none font-semibold tabular-nums">{pct}%</p>
      <p className="mt-3 max-w-lg leading-relaxed">
        {s.passed
          ? `Hai risposto correttamente al primo tentativo a ${s.correct} esercizi su ${s.answered}. La soglia era del ${Math.round(s.passThreshold * 100)}%.`
          : `Per superarla serve almeno il ${Math.round(s.passThreshold * 100)}% al primo tentativo. Rileggi la teoria sui punti in cui hai sbagliato e riprova: gli errori sono già stati registrati nel tuo profilo e torneranno nei ripassi.`}
      </p>

      {s.levelReached && (
        <div className="mt-6">
          <Notice tone="success" title={`Livello ${s.levelReached} completato`}>
            Hai superato tutte le lezioni del livello. È una stima dell&apos;app basata sulle tue prestazioni, non una certificazione ufficiale.
          </Notice>
        </div>
      )}

      <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-4 border-y border-rule py-5 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-muted">Punti esperienza</dt>
          <dd className="text-xl font-semibold tabular-nums">+{s.xp}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Parole nel ripasso</dt>
          <dd className="text-xl font-semibold tabular-nums">{s.newCards}</dd>
        </div>
        {Object.entries(s.perSkill).map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-muted">{SKILL_LABEL[k] ?? k}</dt>
            <dd className="text-xl font-semibold tabular-nums">{Math.round((v ?? 0) * 100)}%</dd>
          </div>
        ))}
      </dl>

      {s.achievements.length > 0 && (
        <ul className="mt-6 flex flex-col gap-2">
          {s.achievements.map((code) => (
            <li key={code} className="text-[0.9375rem]">
              <span className="font-semibold">{achievements[code]?.title ?? code}</span>
              <span className="text-muted">: {achievements[code]?.description}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        {s.passed && s.nextLessonId ? (
          <LinkButton href={`/lesson/${s.nextLessonId}`}>Lezione successiva</LinkButton>
        ) : !s.passed && retryHref ? (
          <a href={retryHref} className="inline-flex h-10 items-center rounded-md bg-accent px-4 font-medium text-accent-ink">
            Ripeti la lezione
          </a>
        ) : null}
        <LinkButton href={exitHref} variant="secondary">
          Torna al percorso
        </LinkButton>
      </div>
    </div>
  );
}
