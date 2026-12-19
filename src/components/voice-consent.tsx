"use client";
/**
 * GDPR consent for microphone use. Two paths use the microphone: the tutor and the exercises,
 * where the browser's own speech service transcribes the voice (Polyglot receives only text),
 * and the Speaking Studio, where the recording is sent to Polyglot's server, transcribed in
 * memory and discarded (never written to disk or the database). The learner must agree before
 * the microphone is used.
 * Consent is stored on the account (users.voice_consent_at) and can be withdrawn in Settings.
 */
import { createContext, useContext, useState } from "react";
import { api, errorMessage } from "@/lib/client/api";
import { Button } from "@/components/ui";

const Ctx = createContext<{ granted: boolean; setGranted: (v: boolean) => void } | null>(null);

export function VoiceConsentProvider({ initial, children }: { initial: boolean; children: React.ReactNode }) {
  const [granted, setGranted] = useState(initial);
  return <Ctx.Provider value={{ granted, setGranted }}>{children}</Ctx.Provider>;
}

export function useVoiceConsent() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useVoiceConsent outside VoiceConsentProvider");
  return c;
}

/** Saves the choice on the account and updates the shared state. */
export async function saveVoiceConsent(value: boolean, setGranted: (v: boolean) => void) {
  await api("/me", { method: "PATCH", body: { voiceConsent: value } });
  setGranted(value);
}

/** Renders `children` (the microphone controls) only once consent is given. */
export function VoiceConsentGate({ children }: { children: React.ReactNode }) {
  const { granted, setGranted } = useVoiceConsent();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (granted) return <>{children}</>;
  return (
    <div className="max-w-xl rounded-md border border-rule bg-surface p-4 text-sm leading-relaxed">
      <p className="font-medium">Per parlare serve il tuo consenso all&apos;uso del microfono</p>
      <p className="mt-1 text-muted">
        Nel tutor e negli esercizi la voce viene trascritta dal servizio vocale del tuo browser (alcuni browser, per esempio Chrome, inviano l&apos;audio a un servizio online) e Polyglot riceve solo il testo. Nello Speaking Studio la registrazione arriva al server di Polyglot, che la trascrive e misura fluidità e chiarezza: l&apos;audio resta in memoria per il tempo dell&apos;analisi e non viene mai salvato; si conservano solo la trascrizione e le misure. Puoi ritirare il consenso in qualsiasi momento dalle impostazioni.
      </p>
      {error && <p className="mt-2 text-danger">{error}</p>}
      <Button
        type="button"
        className="mt-3"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await saveVoiceConsent(true, setGranted);
          } catch (e) {
            setError(errorMessage(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Salvataggio…" : "Acconsento all'uso del microfono"}
      </Button>
    </div>
  );
}
