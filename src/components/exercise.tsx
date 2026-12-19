"use client";

/**
 * Renders one exercise of any type and collects the learner's answer.
 * Grading always happens on the server; this component only shows the result it returns.
 */
import { useBrowserValue } from "@/lib/client/hooks";
import { VoiceConsentGate } from "@/components/voice-consent";
import { useEffect, useRef, useState } from "react";
import type { PublicExercise } from "@/server/engine/public-view";
import type { WordDiff } from "@/lib/text";
import { listen, speak, sttSupported, ttsSupported, type Recognition } from "@/lib/client/speech";
import { Button, ERROR_LABEL } from "@/components/ui";

export interface CheckOutcome {
  verdict: "correct" | "almost" | "incorrect" | "skipped";
  score: number;
  errorType: string | null;
  feedback: string | null;
  explanation: string;
  expected: string;
  diff?: WordDiff[];
  pairResults?: boolean[];
  expectedIsNative?: boolean;
  optionResults?: { correct: number[]; missed: number[]; wrong: number[] };
  dictation?: {
    total: number;
    correct: number;
    accent: { given: string; expected: string }[];
    spelling: { given: string; expected: string }[];
    misheard: { given: string; expected: string }[];
    missing: string[];
    extra: string[];
  };
}

export interface ExerciseEnv {
  locale: string;
  langCode: string;
  keyboard: string[][];
  /** Focus the answer field when it appears (default). Off on pages that show many exercises at once. */
  autoFocus?: boolean;
}

/* ───────── audio ───────── */

export function SpeakButton({ text, locale, rate = 1, label = "Ascolta", className = "" }: { text: string; locale: string; rate?: number; label?: string; className?: string }) {
  const supported = useBrowserValue(ttsSupported, true);
  const [playing, setPlaying] = useState(false);
  if (!supported) return null;
  return (
    <button
      type="button"
      aria-label={`${label}: ${text}`}
      onClick={async () => {
        setPlaying(true);
        await speak(text, locale, rate);
        setPlaying(false);
      }}
      className={`inline-flex h-8 items-center gap-1.5 rounded-md border border-rule bg-surface px-2.5 text-sm text-ink hover:bg-surface-2 ${playing ? "border-accent" : ""} ${className}`}
    >
      <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M2 6h3l4-3v10L5 10H2z" />
        <path d="M11 5.5a3.5 3.5 0 0 1 0 5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </svg>
      {label}
    </button>
  );
}

/**
 * Plays one stretch of a recorded audio file (a line of a listening), at the chosen rate.
 * Used by dictations of the Listening Lab, whose text is never sent to the browser.
 */
export function ClipButton({ clip, rate = 1, label }: { clip: { src: string; start: number; end: number }; rate?: number; label: string }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => ref.current?.pause(), []);
  function play() {
    const a = (ref.current ??= new Audio(clip.src));
    a.preservesPitch = true;
    a.playbackRate = rate;
    a.currentTime = clip.start / 1000;
    const stopAt = clip.end / 1000;
    const onTime = () => {
      if (a.currentTime >= stopAt) {
        a.pause();
        a.removeEventListener("timeupdate", onTime);
        setPlaying(false);
      }
    };
    a.addEventListener("timeupdate", onTime);
    setPlaying(true);
    void a.play().catch(() => setPlaying(false));
  }
  return (
    <button
      type="button"
      onClick={play}
      className={`inline-flex h-9 items-center gap-1.5 rounded-md border bg-surface px-3 text-sm text-ink hover:bg-surface-2 ${playing ? "border-accent" : "border-rule"}`}
    >
      <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M4 2.5v11l9-5.5z" />
      </svg>
      {label}
    </button>
  );
}

/* ───────── on-screen keyboard ───────── */

