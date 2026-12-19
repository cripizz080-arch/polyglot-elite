"use client";

/**
 * "Save to review" for a correction of the learner's own text or speech: the learner checks the
 * word or expression, writes what it means, and it enters spaced repetition.
 */
import { useState } from "react";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui";

export function SaveCorrectionWord({ source, refId, term: initial, example, langCode }: { source: "writing" | "speaking"; refId: string; term: string; example?: string | null; langCode: string }) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState(initial);
  const [meaning, setMeaning] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);

  if (state === "saved") return <p className="mt-2 text-sm text-muted">«{term}» è nel tuo ripasso.</p>;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-2 text-sm text-muted underline underline-offset-4 hover:text-ink">
        Salva nel ripasso
      </button>
    );
  return (
    <form
      className="mt-3 flex flex-wrap items-end gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("saving");
        setError(null);
        try {
          await api("/vocabulary/personal", { method: "POST", body: { source, refId, term, meaning, example } });
          setState("saved");
        } catch (err) {
          setError(err instanceof Error ? err.message : "Salvataggio non riuscito.");
          setState("idle");
        }
      }}
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">Parola o espressione</span>
        <input lang={langCode} value={term} onChange={(e) => setTerm(e.target.value)} required maxLength={80} className="lang rounded-md border border-rule bg-paper px-2.5 py-1.5" />
      </label>
      <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm">
        <span className="text-muted">Che cosa significa</span>
        <input value={meaning} onChange={(e) => setMeaning(e.target.value)} required maxLength={160} autoFocus className="rounded-md border border-rule bg-paper px-2.5 py-1.5" />
      </label>
      <div className="flex gap-2">
        <Button type="submit" disabled={state === "saving"}>
          {state === "saving" ? "Salvataggio…" : "Salva nel ripasso"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Annulla
        </Button>
      </div>
      {error && (
        <p role="alert" className="w-full text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
