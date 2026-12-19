"use client";
/**
 * The exam in progress: the four sections, each with its own clock kept by the server.
 *
 * A section's clock starts when it is first opened and keeps running if the page is closed.
 * Answers are saved as they are given (the server refuses them after the deadline); when the
 * countdown reaches zero the section is submitted automatically. No correction is shown until
 * the whole exam is over.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { getExam, openSection } from "@/server/services/exam";
import type { PublicExercise } from "@/server/engine/public-view";
import { api, errorMessage } from "@/lib/client/api";
import { Exercise, type ExerciseEnv } from "@/components/exercise";
import { Button, CefrTag, Notice } from "@/components/ui";
import { EXAM_SECTION_HINT, EXAM_SECTION_LABEL, EXAM_SECTIONS, type ExamSectionKey } from "@/lib/exam-labels";
import { KIND_LABEL, type ListeningKind } from "@/lib/listening-labels";
import { WRITING_GENRE_LABEL, REGISTER_LABEL } from "@/lib/writing-labels";
import { SessionView, type Session } from "../../speaking/[id]/studio";

type Exam = Awaited<ReturnType<typeof getExam>>;
type Opened = Awaited<ReturnType<typeof openSection>>;
type Of<K extends ExamSectionKey> = Extract<Opened, { section: K }>;

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
const minutes = (sec: number) => `${Math.round(sec / 60)} minut${Math.round(sec / 60) === 1 ? "o" : "i"}`;
const countWords = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

/** Seconds left before a deadline, ticking once a second (null until the first tick). */
function useRemaining(deadline: string | null, serverNow: string) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!deadline) return;
    const skew = Date.parse(serverNow) - Date.now();
    const tick = () => setLeft(Math.max(0, Math.round((Date.parse(deadline) - (Date.now() + skew)) / 1000)));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [deadline, serverNow]);
  return left;
}

