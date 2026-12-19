"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { PlacementState } from "@/server/services/placement";
import { api, errorMessage } from "@/lib/client/api";
import { Exercise } from "@/components/exercise";
import { Button, LinkButton, Meter, Notice, SKILL_LABEL } from "@/components/ui";

const LEVEL_TEXT: Record<string, string> = {
  A0: "Principiante assoluto: il percorso parte dal sistema di scrittura e dai suoni.",
  A1: "Capisci e usi espressioni quotidiane e frasi molto semplici.",
  A2: "Gestisci situazioni quotidiane e racconti esperienze semplici.",
  B1: "Te la cavi nella maggior parte delle situazioni e sai motivare un'opinione.",
  B2: "Interagisci con scioltezza e comprendi testi complessi su temi concreti e astratti.",
  C1: "Usi la lingua in modo flessibile ed efficace, anche in ambito accademico e professionale.",
  C2: "Comprendi quasi tutto ciò che leggi e ascolti e ti esprimi con precisione e sfumature.",
};

export function PlacementRunner({ code, name, nativeName, keyboard }: { code: string; name: string; nativeName: string; keyboard: string[][] }) {
  const router = useRouter();
  const [state, setState] = useState<PlacementState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shownAt = useRef(0); // set when each item is shown (effect below)

  useEffect(() => {
    shownAt.current = Date.now();
  }, [state?.item?.id]);

  async function run<T>(fn: () => Promise<T>) {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const start = () => run(async () => setState(await api<PlacementState>("/placement/start", { body: { languageCode: code } })));
  const skip = () =>
    run(async () => {
      await api("/placement/skip", { body: { languageCode: code } });
      router.push("/path");
      router.refresh();
    });

  async function answer(a: unknown) {
    if (!state?.item) return;
    const item = state.item;
    await run(async () => setState(await api<PlacementState>("/placement/answer", { body: { sessionId: state.sessionId, itemId: item.id, answer: a, responseMs: Date.now() - shownAt.current } })));
  }

  if (!state)
    return (
      <div>
        <p lang={code} className="lang text-[2.5rem] leading-none font-semibold">
          {nativeName}
        </p>
        <h1 className="mt-3 text-2xl font-semibold">Test d&apos;ingresso di {name.toLowerCase()}</h1>
        <div className="prose-read mt-5 text-[0.9375rem] text-ink">
          <p>
            Il test è adattivo: ogni domanda viene scelta in base alle risposte precedenti, quindi diventa più difficile se rispondi bene e più semplice se sbagli. Servono da 10 a 18 domande, circa 10 minuti, su grammatica, lessico, lettura e ascolto.
          </p>
          <p>Durante il test non vedrai le correzioni, per non influenzare la stima. Se non conosci una risposta, scegli quella che ti sembra più probabile: tirare a indovinare non alza il risultato.</p>
          <p className="text-muted">
            Il risultato è una stima del livello QCER calcolata dall&apos;app per scegliere il tuo punto di partenza. Non è una certificazione ufficiale e verrà aggiornata dai risultati reali nelle lezioni.
          </p>
        </div>
        {error && (
          <div className="mt-5">
            <Notice tone="danger">{error}</Notice>
          </div>
        )}
        <div className="mt-7 flex flex-wrap gap-2">
          <Button onClick={start} disabled={busy}>
            {busy ? "Preparazione…" : "Inizia il test"}
          </Button>
          <Button variant="secondary" onClick={skip} disabled={busy}>
            Non conosco la lingua: parto da A0
          </Button>
        </div>
      </div>
    );

  if (state.status === "completed" && state.result) {
    const r = state.result;
    return (
      <div className="animate-reveal">
        <p className="text-sm text-muted">Livello stimato di {name.toLowerCase()}</p>
        <p className="mt-1 font-serif text-[5rem] leading-none font-semibold">{r.level}</p>
        <p className="mt-3 max-w-lg text-lg leading-relaxed">{LEVEL_TEXT[r.level]}</p>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
          Stima basata su {r.itemsAnswered} risposte (modello di Rasch, errore standard {r.standardError.toFixed(2)}). Le lezioni dei livelli precedenti restano aperte per il ripasso; il livello verrà confermato o corretto dalle tue prestazioni reali. Non è una certificazione ufficiale.
        </p>
        <h2 className="mt-8 mb-3 text-sm font-semibold">Risposte corrette per competenza</h2>
        <ul className="flex max-w-md flex-col gap-3">
          {Object.entries(r.perSkill).map(([k, v]) => (
            <li key={k}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{SKILL_LABEL[k] ?? k}</span>
                <span className="tabular-nums text-muted">
                  {v!.correct}/{v!.total}
                </span>
              </div>
              <Meter value={v!.correct / v!.total} label={SKILL_LABEL[k] ?? k} />
            </li>
          ))}
        </ul>
        <div className="mt-8 flex gap-2">
          <LinkButton href="/path" onClick={() => router.refresh()}>
            Vai al percorso
          </LinkButton>
          <LinkButton href="/overview" variant="secondary">
            Panoramica
          </LinkButton>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex items-center gap-4">
        <span className="text-sm text-muted">Test d&apos;ingresso</span>
        <Meter value={state.answered / state.maxItems} label="Domande completate" className="flex-1" />
        <span className="text-sm text-muted tabular-nums">domanda {state.answered + 1}</span>
      </div>
      {error && (
        <div className="mb-6">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}
      {state.item && (
        <Exercise
          key={state.item.id}
          ex={state.item.view}
          env={{ locale: state.speechLocale, langCode: code, keyboard }}
          onCheck={answer}
          result={null}
          allowSkip
          submitLabel="Conferma"
        />
      )}
    </div>
  );
}
