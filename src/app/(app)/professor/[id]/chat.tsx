"use client";

import { useBrowserValue } from "@/lib/client/hooks";
import { VoiceConsentGate, useVoiceConsent } from "@/components/voice-consent";
import { useEffect, useRef, useState } from "react";
import type { TutorAnalysis } from "@/server/db/schema";
import { api, errorMessage } from "@/lib/client/api";
import { listen, sttSupported, type Recognition } from "@/lib/client/speech";
import { SpeakButton } from "@/components/exercise";
import { Button, Notice } from "@/components/ui";

interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
  analysis: TutorAnalysis | null;
}

const TYPE_LABEL: Record<string, string> = {
  grammar: "Grammatica",
  morphology: "Morfologia",
  syntax: "Sintassi",
  lexical: "Lessico",
  semantic: "Significato",
  pragmatic: "Pragmatica",
  spelling: "Ortografia",
  phonetic: "Fonetica",
  register: "Registro",
  naturalness: "Corretto ma poco naturale",
};

function Analysis({ a, langCode, collapsed }: { a: TutorAnalysis; langCode: string; collapsed: boolean }) {
  const n = a.corrections.length;
  const body = (
    <div className="mt-2 flex flex-col gap-4">
      {a.corrections.map((c, i) => (
        <div key={i} className="border-l-2 border-danger/60 pl-4">
          <p className="text-xs font-medium text-muted">{TYPE_LABEL[c.type] ?? c.type}</p>
          <p lang={langCode} className="lang text-[1.05rem]">
            <span className="text-danger line-through decoration-1">{c.original}</span> <span className="text-accent">{c.corrected}</span>
          </p>
          <p className="mt-1 text-sm leading-relaxed">{c.explanation}</p>
          {c.rule && (
            <p className="mt-1 text-sm">
              <span className="text-muted">Regola: </span>
              {c.rule}
            </p>
          )}
          {c.alternatives.length > 0 && (
            <p className="mt-1 text-sm">
              <span className="text-muted">Alternative: </span>
              <span lang={langCode} className="lang">
                {c.alternatives.join("; ")}
              </span>
            </p>
          )}
          {c.avoidTip && (
            <p className="mt-1 text-sm">
              <span className="text-muted">Per non ripeterlo: </span>
              {c.avoidTip}
            </p>
          )}
        </div>
      ))}
      {a.betterVersion && (
        <p className="text-sm">
          <span className="text-muted">Versione più naturale: </span>
          <span lang={langCode} className="lang text-[1.05rem]">
            {a.betterVersion}
          </span>
        </p>
      )}
      {a.vocabularyTips.length > 0 && (
        <ul className="text-sm">
          {a.vocabularyTips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
    </div>
  );
  if (n === 0 && !a.betterVersion) return <p className="mt-1 text-right text-xs text-accent">Nessun errore</p>;
  return (
    <details open={!collapsed} className="mt-2 rounded-md bg-surface-2 px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium">{n === 0 ? "Suggerimento di stile" : `${n} ${n === 1 ? "correzione" : "correzioni"}`}</summary>
      {body}
    </details>
  );
}

export function Chat(p: { conversationId: string; mode: string; langCode: string; locale: string; keyboard: string[][]; opening: string; configured: boolean; initial: Msg[] }) {
  const [messages, setMessages] = useState<Msg[]>(p.initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rec, setRec] = useState<Recognition | null>(null);
  const stt = useBrowserValue(sttSupported, false);
  const voice = useVoiceConsent();
  const [askConsent, setAskConsent] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    // Chromium now returns a Promise from scrollIntoView: keep the effect body a block.
    void endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function send() {
    const content = text.trim();
    if (!content || busy) return;
    setBusy(true);
    setError(null);
    const pending: Msg = { id: `pending-${Date.now()}`, role: "user", content, analysis: null };
    setMessages((m) => [...m, pending]);
    setText("");
    try {
      const r = await api<{ userMessage: Msg; assistantMessage: Msg }>(`/tutor/conversations/${p.conversationId}/messages`, { body: { text: content } });
      setMessages((m) => [...m.filter((x) => x.id !== pending.id), r.userMessage, r.assistantMessage]);
    } catch (e) {
      setMessages((m) => m.filter((x) => x.id !== pending.id));
      setText(content);
      setError(errorMessage(e));
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div>
      {!p.configured && (
        <div className="mb-5">
          <Notice tone="warn">Il tutor AI non è configurato su questo server: i messaggi non possono ricevere risposta. Vedi docs/AI_SYSTEM.md.</Notice>
        </div>
      )}
      <ol className="flex flex-col gap-5" aria-live="polite">
        <li className="max-w-[85%] rounded-lg bg-surface-2 px-4 py-3 text-[0.9375rem] text-muted">{p.opening}</li>
        {messages.map((m) =>
          m.role === "user" ? (
            <li key={m.id} className="ml-auto max-w-[85%]">
              <p lang={p.langCode} className="lang rounded-lg bg-accent-soft px-4 py-3 text-[1.1rem] leading-relaxed whitespace-pre-wrap">
                {m.content}
              </p>
              {m.analysis && <Analysis a={m.analysis} langCode={p.langCode} collapsed={p.mode === "socratic"} />}
            </li>
          ) : (
            <li key={m.id} className="max-w-[85%]">
              <div className="rounded-lg border border-rule bg-surface px-4 py-3">
                <p lang={p.langCode} className="lang text-[1.1rem] leading-relaxed whitespace-pre-wrap">
                  {m.content}
                </p>
                <SpeakButton text={m.content} locale={p.locale} label="Ascolta" className="mt-2" />
              </div>
            </li>
          ),
        )}
        {busy && <li className="text-sm text-muted">Il tutor sta scrivendo…</li>}
      </ol>
      <div ref={endRef} />

      <form
        className="sticky bottom-0 mt-6 border-t border-rule bg-paper/95 pt-4 pb-4 backdrop-blur"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        {error && (
          <div className="mb-3">
            <Notice tone="danger">{error}</Notice>
          </div>
        )}
        <textarea
          ref={inputRef}
          lang={p.langCode}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          rows={2}
          maxLength={2000}
          aria-label="Il tuo messaggio"
          placeholder="Scrivi nella lingua che studi. Invio per mandare, Maiusc+Invio per andare a capo."
          className="lang w-full resize-y rounded-md border border-rule bg-surface px-3 py-2.5 text-[1.1rem] focus:border-accent focus:outline-none"
        />
        {p.keyboard.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {p.keyboard.flat().map((ch) => (
              <button key={ch} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setText((t) => t + ch)} className="lang h-8 min-w-8 rounded border border-rule bg-surface px-1.5 hover:border-accent">
                {ch}
              </button>
            ))}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={busy || !text.trim()}>
            Invia
          </Button>
          {stt && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                if (rec) return rec.stop();
                if (!voice.granted) return setAskConsent(true);
                setRec(
                  listen(p.locale, {
                    onResult: (t) => setText((x) => (x ? `${x} ${t}` : t)),
                    onError: (m) => setError(m),
                    onEnd: () => setRec(null),
                  }),
                );
              }}
            >
              {rec ? "Sto ascoltando… Ferma" : "Detta a voce"}
            </Button>
          )}
          <span className="ml-auto text-xs text-muted tabular-nums">{text.length}/2000</span>
        </div>
        {askConsent && !voice.granted && (
          <div className="mt-3">
            <VoiceConsentGate>{null}</VoiceConsentGate>
          </div>
        )}
      </form>
    </div>
  );
}
