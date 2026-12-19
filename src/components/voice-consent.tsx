"use client";
/**
 * GDPR consent for microphone use. Speech recognition is done by the browser's own speech
 * service (Polyglot never receives or stores audio), but some browsers send the audio to an
 * online recognition service, so the learner must agree before the microphone is used.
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
        La voce viene trascritta dal servizio vocale del tuo browser. Polyglot riceve solo il testo trascritto e non registra né salva l&apos;audio; alcuni browser (per esempio Chrome) inviano l&apos;audio al proprio servizio di riconoscimento online. Puoi ritirare il consenso in qualsiasi momento dalle impostazioni.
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