export function ExamRunner({ initial }: { initial: Exam }) {
  const router = useRouter();
  const [exam, setExam] = useState(initial);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [confirming, setConfirming] = useState<ExamSectionKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async (section: ExamSectionKey) => {
    setBusy(true);
    setError(null);
    try {
      const o = await api<Opened>(`/exams/${exam.id}/sections/${section}`, {
        method: "POST",
      });
      setOpened(o);
      setConfirming(null);
      setExam(await api<Exam>(`/exams/${exam.id}`));
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submitted = (next: Exam) => {
    setOpened(null);
    setExam(next);
    window.scrollTo({ top: 0 });
    if (next.status === "done") router.refresh();
  };

  const abandon = async () => {
    if (!window.confirm("Vuoi abbandonare l'esame? Le sezioni già svolte non avranno un risultato.")) return;
    setBusy(true);
    try {
      await api(`/exams/${exam.id}/abandon`, { method: "POST" });
      router.push("/exams");
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  if (opened) {
    const props = { exam, onSubmitted: submitted };
    return (
      <div data-lab="exams">
        {opened.section === "reading" && <QuestionsSection {...props} opened={opened} />}
        {opened.section === "listening" && <QuestionsSection {...props} opened={opened} />}
        {opened.section === "writing" && <WritingSection {...props} opened={opened} />}
        {opened.section === "speaking" && <SpeakingSection {...props} opened={opened} />}
      </div>
    );
  }

  const done = EXAM_SECTIONS.filter((x) => exam.sections[x].submittedAt).length;
  return (
    <div data-lab="exams" className="max-w-3xl">
      <Link href="/exams" className="text-sm text-muted hover:text-ink">
        Examination Center
      </Link>
      <header className="mt-3 mb-8 flex flex-wrap items-center gap-3">
        <CefrTag level={exam.level} />
        <h1 className="font-serif text-[2rem] leading-tight font-semibold tracking-tight">Simulazione d&apos;esame {exam.level}</h1>
      </header>
      <p className="mb-6 text-[0.9375rem] leading-relaxed text-muted">
        {exam.languageName}. Svolgi le quattro sezioni nell&apos;ordine che preferisci. Il tempo di ogni sezione parte quando la apri e continua anche se chiudi la pagina; allo scadere la sezione
        viene consegnata con le risposte salvate. Sezioni consegnate: {done} di 4.
      </p>
      {error && (
        <div className="mb-6">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}
      <ol className="space-y-3">
        {EXAM_SECTIONS.map((x) => {
          const st = exam.sections[x];
          return (
            <li key={x} className="rounded-lg border border-rule bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-md">
                  <h2 className="font-medium">{EXAM_SECTION_LABEL[x]}</h2>
                  <p className="mt-1 text-sm text-muted">{EXAM_SECTION_HINT[x]}</p>
                  <p className="mt-2 text-sm">
                    Tempo: {minutes(st.limitSec)}
                    {st.submittedAt ? " · consegnata" : st.startedAt ? <SectionClock deadline={st.deadline} now={exam.now} /> : ""}
                  </p>
                </div>
                {!st.submittedAt &&
                  (confirming === x ? (
                    <div className="max-w-xs text-sm">
                      <p>Il tempo ({minutes(st.limitSec)}) parte adesso e non si ferma.</p>
                      <div className="mt-3 flex gap-2">
                        <Button type="button" onClick={() => open(x)} disabled={busy}>
                          {busy ? "Apertura…" : "Inizia"}
                        </Button>
                        <Button type="button" variant="ghost" onClick={() => setConfirming(null)} disabled={busy}>
                          Annulla
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button type="button" variant={st.startedAt ? "primary" : "secondary"} onClick={() => (st.startedAt ? open(x) : setConfirming(x))} disabled={busy}>
                      {st.startedAt ? "Riprendi la sezione" : "Apri la sezione"}
                    </Button>
                  ))}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="mt-10 border-t border-rule pt-6">
        <Button type="button" variant="ghost" onClick={abandon} disabled={busy}>
          Abbandona l&apos;esame
        </Button>
      </div>
    </div>
  );
}

function SectionClock({ deadline, now }: { deadline: string | null; now: string }) {
  const left = useRemaining(deadline, now);
  if (left === null) return null;
  return <span>{left > 0 ? ` · in corso, restano ${clock(left)}` : " · tempo scaduto: consegnala"}</span>;
}

/** Header of an open section: title, countdown and the submit button. Calls onExpire at zero. */
function SectionBar({
  exam,
  section,
  busy,
  onSubmit,
  onExpire,
  children,
}: {
  exam: Exam;
  section: ExamSectionKey;
  busy: boolean;
  onSubmit: () => void;
  onExpire: () => void;
  children?: React.ReactNode;
}) {
  const left = useRemaining(exam.sections[section].deadline, exam.now);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  });
  const fired = useRef(false);
  useEffect(() => {
    if (left !== 0 || fired.current) return;
    fired.current = true;
    const id = setTimeout(() => expire.current(), 0);
    return () => clearTimeout(id);
  }, [left]);
  const low = left !== null && left <= 60;
  return (
    <div className="sticky top-0 z-10 -mx-4 mb-8 border-b border-rule bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <CefrTag level={exam.level} />
          <p className="font-medium">{EXAM_SECTION_LABEL[section]}</p>
          {children}
        </div>
        <div className="flex items-center gap-4">
          <p role="timer" aria-live={low ? "assertive" : "off"} className={`font-mono text-lg tabular-nums ${low ? "text-danger" : ""}`}>
            {left === null ? "--:--" : clock(left)}
          </p>
          <Button type="button" onClick={onSubmit} disabled={busy}>
            {busy ? "Consegna…" : "Consegna la sezione"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function useSubmit(exam: Exam, section: ExamSectionKey, onSubmitted: (e: Exam) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = useCallback(
    async (body: Record<string, unknown>) => {
      setBusy(true);
      setError(null);
      try {
        onSubmitted(
          await api<Exam>(`/exams/${exam.id}/sections/${section}/submit`, {
            body,
          }),
        );
      } catch (e) {
        setError(errorMessage(e));
        setBusy(false);
      }
    },
    [exam.id, section, onSubmitted],
  );
  return { busy, error, submit };
}

/* ───────────── Reading and listening ───────────── */

function QuestionsSection({ exam, opened, onSubmitted }: { exam: Exam; opened: Of<"reading"> | Of<"listening">; onSubmitted: (e: Exam) => void }) {
  const section = opened.section;
  const [answers, setAnswers] = useState<Record<string, unknown>>(opened.answers as Record<string, unknown>);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { busy, error, submit } = useSubmit(exam, section, onSubmitted);
  const env: ExerciseEnv = {
    locale: opened.language.locale,
    langCode: opened.language.code,
    keyboard: opened.language.keyboard,
    autoFocus: false,
  };
  const questions = opened.questions as {
    id: string;
    kind?: string;
    view: PublicExercise;
  }[];
  const missing = questions.filter((q) => answers[q.id] === undefined).length;

  const save = async (id: string, answer: unknown) => {
    setSaveError(null);
    try {
      await api(`/exams/${exam.id}/sections/${section}/answers`, {
        method: "PUT",
        body: { answers: { [id]: answer } },
      });
      setAnswers((a) => ({ ...a, [id]: answer }));
    } catch (e) {
      setSaveError(errorMessage(e));
    }
  };
  const handIn = () => {
    if (missing > 0 && !window.confirm(`${missing === 1 ? "Una domanda è" : `${missing} domande sono`} senza risposta e varr${missing === 1 ? "à" : "anno"} zero. Consegni comunque?`)) return;
    void submit({ answers });
  };

  return (
    <div>
      <SectionBar exam={exam} section={section} busy={busy} onSubmit={handIn} onExpire={() => void submit({})}>
        <span className="text-sm text-muted">
          {questions.length - missing} di {questions.length} risposte salvate
        </span>
      </SectionBar>
      {error && (
        <div className="mb-6">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}
      <div className={section === "reading" ? "grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : "max-w-3xl"}>
        {opened.section === "reading" ? (
          <article className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
            <h2 className="font-serif text-2xl font-semibold" lang={opened.language.code}>
              {opened.reading.title}
            </h2>
            <div className="mt-4 space-y-4 font-serif text-[1.0625rem] leading-[1.75]" lang={opened.language.code}>
              {opened.reading.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </article>
        ) : (
          <ExamAudio examId={exam.id} opened={opened} />
        )}
        <ol className="space-y-6">
          {saveError && <Notice tone="danger">{saveError}</Notice>}
          {questions.map((q, i) => (
            <li key={q.id} className="rounded-lg border border-rule bg-surface p-5">
              <p className="mb-3 flex items-center justify-between text-sm text-muted">
                <span>
                  Domanda {i + 1}
                  {q.kind && section === "listening" ? `, ${KIND_LABEL[q.kind as ListeningKind]?.toLowerCase() ?? ""}` : ""}
                </span>
                {answers[q.id] !== undefined && <span className="rounded bg-accent-soft px-2 py-0.5 text-xs text-ink">Risposta salvata</span>}
              </p>
              <Exercise
                ex={q.view}
                env={env}
                result={null}
                onCheck={(a) => save(q.id, a)}
                allowSkip={false}
                submitLabel={answers[q.id] !== undefined ? "Sostituisci la risposta" : "Salva la risposta"}
              />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** The recording: at most `maxPlays` plays, counted by the server; pause is allowed, seeking is not. */
function ExamAudio({ examId, opened }: { examId: string; opened: Of<"listening"> }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [plays, setPlays] = useState(opened.plays);
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const left = opened.maxPlays - plays;

  const start = async () => {
    setError(null);
    try {
      const r = await api<{ plays: number }>(`/exams/${examId}/play`, {
        method: "POST",
      });
      setPlays(r.plays);
      const a = ref.current!;
      a.currentTime = 0;
      await a.play();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <div className="mb-8 rounded-lg border border-rule bg-surface p-5">
      <h2 className="font-serif text-xl font-semibold" lang={opened.language.code}>
        {opened.listening.title}
      </h2>
      <p className="mt-1 text-sm text-muted">{opened.listening.situation}</p>
      <audio
        ref={ref}
        src={opened.listening.file}
        preload="auto"
        onPlay={() => setState("playing")}
        onPause={(e) => setState(e.currentTarget.ended ? "idle" : "paused")}
        onEnded={() => setState("idle")}
        onTimeUpdate={(e) => setProgress(e.currentTarget.duration ? e.currentTarget.currentTime / e.currentTarget.duration : 0)}
      />
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
        <div className="h-full bg-accent" style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {state === "playing" && (
          <Button type="button" variant="secondary" onClick={() => ref.current?.pause()}>
            Pausa
          </Button>
        )}
        {state === "paused" && (
          <Button type="button" variant="secondary" onClick={() => void ref.current?.play()}>
            Riprendi
          </Button>
        )}
        {state === "idle" && (
          <Button type="button" onClick={start} disabled={left <= 0}>
            {plays === 0 ? "Ascolta la registrazione" : left > 0 ? "Ascolta di nuovo" : "Ascolti esauriti"}
          </Button>
        )}
        <p className="text-sm text-muted">
          Ascolti: {plays} di {opened.maxPlays}
        </p>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/* ───────────── Writing ───────────── */

function WritingSection({ exam, opened, onSubmitted }: { exam: Exam; opened: Of<"writing">; onSubmitted: (e: Exam) => void }) {
  const [text, setText] = useState(opened.draft);
  const [saved, setSaved] = useState<"saved" | "saving" | "error">("saved");
  const { busy, error, submit } = useSubmit(exam, "writing", onSubmitted);
  const t = opened.task;
  const words = countWords(text);
  const latest = useRef(text);

  useEffect(() => {
    latest.current = text;
    if (text === opened.draft) return;
    const id = setTimeout(() => {
      setSaved("saving");
      api(`/exams/${exam.id}/writing`, { method: "PUT", body: { text } })
        .then(() => setSaved("saved"))
        .catch(() => setSaved("error"));
    }, 1500);
    return () => clearTimeout(id);
  }, [text, exam.id, opened.draft]);

  const handIn = () => {
    if (words < t.words.min && !window.confirm(`Il testo ha ${words} parole, sotto il minimo di ${t.words.min}: il punteggio sarà ridotto. Consegni comunque?`)) return;
    void submit({ text });
  };

  return (
    <div className="max-w-3xl">
      <SectionBar exam={exam} section="writing" busy={busy} onSubmit={handIn} onExpire={() => void submit({})} />
      {error && (
        <div className="mb-6">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}
      <div className="mb-6 rounded-lg border border-rule bg-surface p-5">
        <p className="text-sm text-muted">
          {WRITING_GENRE_LABEL[t.genre as keyof typeof WRITING_GENRE_LABEL]}, registro {REGISTER_LABEL[t.register as keyof typeof REGISTER_LABEL].toLowerCase()}, {t.words.min}–{t.words.max} parole
        </p>
        <p className="mt-3 text-[1.0625rem] leading-relaxed" lang={opened.language.code}>
          {t.prompt}
        </p>
        {t.sourceText && (
          <blockquote className="mt-3 border-l-2 border-rule pl-4 font-serif leading-relaxed" lang={opened.language.code}>
            {t.sourceText}
          </blockquote>
        )}
        {t.points.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5" lang={opened.language.code}>
            {t.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        <details className="mt-3 text-sm text-muted">
          <summary className="cursor-pointer">La consegna in italiano</summary>
          <p className="mt-2">{t.promptTranslation}</p>
        </details>
      </div>
      <label htmlFor="exam-text" className="sr-only">
        Il tuo testo
      </label>
      <textarea
        id="exam-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        lang={opened.language.code}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        rows={16}
        maxLength={6000}
        className="w-full rounded-lg border border-rule bg-surface p-4 font-serif text-[1.0625rem] leading-relaxed focus:border-ink focus:outline-none"
      />
      <p className="mt-2 flex justify-between text-sm text-muted">
        <span className={words < t.words.min || words > t.words.max ? "text-warn" : ""}>
          {words} parole (richieste {t.words.min}–{t.words.max})
        </span>
        <span>{saved === "saving" ? "Salvataggio…" : saved === "error" ? "Non salvato: controlla la connessione" : "Salvato"}</span>
      </p>
      <p className="mt-4 text-sm text-muted">Il controllo ortografico del browser è disattivato, come in un esame su carta.</p>
    </div>
  );
}

/* ───────────── Speaking ───────────── */

function SpeakingSection({ exam, opened, onSubmitted }: { exam: Exam; opened: Of<"speaking">; onSubmitted: (e: Exam) => void }) {
  const [session, setSession] = useState<Session>(opened.session as Session);
  const { busy, error, submit } = useSubmit(exam, "speaking", onSubmitted);
  const t = opened.task;
  const handIn = () => {
    if (session.next && !window.confirm(session.turns.length === 0 ? "Non hai registrato nessuna risposta: la sezione varrà zero. Consegni comunque?" : "Non hai risposto a tutto. Consegni comunque?"))
      return;
    void submit({});
  };
  return (
    <div className="max-w-3xl">
      <SectionBar exam={exam} section="speaking" busy={busy} onSubmit={handIn} onExpire={() => void submit({})} />
      {error && (
        <div className="mb-6">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}
      {!opened.services.stt && (
        <div className="mb-6">
          <Notice tone="warn">Su questo server non c&apos;è il riconoscimento vocale: la prova usa quello del browser (Chrome o Edge) e non misura fluidità e pronuncia.</Notice>
        </div>
      )}
      <div className="rounded-lg border border-rule bg-surface p-5">
        <p className="text-[1.0625rem] leading-relaxed" lang={opened.language.code}>
          {t.prompt}
        </p>
        <p className="mt-1 text-sm text-muted">{t.promptTranslation.it}</p>
        {t.points.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5" lang={opened.language.code}>
            {t.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        {t.kind === "read_aloud" && t.text && (
          <p className="mt-4 font-serif text-[1.125rem] leading-[1.8]" lang={opened.language.code}>
            {t.text}
          </p>
        )}
        {t.kind === "roleplay" && t.roleplay && (
          <p className="mt-3 text-sm">
            Sei: {t.roleplay.learnerRole.it}. Obiettivo: {t.roleplay.goal.it}
          </p>
        )}
        <p className="mt-3 text-sm text-muted">
          Preparazione {t.prepSeconds} s, poi fino a {t.speakSeconds} s per risposta. Ogni risposta si registra una volta sola.
        </p>
      </div>
      <SessionView
        session={session}
        setSession={setSession}
        task={t}
        media={opened.media}
        language={{
          code: opened.language.code,
          name: opened.language.name,
          locale: opened.language.locale,
        }}
        serverStt={opened.services.stt}
        onFinish={handIn}
        finishing={busy}
        exam
      />
    </div>
  );
}