export function insertAt(el: HTMLInputElement | HTMLTextAreaElement | null, value: string, ch: string, set: (v: string) => void) {
  if (!el) return set(value + ch);
  const start = el.selectionStart ?? value.length;
  const end = el.selectionEnd ?? value.length;
  const next = value.slice(0, start) + ch + value.slice(end);
  set(next);
  requestAnimationFrame(() => {
    el.focus();
    el.setSelectionRange(start + ch.length, start + ch.length);
  });
}

export function Keyboard({ rows, onKey, disabled }: { rows: string[][]; onKey: (ch: string) => void; disabled: boolean }) {
  const [upper, setUpper] = useState(false);
  if (rows.length === 0) return null;
  return (
    <div className="mt-3 rounded-md bg-surface-2 p-2" aria-label="Tastiera dei caratteri speciali">
      {rows.map((row, i) => (
        <div key={i} className="flex flex-wrap justify-center gap-1 py-0.5">
          {row.map((ch) => {
            const c = upper ? ch.toLocaleUpperCase() : ch;
            return (
              <button
                key={ch}
                type="button"
                disabled={disabled}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onKey(c)}
                className="lang h-9 min-w-9 rounded border border-rule bg-surface px-2 text-lg hover:border-accent disabled:opacity-50"
              >
                {c}
              </button>
            );
          })}
        </div>
      ))}
      <div className="flex justify-center pt-1">
        <button type="button" onClick={() => setUpper((u) => !u)} aria-pressed={upper} className="h-8 rounded px-3 text-xs text-muted hover:text-ink">
          {upper ? "minuscole" : "Maiuscole"}
        </button>
      </div>
    </div>
  );
}

function TextAnswer({
  value,
  onChange,
  disabled,
  env,
  multiline,
  placeholder,
  onEnter,
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  env: ExerciseEnv;
  multiline?: boolean;
  placeholder?: string;
  onEnter?: () => void;
  ariaLabel: string;
}) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!disabled && env.autoFocus !== false) ref.current?.focus();
  }, [disabled, env.autoFocus]);
  const cls = "lang w-full rounded-md border border-rule bg-surface px-3 text-[1.25rem] text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none disabled:opacity-80";
  const common = {
    ref,
    value,
    disabled,
    lang: env.langCode,
    "aria-label": ariaLabel,
    placeholder,
    autoComplete: "off",
    autoCorrect: "off",
    autoCapitalize: "off",
    spellCheck: false,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey && onEnter) {
        e.preventDefault();
        onEnter();
      }
    },
  };
  return (
    <div>
      {multiline ? <textarea {...common} rows={3} className={`${cls} py-2.5 leading-snug`} /> : <input {...common} className={`${cls} h-13`} />}
      <Keyboard rows={env.keyboard} disabled={disabled} onKey={(ch) => insertAt(ref.current, value, ch, onChange)} />
    </div>
  );
}

/* ───────── per-type renderers ───────── */

type Draft = { answer: unknown; ready: boolean };

