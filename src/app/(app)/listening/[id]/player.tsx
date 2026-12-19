"use client";

/**
 * Listening player. One recording per listening, drawn as a track of speaker turns: every turn
 * can be replayed on its own, the speed changes without changing pitch, and the text of what is
 * said stays on the server until the learner asks for subtitles or the transcript (after a
 * warning, because from then on answers no longer count as listening by ear).
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { getListening, ListeningCheckResult } from "@/server/services/listening";
import { api, errorMessage } from "@/lib/client/api";
import { Exercise, ResultPanel, SpeakButton, type ExerciseEnv } from "@/components/exercise";
import { Button, CefrTag, Notice } from "@/components/ui";
import { formatClock, KIND_LABEL, LISTENING_GENRE_LABEL, PACE_LABEL, type ListeningKind } from "@/lib/listening-labels";

type Data = Awaited<ReturnType<typeof getListening>>;
type Line = { speaker: string; text: string; translation: string; start: number; end: number };

const pct = (v: number) => `${Math.round(v * 100)}%`;
/** Milliseconds since a task was shown, capped at one hour (a tab left open is not thinking time). */
const elapsedSince = (since: number) => Math.min(3_600_000, Date.now() - since);
const rateLabel = (r: number) => `${String(r).replace(".", ",")}×`;

/** One colour per voice, in a fixed order (never by rank), so a voice keeps its colour everywhere. */
const VOICE_STYLE = [
  { bar: "bg-accent", dot: "bg-accent" },
  { bar: "bg-ink/75", dot: "bg-ink/75" },
  { bar: "bg-warn", dot: "bg-warn" },
  { bar: "bg-muted", dot: "bg-muted" },
];

