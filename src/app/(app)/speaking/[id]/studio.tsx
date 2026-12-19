"use client";
/**
 * Speaking Studio session: the task, the turn-by-turn recorder and the final report.
 *
 * Recording: MediaRecorder captures the answer and uploads it to the server, which transcribes
 * it in memory (never stored) and measures fluency and clarity. When the server has no
 * recogniser, the browser's own recognition gives the text (no timings: fluency and
 * pronunciation are then reported as not measured).
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { getSpeakingTask } from "@/server/services/speaking";
import { ApiError, api, errorMessage } from "@/lib/client/api";
import { dictate, speak, sttSupported, ttsSupported, type Recognition } from "@/lib/client/speech";
import { Button, CefrTag, Meter, Notice } from "@/components/ui";
import { VoiceConsentGate } from "@/components/voice-consent";
import { SaveCorrectionWord } from "@/components/save-word";
import { CATEGORY_STYLE, REGISTER_LABEL, SPEAKING_CRITERIA, SPEAKING_CRITERION_LABEL, SPEAKING_KIND_LABEL } from "@/lib/writing-labels";

type Data = Awaited<ReturnType<typeof getSpeakingTask>>;
export type Session = NonNullable<Data["session"]>;
type Turn = Session["turns"][number];
type Report = NonNullable<Session["report"]>;
type Language = { code: string; name: string; locale: string };

interface ReadWord {
  expected: string | null;
  heard: string | null;
  status: "ok" | "close" | "unclear" | "substituted" | "omitted" | "inserted";
}
interface TurnMeasures {
  duration: number;
  words: number;
  speechRate: number;
  goalReached?: boolean;
  reading: { words: ReadWord[]; accuracy: number } | null;
}

const ERROR_LABEL: Record<string, string> = {
  grammar: "Grammatica",
  lexical: "Lessico",
  syntax: "Sintassi",
  register: "Registro",
  coherence: "Coerenza",
  pronunciation: "Pronuncia",
};
const pct = (v: number) => `${Math.round(v * 100)}%`;
const secs = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** POST of a recording (raw body) or of the browser's transcript (JSON). */
async function sendTurn(sid: string, body: Blob | { transcript: string; durationSec: number }): Promise<{ session: Session; wrongLanguage: boolean }> {
  const isBlob = body instanceof Blob;
  let res: Response;
  try {
    res = await fetch(`/api/v1/speaking/sessions/${sid}/turns`, {
      method: "POST",
      headers: { "Content-Type": isBlob ? body.type || "audio/webm" : "application/json" },
      body: isBlob ? body : JSON.stringify(body),
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError(0, "network", "Connessione assente: controlla la rete e riprova.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (data as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(res.status, err?.code ?? "error", err?.message ?? `Errore ${res.status}.`);
  }
  return data;
}

function recorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  for (const m of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) if (MediaRecorder.isTypeSupported(m)) return m;
  return "";
}

export function Studio({ taskId, initial, language }: { taskId: string; initial: Data; language: Language }) {
  const [data, setData] = useState(initial);
  const [session, setSession] = useState<Session | null>(initial.session);
  const [modelAnswer, setModelAnswer] = useState<string | null>(initial.task.modelAnswer);
  const [notes, setNotes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showIt, setShowIt] = useState(false);
  const task = data.task;
  const services = data.services;
  const blocked = task.kind === "roleplay" && !services.ai;

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      setSession(await api<Session>(`/speaking/${encodeURIComponent(taskId)}/sessions`, { method: "POST" }));
      setNotes([]);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const out = await api<{ session: Session; modelAnswer: string | null; notes: string[] }>(`/speaking/sessions/${session.id}/finish`, { method: "POST" });
      setSession(out.session);
      setModelAnswer(out.modelAnswer);
      setNotes(out.notes);
      setData((d) => ({ ...d, history: [{ id: out.session.id, score: out.session.score, completedAt: out.session.completedAt }, ...d.history] }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const done = session?.status === "done";

  return (
    <div data-lab="speaking" className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0">
        <Link href="/speaking" className="text-sm text-muted hover:text-ink">
          Speaking Studio
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <CefrTag level={initial.task.cefr} />
          <span className="text-sm text-muted">
            {SPEAKING_KIND_LABEL[task.kind]}, {REGISTER_LABEL[task.register]}
          </span>
        </div>
        <h1 className="mt-2 text-[2rem] leading-tight">{task.title.it}</h1>

        {done && session.report ? (
          <ReportView lang={language.code} session={session} report={session.report} task={task} media={data.media} modelAnswer={modelAnswer} notes={notes} onRestart={start} busy={busy} />
        ) : (
          <>
            <section className="mt-6 rounded-lg border border-rule bg-surface p-5">
              <p className="text-[1.125rem] leading-relaxed" lang={language.code}>
                {task.prompt}
              </p>
              <button type="button" className="mt-2 text-sm text-muted underline decoration-1 underline-offset-4 hover:text-ink" onClick={() => setShowIt((v) => !v)} aria-expanded={showIt}>
                {showIt ? "Nascondi la traduzione" : "Traduzione in italiano"}
              </button>
              {showIt && <p className="mt-2 text-[0.9375rem] text-muted">{task.promptTranslation.it}</p>}
              {task.points.length > 0 && (
                <ul className="mt-4 list-disc space-y-1 pl-5 text-[0.9375rem]" lang={language.code}>
                  {task.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
              {task.roleplay && (
                <dl className="mt-4 grid gap-x-4 gap-y-1 text-[0.9375rem] sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <dt className="text-muted">L&apos;AI interpreta</dt>
                  <dd>{task.roleplay.aiRole.it}</dd>
                  <dt className="text-muted">Tu sei</dt>
                  <dd>{task.roleplay.learnerRole.it}</dd>
                  <dt className="text-muted">Obiettivo</dt>
                  <dd>{task.roleplay.goal.it}</dd>
                </dl>
              )}
              {task.kind === "read_aloud" && task.text && (
                <p className="mt-5 border-l-2 border-accent pl-4 text-[1.1875rem] leading-[1.8]" lang={language.code}>
                  {task.text}
                </p>
              )}
            </section>

            {blocked && (
              <div className="mt-6">
                <Notice tone="warn" title="Serve l'interlocutore AI">
                  Questa conversazione simulata richiede un servizio AI, che non è configurato su questo server. Puoi svolgere gli altri compiti dello Speaking Studio.
                </Notice>
              </div>
            )}
            {!services.stt && !blocked && (
              <div className="mt-6">
                <Notice title="Trascrizione con il browser">
                  {sttSupported() ? "La voce sarà trascritta dal riconoscimento vocale del browser: avrai la valutazione del contenuto, ma non le misure di fluidità e pronuncia." : "Il server non ha un riconoscitore vocale e questo browser non offre il riconoscimento vocale: usa Chrome, Edge o Safari per svolgere il compito."}
                </Notice>
              </div>
            )}
            {error && (
              <p role="alert" className="mt-4 text-sm text-danger">
                {error}
              </p>
            )}

            {!blocked &&
              (session ? (
                <SessionView key={session.id} session={session} setSession={setSession} task={task} media={data.media} language={language} serverStt={services.stt} onFinish={finish} finishing={busy} />
              ) : (
                <div className="mt-8">
                  <VoiceConsentGate>
                    <Button type="button" onClick={start} disabled={busy || (!services.stt && !sttSupported())}>
                      {busy ? "Avvio…" : "Inizia la sessione"}
                    </Button>
                    <p className="mt-3 max-w-prose text-sm text-muted">
                      {task.kind === "roleplay"
                        ? "Parlerai a turno con l'interlocutore: registra una battuta alla volta. La conversazione si chiude quando raggiungi l'obiettivo o dopo otto battute."
                        : task.kind === "answer"
                          ? `Sentirai ${task.questions.length} domande, una alla volta. Rispondi a voce subito, senza leggere la domanda se ci riesci.`
                          : task.prepSeconds > 0
                            ? `Hai ${task.prepSeconds} secondi per prepararti, poi fino a ${secs(task.speakSeconds)} per parlare.`
                            : `Hai fino a ${secs(task.speakSeconds)} per parlare.`}
                    </p>
                  </VoiceConsentGate>
                </div>
              ))}
          </>
        )}
      </div>

      <aside className="space-y-8 text-[0.9375rem] lg:pt-12">
        <div>
          <h2 className="text-sm text-muted">Su cosa lavori</h2>
          <ul className="mt-2 space-y-1.5">
            {task.focus.map((f) => (
              <li key={f.it}>{f.it}</li>
            ))}
          </ul>
        </div>
        {task.usefulLanguage.length > 0 && (
          <div>
            <h2 className="text-sm text-muted">Espressioni utili</h2>
            <ul className="mt-2 space-y-2">
              {task.usefulLanguage.map((p) => (
                <li key={p.text}>
                  <span lang={language.code}>{p.text}</span>
                  <span className="block text-sm text-muted">{p.translation.it}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <h2 className="text-sm text-muted">Come viene valutato</h2>
          <p className="mt-2 leading-relaxed text-muted">
            {services.stt
              ? "La registrazione è trascritta sul server e poi eliminata. Fluidità (pause, esitazioni, velocità) e pronuncia (quanto il riconoscitore capisce ogni parola) sono misurate automaticamente; non è un'analisi fonetica dettagliata."
              : "La trascrizione arriva dal browser, senza tempi delle parole: fluidità e pronuncia non sono misurate."}{" "}
            {services.ai ? "Grammatica, lessico, coerenza e adeguatezza sono valutate dall'AI sulla trascrizione." : "Senza AI, grammatica e lessico sono stime automatiche; coerenza e adeguatezza non sono valutate."}
          </p>
        </div>
        {data.history.length > 0 && (
          <div>
            <h2 className="text-sm text-muted">Sessioni concluse</h2>
            <ul className="mt-2 space-y-1 tabular-nums">
              {data.history.map((h) => (
                <li key={h.id} className="flex justify-between gap-3">
                  <span className="text-muted">{h.completedAt ? new Date(h.completedAt).toLocaleDateString("it-IT", { day: "numeric", month: "short" }) : ""}</span>
                  <span>{h.score === null ? "" : pct(h.score)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}

/* ───────────── Session ───────────── */

/**
 * The turn-by-turn recorder. In an exam (`exam`), answers cannot be re-recorded and the session
 * is closed by submitting the exam section, so those two buttons are not shown.
 */
export function SessionView({
  session,
  setSession,
  task,
  media,
  language,
  serverStt,
  onFinish,
  finishing,
  exam = false,
}: {
  session: Session;
  setSession: (s: Session) => void;
  task: Pick<Data["task"], "kind" | "questions" | "roleplay" | "prepSeconds" | "speakSeconds">;
  media: Data["media"];
  language: Language;
  serverStt: boolean;
  onFinish: () => void;
  finishing: boolean;
  exam?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showQuestion, setShowQuestion] = useState(false);
  const next = session.next;
  const roleplay = task.kind === "roleplay";

  const submit = async (body: Blob | { transcript: string; durationSec: number }) => {
    setBusy(true);
    setError(null);
    setWarning(null);
    try {
      const out = await sendTurn(session.id, body);
      setSession(out.session);
      setShowQuestion(false);
      if (out.wrongLanguage) setWarning(`Sembra che tu abbia parlato in un'altra lingua: la risposta va data in ${language.name.toLowerCase()}. Puoi rifarla.`);
      const reply = out.session.turns.at(-1)?.reply;
      if (roleplay && reply && ttsSupported()) void speak(reply, language.locale);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const discard = async () => {
    setBusy(true);
    setError(null);
    setWarning(null);
    try {
      setSession(await api<Session>(`/speaking/sessions/${session.id}/discard`, { method: "POST" }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  // What the learner hears before answering: a pre-rendered line (questions, opening) or the AI's reply.
  const audioLine = next ? (task.kind === "answer" ? next.index : roleplay && next.index === 0 ? 0 : null) : null;
  const total = task.kind === "answer" ? task.questions.length : roleplay ? null : 1;

  return (
    <div className="mt-8">
      {session.turns.length > 0 && (
        <ol className="mb-8 space-y-5">
          {roleplay && <Line who="Interlocutore" text={task.roleplay!.opening} lang={language.code} />}
          {session.turns.map((t) => (
            <li key={t.index} className="space-y-3">
              {!roleplay && task.kind === "answer" && <p className="text-sm text-muted" lang={language.code}>{t.prompt}</p>}
              <TurnLine turn={t} lang={language.code} />
              {roleplay && t.reply && <Line who="Interlocutore" text={t.reply} lang={language.code} locale={language.locale} />}
            </li>
          ))}
        </ol>
      )}

      {warning && <Notice tone="warn">{warning}</Notice>}
      {error && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {error}
        </p>
      )}

      {next ? (
        <div className="rounded-lg border border-rule bg-surface p-5">
          <p className="text-sm text-muted">{roleplay ? `La tua battuta ${next.index + 1}` : total && total > 1 ? `Domanda ${next.index + 1} di ${total}` : "La tua risposta"}</p>
          {audioLine !== null && media && media.lines[audioLine] && <LinePlayer file={media.file} range={media.lines[audioLine]!} label={roleplay ? "Ascolta l'interlocutore" : "Ascolta la domanda"} />}
          {roleplay && next.index > 0 && <p className="mt-2 text-sm text-muted">Rispondi all&apos;ultima battuta dell&apos;interlocutore.</p>}
          {task.kind === "answer" && (
            <div className="mt-3">
              {showQuestion ? (
                <p className="text-[1.0625rem]" lang={language.code}>
                  {next.prompt}
                  <span className="mt-1 block text-sm text-muted">{task.questions[next.index]?.translation.it}</span>
                </p>
              ) : (
                <button type="button" className="text-sm text-muted underline decoration-1 underline-offset-4 hover:text-ink" onClick={() => setShowQuestion(true)}>
                  Non hai capito? Mostra il testo
                </button>
              )}
            </div>
          )}
          <VoiceConsentGate>
            <Recorder key={next.index} prepSeconds={next.index === 0 || task.kind === "answer" ? task.prepSeconds : 0} maxSeconds={task.speakSeconds} serverStt={serverStt} locale={language.locale} busy={busy} onDone={submit} />
          </VoiceConsentGate>
        </div>
      ) : (
        <p className="text-[0.9375rem]">{roleplay && session.turns.at(-1) && (session.turns.at(-1)!.measures as unknown as TurnMeasures).goalReached ? "Obiettivo raggiunto: la conversazione è conclusa." : "Hai registrato tutte le risposte."}</p>
      )}

      <div className={`mt-6 flex flex-wrap gap-3 ${exam ? "hidden" : ""}`}>
        {session.turns.length > 0 && (
          <Button type="button" variant="secondary" onClick={discard} disabled={busy || finishing}>
            Rifai l&apos;ultima risposta
          </Button>
        )}
        {session.turns.length > 0 && (
          <Button type="button" variant={next ? "secondary" : "primary"} onClick={onFinish} disabled={busy || finishing}>
            {finishing ? "Valutazione in corso…" : next ? "Chiudi qui e valuta" : "Chiudi e valuta"}
          </Button>
        )}
      </div>
    </div>
  );
}

function Line({ who, text, lang, locale }: { who: string; text: string; lang: string; locale?: string }) {
  return (
    <div className="max-w-[36rem]">
      <p className="text-xs text-muted">{who}</p>
      <p className="mt-1 rounded-lg bg-surface-2 px-4 py-2.5 text-[1.0625rem]" lang={lang}>
        {text}
        {locale && ttsSupported() && (
          <button type="button" className="ml-2 text-sm text-muted underline decoration-1 underline-offset-4 hover:text-ink" onClick={() => void speak(text, locale)}>
            Riascolta
          </button>
        )}
      </p>
    </div>
  );
}

function TurnLine({ turn, lang }: { turn: Turn; lang: string }) {
  const m = turn.measures as unknown as TurnMeasures;
  return (
    <div className="ml-auto max-w-[36rem] sm:ml-12">
      <p className="text-xs text-muted">
        Tu, {Math.round(m.duration)} s{m.speechRate ? `, ${m.speechRate} parole al minuto` : ""}
      </p>
      <p className="mt-1 rounded-lg border border-rule px-4 py-2.5 text-[1.0625rem]" lang={lang}>
        {turn.transcript}
      </p>
    </div>
  );
}

/** Plays one line of a pre-rendered audio file. */
function LinePlayer({ file, range, label }: { file: string; range: [number, number]; label: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const play = () => {
    const a = ref.current;
    if (!a) return;
    a.currentTime = range[0] / 1000;
    void a.play();
  };
  return (
    <div className="mt-3">
      <audio
        ref={ref}
        src={file}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          if (e.currentTarget.currentTime * 1000 >= range[1]) e.currentTarget.pause();
        }}
      />
      <Button type="button" variant="secondary" onClick={play} disabled={playing}>
        {playing ? "In ascolto…" : label}
      </Button>
    </div>
  );
}

/* ───────────── Recorder ───────────── */

type Phase = "ready" | "prep" | "recording";

function Recorder({ prepSeconds, maxSeconds, serverStt, locale, busy, onDone }: { prepSeconds: number; maxSeconds: number; serverStt: boolean; locale: string; busy: boolean; onDone: (b: Blob | { transcript: string; durationSec: number }) => void }) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [left, setLeft] = useState(prepSeconds);
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [heard, setHeard] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<{ stop: () => void } | null>(null);
  const cleanup = useRef<(() => void) | null>(null);
  const startedAt = useRef(0);

  useEffect(() => () => cleanup.current?.(), []);

  const stop = useCallback(() => {
    rec.current?.stop();
    rec.current = null;
  }, []);

  const record = useCallback(async () => {
    setError(null);
    setElapsed(0);
    startedAt.current = performance.now();
    const tick = window.setInterval(() => {
      const s = (performance.now() - startedAt.current) / 1000;
      setElapsed(s);
      if (s >= maxSeconds) stop();
    }, 200);

    if (!serverStt) {
      setHeard("");
      const r: Recognition | null = dictate(locale, {
        onText: (fin, interim) => setHeard(`${fin} ${interim}`.trim()),
        onError: (m) => setError(m),
        onEnd: (finalText) => {
          window.clearInterval(tick);
          setPhase("ready");
          const durationSec = Math.max(1, Math.round((performance.now() - startedAt.current) / 1000));
          if (finalText.trim()) onDone({ transcript: finalText, durationSec });
          else setError((e) => e ?? "Non ho sentito parole: riprova parlando vicino al microfono.");
        },
      });
      if (!r) {
        window.clearInterval(tick);
        setError("Questo browser non offre il riconoscimento vocale.");
        return;
      }
      rec.current = r;
      cleanup.current = () => {
        window.clearInterval(tick);
        r.stop();
      };
      setPhase("recording");
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      window.clearInterval(tick);
      setError("Accesso al microfono negato o microfono non disponibile. Consentilo nelle impostazioni del browser.");
      return;
    }
    const mime = recorderMime();
    const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    // Input level, so the learner sees the microphone is working.
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    let raf = 0;
    const meter = () => {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const x of buf) sum += x * x;
      setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 6));
      raf = requestAnimationFrame(meter);
    };
    meter();
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      window.clearInterval(tick);
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((t) => t.stop());
      void ctx.close();
    };
    mr.onstop = () => {
      release();
      setPhase("ready");
      setLevel(0);
      const blob = new Blob(chunks, { type: (mr.mimeType || mime || "audio/webm").split(";")[0] });
      if ((performance.now() - startedAt.current) / 1000 < 1) setError("Registrazione troppo breve: tieni premuto il tempo di dire la risposta.");
      else onDone(blob);
    };
    rec.current = { stop: () => mr.state !== "inactive" && mr.stop() };
    cleanup.current = () => {
      mr.onstop = null;
      if (mr.state !== "inactive") mr.stop();
      release();
    };
    mr.start(1000);
    setPhase("recording");
  }, [locale, maxSeconds, onDone, serverStt, stop]);

  // Preparation countdown: recording starts by itself at zero.
  useEffect(() => {
    if (phase !== "prep") return;
    const t = window.setTimeout(
      () => {
        if (left <= 1) void record();
        else setLeft(left - 1);
      },
      left <= 0 ? 0 : 1000,
    );
    return () => window.clearTimeout(t);
  }, [phase, left, record]);

  if (busy)
    return (
      <p className="mt-5 text-[0.9375rem] text-muted" role="status">
        {serverStt ? "Trascrizione e analisi della risposta…" : "Analisi della risposta…"}
      </p>
    );

  return (
    <div className="mt-5">
      {phase === "ready" && (
        <div className="flex flex-wrap items-center gap-3">
          {prepSeconds > 0 ? (
            <>
              <Button
                type="button"
                onClick={() => {
                  setLeft(prepSeconds);
                  setPhase("prep");
                }}
              >
                Preparati ({prepSeconds} s)
              </Button>
              <Button type="button" variant="secondary" onClick={() => void record()}>
                Registra subito
              </Button>
            </>
          ) : (
            <Button type="button" onClick={() => void record()}>
              Registra
            </Button>
          )}
          <span className="text-sm text-muted">Al massimo {secs(maxSeconds)}</span>
        </div>
      )}
      {phase === "prep" && (
        <div className="flex flex-wrap items-center gap-4">
          <p className="text-[2rem] tabular-nums leading-none" aria-live="polite">
            {left}
          </p>
          <p className="text-sm text-muted">secondi per prepararti: la registrazione parte da sola.</p>
          <Button type="button" variant="secondary" onClick={() => setLeft(0)}>
            Parla ora
          </Button>
        </div>
      )}
      {phase === "recording" && (
        <div>
          <div className="flex flex-wrap items-center gap-4">
            <span aria-hidden className="relative flex size-3">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-danger opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-3 rounded-full bg-danger" />
            </span>
            <p className="tabular-nums" aria-live="off">
              {secs(elapsed)} / {secs(maxSeconds)}
            </p>
            <Button type="button" onClick={stop}>
              Ho finito
            </Button>
          </div>
          <div className="mt-4 max-w-sm">
            {serverStt ? <Meter value={level} label="Livello del microfono" /> : <p className="min-h-6 text-sm text-muted">{heard || "In ascolto…"}</p>}
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
              <div className="h-full bg-muted/60" style={{ width: `${Math.min(100, (elapsed / maxSeconds) * 100)}%` }} />
            </div>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/* ───────────── Report ───────────── */

function ReportView({ session, report, task, media, modelAnswer, notes, onRestart, busy, lang }: { lang: string; session: Session; report: Report; task: Data["task"]; media: Data["media"]; modelAnswer: string | null; notes: string[]; onRestart: () => void; busy: boolean }) {
  const reading = (session.turns.at(-1)?.measures as unknown as TurnMeasures | undefined)?.reading ?? null;
  const m = report.measures;
  return (
    <div className="mt-6 space-y-10">
      <section className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <div>
          <p className="text-sm text-muted">Punteggio della sessione</p>
          <p className="text-[3rem] leading-none tabular-nums">{session.score === null ? "–" : pct(session.score)}</p>
        </div>
        {report.levelShown && (
          <p className="text-[0.9375rem]">
            Livello dimostrato in questa prova (stima AI): <CefrTag level={report.levelShown} />
          </p>
        )}
        <p className="basis-full text-sm text-muted">
          {report.ai ? "Grammatica, lessico, coerenza e adeguatezza sono valutate dall'AI; fluidità e pronuncia sono misurate." : "Valutazione automatica, senza AI: i criteri non misurabili restano non valutati e non contano nel punteggio."} È una stima per lo studio, non una certificazione.
        </p>
        {notes.map((n) => (
          <p key={n} className="basis-full text-sm text-warn">
            {n}
          </p>
        ))}
      </section>

      <section>
        <h2 className="text-[1.25rem]">Criteri</h2>
        <ul className="mt-4 space-y-5">
          {SPEAKING_CRITERIA.filter((k) => task.kind !== "read_aloud" || k === "fluency" || k === "pronunciation").map((k) => {
            const c = report.criteria[k];
            return (
              <li key={k} className="grid gap-x-4 gap-y-1 sm:grid-cols-[9rem_minmax(0,1fr)_3.5rem]">
                <span className="font-medium">{SPEAKING_CRITERION_LABEL[k]}</span>
                <div>
                  {c.score === null ? <p className="text-sm text-muted">Non valutato</p> : <Meter value={c.score} label={`${SPEAKING_CRITERION_LABEL[k]}: ${pct(c.score)}`} className="mt-2" />}
                  {c.comment && <p className="mt-1.5 text-sm leading-relaxed text-muted">{c.comment}</p>}
                </div>
                <span className="text-right tabular-nums">
                  {c.score === null ? "" : pct(c.score)}
                  {c.source && <span className="block text-xs text-muted">{c.source === "ai" ? "AI" : "misurato"}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {(report.strengths.length > 0 || report.priorities.length > 0) && (
        <section className="grid gap-6 sm:grid-cols-2">
          {report.strengths.length > 0 && (
            <div>
              <h2 className="text-[1.25rem]">Punti di forza</h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[0.9375rem]">
                {report.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          {report.priorities.length > 0 && (
            <div>
              <h2 className="text-[1.25rem]">Su cosa lavorare</h2>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[0.9375rem]">
                {report.priorities.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          )}
        </section>
      )}

      <section>
        <h2 className="text-[1.25rem]">Errori da correggere</h2>
        {report.errors.length === 0 ? (
          <p className="mt-3 text-[0.9375rem] text-muted">{task.kind === "read_aloud" ? "Nella lettura si valuta la pronuncia: vedi sotto le parole lette male." : "Nessun errore trovato. Il controllo automatico non trova tutti gli errori: confronta la tua risposta con il modello."}</p>
        ) : (
          <ul className="mt-4 divide-y divide-rule/70">
            {report.errors.map((e, i) => (
              <li key={`${e.turn}-${i}`} className="py-3">
                <p className="flex items-center gap-2 text-sm text-muted">
                  <span aria-hidden className={`size-2.5 rounded-full ${CATEGORY_STYLE[e.category]?.dot ?? "bg-muted"}`} />
                  {ERROR_LABEL[e.category] ?? e.category}
                  {session.turns.length > 1 && `, risposta ${e.turn + 1}`}
                </p>
                <p className="mt-1 text-[1.0625rem]">
                  <span className="line-through decoration-danger decoration-1">{e.given}</span>
                  {e.corrected && <span> → {e.corrected}</span>}
                </p>
                {e.explanation && <p className="mt-1 text-sm leading-relaxed text-muted">{e.explanation}</p>}
                {e.category === "lexical" && e.corrected && <SaveCorrectionWord source="speaking" refId={session.id} term={e.corrected} langCode={lang} />}
              </li>
            ))}
          </ul>
        )}
        {report.unclearWords.length > 0 && (
          <p className="mt-4 text-[0.9375rem]">
            Parole che il riconoscitore ha capito con difficoltà (da ripetere con attenzione): <span className="font-medium">{report.unclearWords.join(", ")}</span>
          </p>
        )}
        {report.wrongLanguageTurns.length > 0 && <p className="mt-3 text-sm text-warn">In {report.wrongLanguageTurns.length === 1 ? "una risposta" : `${report.wrongLanguageTurns.length} risposte`} il riconoscitore ha sentito un&apos;altra lingua.</p>}
      </section>

      {reading && (
        <section>
          <h2 className="text-[1.25rem]">La tua lettura, parola per parola</h2>
          <p className="mt-2 text-sm text-muted">Precisione {pct(reading.accuracy)}. Sottolineato: parola quasi giusta; rosso: capita come un&apos;altra parola; barrato: saltata; tra parentesi: aggiunta.</p>
          <p className="mt-3 text-[1.125rem] leading-[2]">
            {reading.words.map((w, i) => (
              <ReadWordView key={i} w={w} />
            ))}
          </p>
          {media && <ModelReading file={media.file} />}
        </section>
      )}

      <section>
        <h2 className="text-[1.25rem]">Misure</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-[0.9375rem] sm:grid-cols-3">
          <Measure label="Tempo di parola" value={secs(m.speakingTime)} />
          <Measure label="Parole" value={String(m.words)} />
          <Measure label="Parole al minuto" value={String(m.speechRate)} />
          {m.meanLengthOfRun > 0 && <Measure label="Parole tra due pause" value={String(m.meanLengthOfRun).replace(".", ",")} />}
          {m.meanLengthOfRun > 0 && <Measure label="Pause lunghe" value={String(m.longPauses)} />}
          {m.meanLengthOfRun > 0 && <Measure label="Esitazioni (ehm…)" value={String(m.fillers)} />}
        </dl>
      </section>

      {task.kind !== "read_aloud" && (
        <section>
          <h2 className="text-[1.25rem]">Che cosa hai detto</h2>
          <ol className="mt-3 space-y-4">
            {task.kind === "roleplay" && <Line who="Interlocutore" text={task.roleplay!.opening} lang={lang} />}
            {session.turns.map((t) => (
              <li key={t.index} className="space-y-3">
                {task.kind === "answer" && <p className="text-sm text-muted" lang={lang}>{t.prompt}</p>}
                <TurnLine turn={t} lang={lang} />
                {t.reply && <Line who="Interlocutore" text={t.reply} lang={lang} />}
              </li>
            ))}
          </ol>
        </section>
      )}

      {modelAnswer && (
        <section>
          <h2 className="text-[1.25rem]">Una risposta modello</h2>
          <p className="mt-3 max-w-prose whitespace-pre-line text-[1.0625rem] leading-relaxed" lang={lang}>
            {modelAnswer}
          </p>
          <p className="mt-2 text-sm text-muted">Non è l&apos;unica risposta possibile: confrontala con la tua e prendi le espressioni che ti mancavano.</p>
        </section>
      )}

      <Button type="button" onClick={onRestart} disabled={busy}>
        {busy ? "Avvio…" : "Ripeti il compito"}
      </Button>
    </div>
  );
}

function Measure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function ReadWordView({ w }: { w: ReadWord }) {
  const t = w.expected ?? w.heard ?? "";
  switch (w.status) {
    case "ok":
      return <span>{t} </span>;
    case "close":
    case "unclear":
      return (
        <span className="underline decoration-warn decoration-2 underline-offset-4" title={w.heard ? `Sentito: ${w.heard}` : undefined}>
          {t}{" "}
        </span>
      );
    case "substituted":
      return (
        <span className="text-danger" title={`Sentito: ${w.heard ?? ""}`}>
          {t} <span className="text-sm">({w.heard})</span>{" "}
        </span>
      );
    case "omitted":
      return <span className="text-muted line-through">{t} </span>;
    case "inserted":
      return <span className="text-sm text-muted">[{w.heard}] </span>;
  }
}

function ModelReading({ file }: { file: string }) {
  return (
    <div className="mt-4">
      <p className="text-sm text-muted">Ascolta la lettura modello e confrontala con la tua:</p>
      <audio controls preload="none" src={file} className="mt-2 w-full max-w-md" />
    </div>
  );
}
