"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/client/api";
import { Button } from "@/components/ui";

/** Starts a mock exam at a level and opens it. */
export function StartExam({ lang, level, disabled }: { lang: string; level: string; disabled?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const { id } = await api<{ id: string }>("/exams", {
        body: { lang, level },
      });
      router.push(`/exams/${id}`);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };
  return (
    <div>
      <Button type="button" variant="secondary" onClick={start} disabled={busy || disabled}>
        {busy ? "Preparazione…" : `Inizia la simulazione ${level}`}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