export function Player({ data, initialRate }: { data: Data; initialRate: number }) {
  const { listening: l, media, glossary, tasks, language } = data;
  const env: ExerciseEnv = { locale: language.locale, langCode: language.code, keyboard: language.keyboard, autoFocus: false };
  const voiceIndex = new Map(l.speakers.map((sp, i) => [sp.id, i]));
  const speakerOf = new Map(l.speakers.map((sp) => [sp.id, sp]));

  const audio = useRef<HTMLAudioElement | null>(null);
  const stopAt = useRef<number | null>(null);
  const [rate, setRate] = useState(initialRate);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [plays, setPlays] = useState(data.progress.plays);

  const [revealed, setRevealed] = useState(data.progress.transcriptRevealed);
  const [lines, setLines] = useState<Line[] | null>(null);
  const [confirming, setConfirming] = useState<"subs" | "transcript" | null>(null);
  const [showSubs, setShowSubs] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showTr, setShowTr] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = media.segments.findIndex((s) => time >= s.start && time < s.end);

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    a.preservesPitch = true;
    a.playbackRate = rate;
  }, [rate]);

  // A smooth playhead while playing; `timeupdate` alone fires only every ~250 ms.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      const a = audio.current;
      if (a) {
        const ms = a.currentTime * 1000;
        if (stopAt.current !== null && ms >= stopAt.current) {
          a.pause();
          stopAt.current = null;
        }
        setTime(ms);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const countPlay = useCallback(() => {
    setPlays((p) => p + 1);
    api(`/listenings/${encodeURIComponent(l.id)}/play`, { method: "POST", body: { rate } }).catch(() => {
      // Counting plays is a statistic: a failed request must not interrupt listening.
    });
  }, [l.id, rate]);

  function start(fromMs: number | null, untilMs: number | null, count: boolean) {
    const a = audio.current;
    if (!a) return;
    if (fromMs !== null) a.currentTime = fromMs / 1000;
    stopAt.current = untilMs;
    a.preservesPitch = true;
    a.playbackRate = rate;
    if (count) countPlay();
    void a.play().catch((e: unknown) => setError(e instanceof Error && e.name === "NotAllowedError" ? "Il browser ha bloccato la riproduzione: premi di nuovo Ascolta." : "Impossibile riprodurre l'audio."));
  }

  function toggle() {
    const a = audio.current;
    if (!a) return;
    if (!a.paused) return a.pause();
    const fromStart = a.ended || a.currentTime < 0.3 || a.currentTime * 1000 >= media.durationMs - 300;
    start(fromStart ? 0 : null, null, fromStart);
  }

  function back(ms: number) {
    const a = audio.current;
    if (!a) return;
    a.currentTime = Math.max(0, a.currentTime - ms / 1000);
    setTime(a.currentTime * 1000);
  }

  function playSegment(i: number) {
    const seg = media.segments[i];
    if (!seg) return;
    start(seg.start, seg.end, true);
  }

  async function reveal(what: "subs" | "transcript") {
    setConfirming(null);
    setError(null);
    try {
      const r = lines ? { lines } : await api<{ lines: Line[] }>(`/listenings/${encodeURIComponent(l.id)}/transcript`, { method: "POST" });
      setLines(r.lines);
      setRevealed(true);
      if (what === "subs") setShowSubs(true);
      else setShowTranscript(true);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function ask(what: "subs" | "transcript") {
    if (what === "subs" && showSubs) return setShowSubs(false);
    if (what === "transcript" && showTranscript) return setShowTranscript(false);
    if (revealed) void reveal(what);
    else setConfirming(what);
  }

  // The turn being heard or, between turns and after pausing, the last one that started.
  const lastStarted = media.segments.findLastIndex((s) => s.start <= time);
  const replayIndex = current >= 0 ? current : lastStarted >= 0 ? lastStarted : null;
  const sub = showSubs && lines && current >= 0 ? lines[current] : null;
  const source = l.source;

  return (
    <div className="max-w-[46rem]">
      <Link href="/listening" className="text-sm text-muted hover:text-ink">
        Listening Lab
      </Link>

      <header className="mt-4 mb-6">
        <p className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          <CefrTag level={l.cefr} />
          <span>
            {LISTENING_GENRE_LABEL[l.genre as keyof typeof LISTENING_GENRE_LABEL] ?? l.genre}, {formatClock(media.durationMs)}, {PACE_LABEL[l.pace as keyof typeof PACE_LABEL] ?? l.pace}
          </span>
        </p>
        <h1 lang={l.languageCode} className="lang text-[2.1rem] leading-tight font-semibold tracking-tight">
          {l.title}
        </h1>
        <p className="mt-2 text-[0.9375rem] text-muted">{l.subtitle}</p>
      </header>

      <section aria-labelledby="before-title" className="mb-8">
        <h2 id="before-title" className="sr-only">
          Prima di ascoltare
        </h2>
        <p className="text-[1.0625rem] leading-relaxed">{l.situation}</p>
        <ul className="mt-3 flex flex-col gap-1 text-[0.9375rem] leading-relaxed text-muted">
          {l.objectives.comprehension.map((o) => (
            <li key={o}>Obiettivo: {o}</li>
          ))}
          {l.objectives.language.map((o) => (
            <li key={o}>Lingua: {o}</li>
          ))}
        </ul>
      </section>

      {/* ───────── player ───────── */}
      <section aria-label="Lettore audio" className="rounded-xl border border-rule bg-surface px-4 py-5 sm:px-6">
        {/* The element is hidden: the controls below drive it. */}
        <audio
          ref={audio}
          src={media.file}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => {
            setPlaying(false);
            if (audio.current) setTime(audio.current.currentTime * 1000);
          }}
          onEnded={() => {
            setPlaying(false);
            stopAt.current = null;
          }}
          onError={() => setError("Il file audio non è disponibile. Ricarica la pagina; se il problema resta, l'audio di questo ascolto non è stato pubblicato.")}
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pausa" : "Ascolta"}
            className="inline-flex h-12 min-w-28 items-center justify-center gap-2 rounded-full bg-ink px-5 text-paper hover:opacity-90"
          >
            {playing ? (
              <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" />
              </svg>
            ) : (
              <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M4 2.5v11l9-5.5z" />
              </svg>
            )}
            <span className="text-[0.9375rem] font-medium">{playing ? "Pausa" : "Ascolta"}</span>
          </button>
          <Button type="button" variant="secondary" onClick={() => back(5000)} aria-label="Indietro di 5 secondi">
            −5 s
          </Button>
          <Button type="button" variant="secondary" disabled={replayIndex === null} onClick={() => replayIndex !== null && playSegment(replayIndex)}>
            Ripeti la battuta
          </Button>
          <span className="ml-auto text-sm text-muted tabular-nums" aria-live="off">
            {formatClock(time)} / {formatClock(media.durationMs)}
          </span>
        </div>

        <TurnTrack segments={media.segments} duration={media.durationMs} time={time} current={current} voiceIndex={voiceIndex} speakerName={(id) => speakerOf.get(id)?.name ?? id} onSegment={playSegment} />

        <div className="mt-2 min-h-[3.5rem]" aria-live="polite">
          {sub && (
            <p className="text-[1.0625rem] leading-snug">
              <span className="mr-2 text-sm text-muted">{speakerOf.get(sub.speaker)?.name}</span>
              <span lang={l.languageCode} className="lang">
                {sub.text}
              </span>
            </p>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-rule pt-4">
          <fieldset className="flex flex-wrap items-center gap-1.5">
            <legend className="mr-2 float-left text-sm text-muted">Velocità</legend>
            {data.rates.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={rate === r}
                onClick={() => setRate(r)}
                className={`h-8 min-w-12 rounded-md border px-2 text-sm tabular-nums ${rate === r ? "border-ink bg-ink text-paper" : "border-rule bg-surface hover:bg-surface-2"}`}
              >
                {rateLabel(r)}
              </button>
            ))}
          </fieldset>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <Button type="button" variant="ghost" aria-pressed={showSubs} onClick={() => ask("subs")}>
              {showSubs ? "Nascondi sottotitoli" : "Sottotitoli"}
            </Button>
            <Button type="button" variant="ghost" aria-pressed={showTranscript} onClick={() => ask("transcript")}>
              {showTranscript ? "Nascondi trascrizione" : "Trascrizione"}
            </Button>
          </div>
        </div>

        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {l.speakers.map((sp) => (
            <li key={sp.id} className="flex items-center gap-2">
              <span aria-hidden className={`inline-block h-2.5 w-2.5 rounded-full ${VOICE_STYLE[(voiceIndex.get(sp.id) ?? 0) % VOICE_STYLE.length]!.dot}`} />
              <span>
                <span className="font-medium">{sp.name}</span>
                <span className="text-muted">
                  {sp.role ? `, ${sp.role}` : ""}, {sp.accent}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">
          Ascolti: {plays}. {plays === 0 ? "Ascolta tutta la registrazione almeno una volta prima di rispondere." : ""}
        </p>
      </section>

      {confirming && (
        <div className="mt-4">
          <Notice tone="warn" title={confirming === "subs" ? "Attivare i sottotitoli?" : "Mostrare la trascrizione?"}>
            <p>Puoi usarli per studiare, ma da questo momento le risposte a questo ascolto non aggiornano più il tuo profilo di ascolto: ricevi comunque correzioni e spiegazioni complete. Le risposte già date restano valide.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={() => void reveal(confirming)}>
                {confirming === "subs" ? "Attiva i sottotitoli" : "Mostra la trascrizione"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setConfirming(null)}>
                Continua senza testo
              </Button>
            </div>
          </Notice>
        </div>
      )}
      {error && (
        <div className="mt-4">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}

      {showTranscript && lines && (
        <section aria-labelledby="tr-title" className="animate-reveal mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-rule pb-2">
            <h2 id="tr-title" className="text-base font-semibold">
              Trascrizione
            </h2>
            <button type="button" onClick={() => setShowTr((v) => !v)} className="text-sm text-muted underline underline-offset-4 hover:text-ink">
              {showTr ? "Nascondi le traduzioni" : "Mostra le traduzioni"}
            </button>
          </div>
          <ol className="mt-3 flex flex-col">
            {lines.map((line, i) => (
              <li key={i} className={`grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 rounded-md px-2 py-3 ${i === current ? "bg-accent-soft" : ""}`}>
                <button type="button" onClick={() => playSegment(i)} aria-label={`Ascolta la battuta ${i + 1}`} className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-rule hover:bg-surface-2">
                  <svg aria-hidden width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M4 2.5v11l9-5.5z" />
                  </svg>
                </button>
                <div className="min-w-0">
                  <p className="text-sm text-muted">{speakerOf.get(line.speaker)?.name}</p>
                  <p lang={l.languageCode} className="lang text-[1.0625rem] leading-relaxed">
                    {line.text}
                  </p>
                  {showTr && <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted">{line.translation}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <Glossary glossary={glossary} lang={l.languageCode} locale={language.locale} />

      <Tasks tasks={tasks} listeningId={l.id} env={env} initial={data.progress} revealed={revealed} />

      <footer className="mt-14 border-t border-rule pt-5 text-sm leading-relaxed text-muted">
        <p>
          {sourceLine(source)}. Voci sintetiche neurali, non registrazioni di parlanti reali: la pronuncia è curata ma l&apos;intonazione resta meno varia di quella naturale.
          {media.check ? ` Ogni battuta è stata verificata con un riconoscitore vocale automatico, che ritrova il ${pct(1 - media.check.wer)} delle parole del copione.` : ""}
        </p>
        <ul className="mt-2">
          {l.speakers.map((sp) => (
            <li key={sp.id}>
              {sp.name}: {sp.credit}
            </li>
          ))}
        </ul>
      </footer>
    </div>
  );
}

function TurnTrack({
  segments,
  duration,
  time,
  current,
  voiceIndex,
  speakerName,
  onSegment,
}: {
  segments: Data["media"]["segments"];
  duration: number;
  time: number;
  current: number;
  voiceIndex: Map<string, number>;
  speakerName: (id: string) => string;
  onSegment: (i: number) => void;
}) {
  const at = (ms: number) => `${(ms / duration) * 100}%`;
  return (
    <div className="relative mt-6 h-14" role="group" aria-label="Battute della registrazione: scegline una per riascoltarla">
      {segments.map((s, i) => {
        const style = VOICE_STYLE[(voiceIndex.get(s.speaker) ?? 0) % VOICE_STYLE.length]!;
        const active = i === current;
        // Alternate voices sit on two rows, so the turn-taking of a dialogue is visible at a glance.
        const row = (voiceIndex.get(s.speaker) ?? 0) % 2;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSegment(i)}
            aria-label={`Battuta ${i + 1}, ${speakerName(s.speaker)}, da ${formatClock(s.start)} a ${formatClock(s.end)}: riascolta`}
            className="group absolute h-6 py-1.5 focus-visible:outline-2"
            style={{ left: at(s.start), width: `max(6px, calc(${at(s.end - s.start)} - 2px))`, top: row === 0 ? 4 : 28 }}
          >
            <span className={`block h-full rounded-[4px] transition-opacity ${style.bar} ${active ? "opacity-100" : "opacity-45 group-hover:opacity-80"}`} />
          </button>
        );
      })}
      <div aria-hidden className="pointer-events-none absolute top-0 bottom-0 w-0.5 rounded bg-ink" style={{ left: at(Math.min(time, duration)) }} />
    </div>
  );
}

function Glossary({ glossary, lang, locale }: { glossary: Data["glossary"]; lang: string; locale: string }) {
  const [saved, setSaved] = useState<Set<string>>(() => new Set(glossary.filter((g) => g.saved).map((g) => g.vocabId)));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (glossary.length === 0) return null;

  async function add(vocabId: string) {
    setBusy(vocabId);
    setError(null);
    try {
      await api("/srs/cards", { method: "POST", body: { vocabId } });
      setSaved((prev) => new Set(prev).add(vocabId));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="gl-title" className="mt-10">
      <h2 id="gl-title" className="border-b border-rule pb-2 text-base font-semibold">
        Parole da riconoscere
      </h2>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">Le parole chiave dell&apos;ascolto. Guardale prima, se vuoi, poi ascolta e prova a riconoscerle nel parlato.</p>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      <ul className="mt-3 divide-y divide-rule/70">
        {glossary.map((g) => (
          <li key={g.vocabId} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <div className="min-w-0 flex-1">
              <p>
                <span lang={lang} className="lang text-[1.125rem] font-semibold">
                  {g.term}
                </span>
                {g.gender && <span className="ml-2 text-sm text-muted">{g.gender}</span>}
                {g.ipa && <span className="ml-2 text-sm text-muted">/{g.ipa}/</span>}
              </p>
              <p className="text-[0.9375rem] text-muted">{g.translation}</p>
            </div>
            <SpeakButton text={g.term} locale={locale} label="Pronuncia" />
            <Button type="button" variant={saved.has(g.vocabId) ? "ghost" : "secondary"} disabled={saved.has(g.vocabId) || busy === g.vocabId} onClick={() => void add(g.vocabId)}>
              {saved.has(g.vocabId) ? "Nel tuo ripasso" : busy === g.vocabId ? "Aggiunta…" : "Aggiungi al ripasso"}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tasks({ tasks, listeningId, env, initial, revealed }: { tasks: Data["tasks"]; listeningId: string; env: ExerciseEnv; initial: Data["progress"]; revealed: boolean }) {
  const [results, setResults] = useState<Record<string, ListeningCheckResult>>({});
  const [rounds, setRounds] = useState<Record<string, number>>({});
  const [completion, setCompletion] = useState<ListeningCheckResult["completion"]>(
    initial.firstScore !== null && initial.bestScore !== null ? { firstScore: initial.firstScore, bestScore: initial.bestScore, unaided: initial.unaided ?? true, byKind: {} } : null,
  );
  const [error, setError] = useState<string | null>(null);
  const shownAt = useRef<Record<string, number>>({});

  async function check(taskId: string, answer: unknown) {
    setError(null);
    const since = shownAt.current[taskId];
    try {
      const r = await api<ListeningCheckResult>(`/listenings/${encodeURIComponent(listeningId)}/check`, {
        method: "POST",
        body: { taskId, answer, ...(since ? { responseMs: elapsedSince(since) } : {}) },
      });
      setResults((prev) => ({ ...prev, [taskId]: r }));
      if (r.completion) setCompletion(r.completion);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function retry(taskId: string) {
    setResults(({ [taskId]: _drop, ...rest }) => rest);
    setRounds((prev) => ({ ...prev, [taskId]: (prev[taskId] ?? 0) + 1 }));
    shownAt.current[taskId] = Date.now();
  }

  useEffect(() => {
    const now = Date.now();
    for (const t of tasks) shownAt.current[t.id] ??= now;
  }, [tasks]);

  const byKind = completion ? (Object.entries(completion.byKind) as [ListeningKind, number][]) : [];

  return (
    <section className="mt-14 border-t border-rule pt-8" aria-labelledby="tasks-title">
      <h2 id="tasks-title" className="font-serif text-[1.5rem] font-semibold">
        Attività di ascolto
      </h2>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
        Conta solo la prima risposta a ciascuna attività, data senza sottotitoli né trascrizione: aggiorna il tuo profilo di ascolto e gli errori ricorrenti. Puoi riascoltare quanto vuoi, anche a velocità ridotta.
        {revealed ? " Hai già visto il testo di questo ascolto: le nuove risposte ricevono la correzione ma non cambiano il profilo." : ""}
      </p>
      {error && (
        <div className="mt-4">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}
      <ol className="mt-8 flex flex-col gap-12">
        {tasks.map((t, i) => {
          const result = results[t.id] ?? null;
          return (
            <li key={t.id}>
              <p className="mb-2 text-sm text-muted">
                {i + 1} di {tasks.length}, {KIND_LABEL[t.kind]}
                {t.answered && !result ? ". Già risposta: un nuovo tentativo è solo esercizio" : ""}
              </p>
              <Exercise key={`${t.id}-${rounds[t.id] ?? 0}`} ex={t.view} env={env} result={result} onCheck={(a) => check(t.id, a)} />
              {result && (
                <div className="mt-5 flex flex-col gap-3">
                  <ResultPanel result={result} env={env} />
                  <p className="text-sm text-muted">
                    {result.counted
                      ? result.xp > 0
                        ? `Primo tentativo: +${result.xp} XP, registrato nel profilo di ascolto.`
                        : "Primo tentativo: registrato nel profilo di ascolto."
                      : result.firstTry
                        ? "Risposta data dopo aver visto il testo: corretta e spiegata, ma il profilo di ascolto non cambia."
                        : "Tentativo di esercizio: il profilo non cambia."}
                  </p>
                  {result.verdict !== "correct" && (
                    <div>
                      <Button type="button" variant="secondary" onClick={() => retry(t.id)}>
                        Riprova
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {completion && (
        <div className="animate-reveal mt-12 rounded-lg bg-accent-soft px-5 py-4">
          <p className="text-lg font-semibold">
            Comprensione al primo ascolto: {pct(completion.firstScore)}
            {completion.unaided ? "" : ", con il testo visibile"}
          </p>
          {byKind.length > 0 && (
            <ul className="mt-2 grid gap-x-6 gap-y-1 text-[0.9375rem] sm:grid-cols-2">
              {byKind.map(([k, v]) => (
                <li key={k} className="flex justify-between gap-3">
                  <span>{KIND_LABEL[k]}</span>
                  <span className="tabular-nums">{pct(v)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[0.9375rem] leading-relaxed">
            {completion.bestScore > completion.firstScore ? `Con i tentativi successivi hai raggiunto il ${pct(completion.bestScore)}. ` : ""}
            {completion.firstScore >= 0.75 && completion.unaided
              ? "Questo livello di ascolto è alla tua portata: prova il prossimo ascolto o riascolta questo a velocità superiore."
              : "Riascolta le battute delle risposte sbagliate, poi apri la trascrizione per verificare ciò che non hai sentito. Torna su questo ascolto fra qualche giorno."}
          </p>
          <Link href="/listening" className="mt-3 inline-block text-sm font-medium underline underline-offset-4">
            Torna agli ascolti
          </Link>
        </div>
      )}
    </section>
  );
}

type ListeningSource = Extract<Data, { listening: unknown }>["listening"]["source"];

/** One line of credits: course original, public-domain work, or licensed text. */
function sourceLine(source: ListeningSource): string {
  if (source.kind === "original") return "Testo originale scritto per il corso";
  if (source.kind === "public_domain") return `Testo: ${source.author}, «${source.work}» (${source.year}), di pubblico dominio`;
  return `Testo: ${source.author}, «${source.work}», licenza ${source.license}`;
}