function ChoiceEx({ ex, env, locked, onDraft, result }: { ex: Extract<PublicExercise, { type: "choice" }>; env: ExerciseEnv; locked: boolean; onDraft: (d: Draft) => void; result: CheckOutcome | null }) {
  const [sel, setSel] = useState<number | null>(null);
  return (
    <div>
      {ex.passage && (
        <blockquote lang={env.langCode} className="lang mb-5 border-l-2 border-rule pl-4 text-[1.15rem] leading-relaxed">
          {ex.passage}
        </blockquote>
      )}
      {ex.audio && (
        <div className="mb-5 flex gap-2">
          <SpeakButton text={ex.audio} locale={env.locale} label="Ascolta" />
          <SpeakButton text={ex.audio} locale={env.locale} rate={0.7} label="Più lento" />
        </div>
      )}
      {ex.prompt && (
        <p lang={ex.promptIsNative ? "it" : env.langCode} className={`mb-5 ${ex.promptIsNative ? "text-lg" : "lang text-[1.6rem] leading-snug"}`}>
          {ex.prompt}
        </p>
      )}
      <div role="radiogroup" aria-label="Opzioni" className="grid gap-2 sm:grid-cols-2">
        {ex.options.map((o) => {
          const picked = sel === o.id;
          const state = result && picked ? (result.verdict === "correct" ? "border-accent bg-accent-soft" : "border-danger bg-danger-soft") : picked ? "border-accent" : "border-rule";
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={picked}
              disabled={locked}
              onClick={() => {
                setSel(o.id);
                onDraft({ answer: { index: o.id }, ready: true });
              }}
              lang={ex.optionsNative ? undefined : env.langCode}
              className={`min-h-13 rounded-md border bg-surface px-4 py-2.5 text-left hover:border-accent disabled:cursor-default ${ex.optionsNative ? "text-base" : "lang text-[1.1rem]"} ${state}`}
            >
              {o.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SelectEx({ ex, env, locked, onDraft, result }: { ex: Extract<PublicExercise, { type: "select" }>; env: ExerciseEnv; locked: boolean; onDraft: (d: Draft) => void; result: CheckOutcome | null }) {
  const [sel, setSel] = useState<number[]>([]);
  const r = result?.optionResults;
  return (
    <div>
      {ex.prompt && (
        <p lang={ex.promptIsNative ? "it" : env.langCode} className={`mb-5 ${ex.promptIsNative ? "text-lg" : "lang text-[1.4rem] leading-snug"}`}>
          {ex.prompt}
        </p>
      )}
      <div role="group" aria-label="Opzioni: puoi sceglierne più di una" className="flex flex-wrap gap-2">
        {ex.options.map((o) => {
          const picked = sel.includes(o.id);
          const state = r
            ? r.correct.includes(o.id)
              ? "border-accent bg-accent-soft"
              : r.wrong.includes(o.id)
                ? "border-danger bg-danger-soft line-through"
                : r.missed.includes(o.id)
                  ? "border-dashed border-accent"
                  : "border-rule opacity-60"
            : picked
              ? "border-accent bg-accent-soft"
              : "border-rule";
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={picked}
              disabled={locked}
              title={r?.missed.includes(o.id) ? "Era nell'audio: non l'hai selezionata" : undefined}
              onClick={() => {
                const next = picked ? sel.filter((x) => x !== o.id) : [...sel, o.id];
                setSel(next);
                onDraft({ answer: { indices: next }, ready: next.length > 0 });
              }}
              lang={ex.optionsNative ? undefined : env.langCode}
              className={`min-h-11 rounded-md border bg-surface px-3.5 py-2 hover:border-accent disabled:cursor-default ${ex.optionsNative ? "text-base" : "lang text-[1.1rem]"} ${state}`}
            >
              {o.text}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-muted">
        {r ? "Bordo tratteggiato: parola presente che non hai selezionato. Barrata: parola selezionata che non c'era." : "Puoi selezionare più opzioni. Ogni scelta sbagliata annulla una giusta."}
      </p>
    </div>
  );
}

function ClozeEx({ ex, env, locked, onDraft, submit }: { ex: Extract<PublicExercise, { type: "cloze" }>; env: ExerciseEnv; locked: boolean; onDraft: (d: Draft) => void; submit: () => void }) {
  const [v, setV] = useState("");
  return (
    <div>
      <p lang={env.langCode} className="lang mb-4 text-[1.6rem] leading-snug">
        {ex.before}
        <span className="mx-1 inline-block min-w-16 border-b-2 border-accent px-1 text-accent">{v || " "}</span>
        {ex.after}
      </p>
      {ex.translation && <p className="mb-4 text-muted">{ex.translation}</p>}
      {ex.hint && <p className="mb-4 text-sm text-muted">Suggerimento: {ex.hint}</p>}
      <TextAnswer
        ariaLabel="Parola mancante"
        value={v}
        disabled={locked}
        env={env}
        onEnter={submit}
        onChange={(x) => {
          setV(x);
          onDraft({ answer: { text: x }, ready: x.trim().length > 0 });
        }}
      />
    </div>
  );
}

function TranslateEx({ ex, env, locked, onDraft, submit }: { ex: Extract<PublicExercise, { type: "translate" }>; env: ExerciseEnv; locked: boolean; onDraft: (d: Draft) => void; submit: () => void }) {
  const [v, setV] = useState("");
  return (
    <div>
      <p className="mb-5 text-[1.35rem] leading-snug">{ex.source}</p>
      <TextAnswer
        ariaLabel="La tua traduzione"
        multiline
        value={v}
        disabled={locked}
        env={env}
        onEnter={submit}
        placeholder="Scrivi la traduzione…"
        onChange={(x) => {
          setV(x);
          onDraft({ answer: { text: x }, ready: x.trim().length > 0 });
        }}
      />
    </div>
  );
}

function OrderEx({ ex, env, locked, onDraft }: { ex: Extract<PublicExercise, { type: "order" }>; env: ExerciseEnv; locked: boolean; onDraft: (d: Draft) => void }) {
  const [picked, setPicked] = useState<number[]>([]);
  const update = (next: number[]) => {
    setPicked(next);
    onDraft({ answer: { tokens: next.map((id) => ex.tokens.find((t) => t.id === id)!.text) }, ready: next.length > 0 });
  };
  const tokenCls = "lang h-11 rounded-md border px-3 text-[1.15rem]";
  return (
    <div>
      <p className="mb-4 text-muted">{ex.translation}</p>
      <div lang={env.langCode} aria-label="La tua frase" className="mb-4 flex min-h-16 flex-wrap items-center gap-2 rounded-md border-b-2 border-rule pb-3">
        {picked.length === 0 && <span className="text-sm text-muted">Tocca le parole nell&apos;ordine giusto.</span>}
        {picked.map((id, i) => (
          <button key={`${id}-${i}`} type="button" disabled={locked} onClick={() => update(picked.filter((_, j) => j !== i))} className={`${tokenCls} border-accent bg-accent-soft`}>
            {ex.tokens.find((t) => t.id === id)!.text}
          </button>
        ))}
      </div>
      <div lang={env.langCode} className="flex flex-wrap gap-2" aria-label="Parole disponibili">
        {ex.tokens.map((t) => {
          const used = picked.includes(t.id);
          return (
            <button key={t.id} type="button" disabled={locked || used} onClick={() => update([...picked, t.id])} className={`${tokenCls} border-rule bg-surface hover:border-accent disabled:opacity-30`}>
              {t.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MatchEx({ ex, env, locked, onDraft, result }: { ex: Extract<PublicExercise, { type: "match" }>; env: ExerciseEnv; locked: boolean; onDraft: (d: Draft) => void; result: CheckOutcome | null }) {
  const [left, setLeft] = useState<number | null>(null);
  const [pairs, setPairs] = useState<Map<number, number>>(new Map());
  const update = (next: Map<number, number>) => {
    setPairs(next);
    onDraft({ answer: { pairs: [...next] }, ready: next.size === ex.left.length });
  };
  const rightUsedBy = (rid: number) => [...pairs].find(([, r]) => r === rid)?.[0];
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6">
      <ul className="flex flex-col gap-2" aria-label="Colonna sinistra">
        {ex.left.map((l, i) => {
          const paired = pairs.has(l.id);
          const ok = result?.pairResults?.[i];
          return (
            <li key={l.id}>
              <button
                type="button"
                disabled={locked}
                aria-pressed={left === l.id}
                onClick={() => {
                  if (paired) {
                    const next = new Map(pairs);
                    next.delete(l.id);
                    update(next);
                  }
                  setLeft(l.id);
                }}
                lang={env.langCode}
                className={`lang flex min-h-12 w-full items-center justify-between gap-2 rounded-md border bg-surface px-3 text-left text-[1.1rem] ${left === l.id ? "border-accent ring-1 ring-accent" : "border-rule"} ${result ? (ok ? "bg-accent-soft" : "bg-danger-soft") : ""}`}
              >
                {l.text}
                {paired && <span className="font-sans text-xs text-muted">{[...pairs.keys()].indexOf(l.id) + 1}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <ul className="flex flex-col gap-2" aria-label="Colonna destra">
        {ex.right.map((r) => {
          const by = rightUsedBy(r.id);
          return (
            <li key={r.id}>
              <button
                type="button"
                disabled={locked || left === null}
                onClick={() => {
                  if (left === null) return;
                  const next = new Map(pairs);
                  for (const [k, v] of next) if (v === r.id) next.delete(k);
                  next.set(left, r.id);
                  setLeft(null);
                  update(next);
                }}
                className={`flex min-h-12 w-full items-center justify-between gap-2 rounded-md border bg-surface px-3 text-left ${by !== undefined ? "border-accent" : "border-rule"} disabled:cursor-default`}
              >
                {r.text}
                {by !== undefined && <span className="text-xs text-muted">{[...pairs.keys()].indexOf(by) + 1}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="col-span-2 text-sm text-muted">{left === null ? "Scegli un elemento a sinistra, poi il suo corrispondente a destra." : "Ora scegli il corrispondente a destra."}</p>
    </div>
  );
}

function DictationEx({ ex, env, locked, onDraft, submit }: { ex: Extract<PublicExercise, { type: "dictation" }>; env: ExerciseEnv; locked: boolean; onDraft: (d: Draft) => void; submit: () => void }) {
  const [v, setV] = useState("");
  const tts = useBrowserValue(ttsSupported, true);
  return (
    <div>
      {ex.clip ? (
        <div className="mb-5 flex gap-2">
          <ClipButton clip={ex.clip} label="Ascolta la frase" />
          <ClipButton clip={ex.clip} rate={0.75} label="Più lenta" />
        </div>
      ) : tts ? (
        <div className="mb-5 flex gap-2">
          <SpeakButton text={ex.audio} locale={env.locale} label="Ascolta" />
          <SpeakButton text={ex.audio} locale={env.locale} rate={0.65} label="Più lento" />
        </div>
      ) : (
        <p className="mb-5 text-sm text-warn">Questo browser non ha la sintesi vocale: il dettato non può essere ascoltato. Puoi saltarlo.</p>
      )}
      {ex.translation && <p className="mb-4 text-muted">{ex.translation}</p>}
      <TextAnswer
        ariaLabel="Scrivi ciò che senti"
        value={v}
        disabled={locked}
        env={env}
        onEnter={submit}
        placeholder="Scrivi ciò che senti…"
        onChange={(x) => {
          setV(x);
          onDraft({ answer: { text: x }, ready: x.trim().length > 0 });
        }}
      />
    </div>
  );
}

function SpeakEx({ ex, env, locked, onDraft }: { ex: Extract<PublicExercise, { type: "speak" }>; env: ExerciseEnv; locked: boolean; onDraft: (d: Draft) => void }) {
  const stt = useBrowserValue<boolean | null>(sttSupported, null);
  const [rec, setRec] = useState<Recognition | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  function start() {
    setErr(null);
    const r = listen(env.locale, {
      onResult: (t, c) => {
        setTranscript(t);
        onDraft({ answer: { transcript: t, confidence: c || undefined }, ready: true });
      },
      onError: (m) => setErr(m),
      onEnd: () => setRec(null),
    });
    setRec(r);
  }

  return (
    <div>
      <p lang={env.langCode} className="lang text-[1.9rem] leading-snug">
        {ex.text}
      </p>
      {ex.reading && <p className="mt-1 text-muted">{ex.reading}</p>}
      <p className="mt-2 text-muted">{ex.translation}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <SpeakButton text={ex.text} locale={env.locale} label="Ascolta il modello" />
        {stt && (
          <VoiceConsentGate>
            <Button type="button" variant={rec ? "danger" : "primary"} disabled={locked} onClick={() => (rec ? rec.stop() : start())}>
              {rec ? "Sto ascoltando… Ferma" : transcript ? "Registra di nuovo" : "Parla"}
            </Button>
          </VoiceConsentGate>
        )}
      </div>
      {stt === false && (
        <p className="mt-4 text-sm text-warn">
          Questo browser non offre il riconoscimento vocale (funziona in Chrome, Edge e Safari). Esercitati ascoltando il modello e ripetendo ad alta voce, poi salta l&apos;esercizio: non verrà conteggiato.
        </p>
      )}
      {err && <p className="mt-4 text-sm text-danger">{err}</p>}
      {transcript && (
        <p className="mt-4 text-sm">
          Il browser ha capito: <span lang={env.langCode} className="lang text-base">«{transcript}»</span>
        </p>
      )}
      <p className="mt-4 text-xs leading-relaxed text-muted">
        La valutazione confronta la trascrizione del riconoscimento vocale con la frase attesa: misura l&apos;intelligibilità, non l&apos;accuratezza fonetica fine né la somiglianza con un accento nativo. L&apos;audio è elaborato dal servizio vocale del browser e non viene salvato da Polyglot.
      </p>
    </div>
  );
}

/* ───────── result panel ───────── */

const VERDICT = {
  correct: { title: "Corretto", cls: "bg-accent-soft" },
  almost: { title: "Quasi", cls: "bg-warn-soft" },
  incorrect: { title: "Non corretto", cls: "bg-danger-soft" },
  skipped: { title: "Saltato", cls: "bg-surface-2" },
} as const;

export function ResultPanel({ result, env }: { result: CheckOutcome; env: ExerciseEnv }) {
  const v = VERDICT[result.verdict];
  return (
    <div role="status" className={`animate-reveal rounded-lg px-5 py-4 ${v.cls}`}>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <p className="text-lg font-semibold">{v.title}</p>
        {result.errorType && <p className="text-sm text-muted">{ERROR_LABEL[result.errorType] ?? result.errorType}</p>}
      </div>
      {result.feedback && <p className="mt-1.5 leading-relaxed">{result.feedback}</p>}
      {result.verdict !== "correct" && (
        <div className="mt-3">
          <p className="text-sm text-muted">Risposta attesa</p>
          <p lang={result.expectedIsNative ? undefined : env.langCode} className={result.expectedIsNative ? "text-base font-medium" : "lang text-[1.2rem]"}>
            {result.expected}
          </p>
          {result.dictation && <DictationReport d={result.dictation} env={env} />}
          {!result.dictation && result.diff && result.diff.some((d) => d.status !== "ok") && (
            <p lang={env.langCode} className="lang mt-1 flex flex-wrap gap-x-1.5 text-[1.05rem]" aria-label="Confronto parola per parola">
              {result.diff.map((d, i) => (
                <span
                  key={i}
                  title={{ ok: "corretta", wrong: "da correggere", missing: "mancante", extra: "in più" }[d.status]}
                  className={d.status === "ok" ? "" : d.status === "missing" ? "rounded bg-mark px-1" : d.status === "extra" ? "text-danger line-through" : "rounded bg-danger/15 px-1 text-danger"}
                >
                  {d.token}
                </span>
              ))}
            </p>
          )}
        </div>
      )}
      <p className="mt-3 border-t border-ink/10 pt-3 text-[0.9375rem] leading-relaxed">{result.explanation}</p>
    </div>
  );
}

/** Word-by-word breakdown of a dictation: what was heard right, and each kind of slip. */
function DictationReport({ d, env }: { d: NonNullable<CheckOutcome["dictation"]>; env: ExerciseEnv }) {
  const pairs = (title: string, list: { given: string; expected: string }[]) =>
    list.length > 0 && (
      <li>
        <span className="text-muted">{title}: </span>
        {list.map((x, i) => (
          <span key={i} lang={env.langCode} className="lang mr-2 inline-block">
            <span className="text-danger line-through">{x.given}</span> → <span className="font-medium">{x.expected}</span>
          </span>
        ))}
      </li>
    );
  const words = (title: string, list: string[], cls: string) =>
    list.length > 0 && (
      <li>
        <span className="text-muted">{title}: </span>
        <span lang={env.langCode} className={`lang ${cls}`}>
          {list.join(", ")}
        </span>
      </li>
    );
  return (
    <div className="mt-2 text-[0.9375rem]">
      <p>
        Parole scritte esattamente: <strong>{d.correct}</strong> su {d.total}
      </p>
      <ul className="mt-1 space-y-0.5">
        {pairs("Parola confusa o non capita", d.misheard)}
        {pairs("Errore di ortografia", d.spelling)}
        {pairs("Accento o diacritico", d.accent)}
        {words("Non scritte", d.missing, "rounded bg-mark px-1")}
        {words("Scritte ma non dette", d.extra, "text-danger line-through")}
      </ul>
    </div>
  );
}

/* ───────── public component ───────── */

const TYPE_LABEL: Record<PublicExercise["type"], string> = {
  choice: "Scelta",
  select: "Selezione multipla",
  cloze: "Completa",
  translate: "Traduci",
  order: "Ordina",
  match: "Abbina",
  dictation: "Dettato",
  speak: "Pronuncia",
};

/**
 * One exercise with its "Verifica" button. `onCheck` sends the answer to the server and
 * resolves with the outcome; the parent decides what happens next.
 */
export function Exercise({
  ex,
  env,
  onCheck,
  result,
  allowSkip,
  submitLabel = "Verifica",
}: {
  ex: PublicExercise;
  env: ExerciseEnv;
  onCheck: (answer: unknown) => Promise<void>;
  result: CheckOutcome | null;
  allowSkip?: boolean;
  submitLabel?: string;
}) {
  const [draft, setDraft] = useState<Draft>({ answer: null, ready: false });
  const [busy, setBusy] = useState(false);
  const locked = busy || result !== null;

  async function submit(answer = draft.answer) {
    if (locked) return;
    setBusy(true);
    try {
      await onCheck(answer);
    } finally {
      setBusy(false);
    }
  }
  const submitIfReady = () => {
    if (draft.ready) void submit();
  };

  const props = { env, locked, onDraft: setDraft };
  return (
    <div>
      <p className="mb-1 text-sm text-muted">{TYPE_LABEL[ex.type]}</p>
      <h2 className="mb-6 text-lg font-medium">{ex.instruction}</h2>
      {ex.type === "choice" && <ChoiceEx ex={ex} {...props} result={result} />}
      {ex.type === "select" && <SelectEx ex={ex} {...props} result={result} />}
      {ex.type === "cloze" && <ClozeEx ex={ex} {...props} submit={submitIfReady} />}
      {ex.type === "translate" && <TranslateEx ex={ex} {...props} submit={submitIfReady} />}
      {ex.type === "order" && <OrderEx ex={ex} {...props} />}
      {ex.type === "match" && <MatchEx ex={ex} {...props} result={result} />}
      {ex.type === "dictation" && <DictationEx ex={ex} {...props} submit={submitIfReady} />}
      {ex.type === "speak" && <SpeakEx ex={ex} {...props} />}
      {!result && (
        <div className="mt-7 flex flex-wrap gap-2">
          <Button type="button" disabled={!draft.ready || busy} onClick={() => submit()}>
            {busy ? "Invio…" : submitLabel}
          </Button>
          {(ex.type === "speak" || ex.type === "dictation" || allowSkip) && (
            <Button type="button" variant="ghost" disabled={busy} onClick={() => submit(ex.type === "speak" ? { skipped: true } : { dontKnow: true })}>
              {ex.type === "speak" ? "Non posso parlare ora" : "Non lo so"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
