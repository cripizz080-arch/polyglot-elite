"use client";

import { useState } from "react";
import { api } from "@/lib/client/api";

export function BookmarkButton({ kind, refId, initial }: { kind: "lesson" | "vocab"; refId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const r = await api<{ bookmarked: boolean }>("/bookmarks", { body: { kind, refId } });
          setOn(r.bookmarked);
        } finally {
          setBusy(false);
        }
      }}
      className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm ${on ? "border-accent bg-accent-soft" : "border-rule bg-surface hover:bg-surface-2"}`}
    >
      <svg aria-hidden width="12" height="14" viewBox="0 0 12 14" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4">
        <path d="M1.5 1h9v12L6 10l-4.5 3z" />
      </svg>
      {on ? "Nei segnalibri" : "Aggiungi ai segnalibri"}
    </button>
  );
}
