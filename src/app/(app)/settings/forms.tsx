"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/client/api";
import { Button, Field, Notice } from "@/components/ui";
import { saveVoiceConsent, useVoiceConsent } from "@/components/voice-consent";

type Status = { tone: "success" | "danger"; text: string } | null;

function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    setStatus(null);
    try {
      await fn();
      setStatus({ tone: "success", text: ok });
      return true;
    } catch (e) {
      setStatus({ tone: "danger", text: errorMessage(e) });
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, status, run };
}

const selectCls = "h-11 rounded-md border border-rule bg-surface px-3 text-base";

export function ProfileForm({ initial, timezones }: { initial: { displayName: string; dailyGoalXp: number; pace: string; timezone: string; reminderEnabled: boolean; reminderTime: string }; timezones: string[] }) {
  const router = useRouter();
  const { busy, status, run } = useSubmit();
  const [reminder, setReminder] = useState(initial.reminderEnabled);
  return (
    <form
      className="flex flex-col gap-5"
      action={async (f) => {
        const ok = await run(
          () =>
            api("/me", {
              method: "PATCH",
              body: {
                displayName: f.get("displayName"),
                dailyGoalXp: Number(f.get("dailyGoalXp")),
                pace: f.get("pace"),
                timezone: f.get("timezone"),
                reminderEnabled: reminder,
                reminderTime: f.get("reminderTime"),
              },
            }),
          "Impostazioni salvate.",
        );
        if (ok) router.refresh();
      }}
    >
      <Field id="displayName" name="displayName" label="Nome" defaultValue={initial.displayName} required maxLength={60} />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="dailyGoalXp" className="text-sm font-medium">
            Obiettivo giornaliero
          </label>
          <select id="dailyGoalXp" name="dailyGoalXp" defaultValue={String(initial.dailyGoalXp)} className={selectCls}>
            {[10, 20, 30, 50, 80, 120].map((n) => (
              <option key={n} value={n}>
                {n} punti (circa {Math.round(n / 3)} minuti)
              </option>
            ))}
            {![10, 20, 30, 50, 80, 120].includes(initial.dailyGoalXp) && <option value={initial.dailyGoalXp}>{initial.dailyGoalXp} punti</option>}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pace" className="text-sm font-medium">
            Ritmo del ripasso
          </label>
          <select id="pace" name="pace" defaultValue={initial.pace} className={selectCls}>
            <option value="relaxed">Tranquillo: 10 parole per sessione</option>
            <option value="regular">Regolare: 20 parole per sessione</option>
            <option value="intensive">Intensivo: 40 parole per sessione</option>
          </select>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="timezone" className="text-sm font-medium">
          Fuso orario
        </label>
        <select id="timezone" name="timezone" defaultValue={initial.timezone} className={selectCls}>
          {timezones.map((tz) => (
            <option key={tz}>{tz}</option>
          ))}
        </select>
        <p className="text-sm text-muted">Serve a contare correttamente i giorni di studio consecutivi.</p>
      </div>
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 text-[0.9375rem]">
          <input type="checkbox" checked={reminder} onChange={(e) => setReminder(e.target.checked)} className="size-4 accent-[var(--accent)]" />
          Promemoria via email se in un giorno non ho ancora studiato
        </label>
        <div className={`flex items-center gap-3 ${reminder ? "" : "opacity-50"}`}>
          <label htmlFor="reminderTime" className="text-sm">
            Alle ore
          </label>
          <input id="reminderTime" name="reminderTime" type="time" defaultValue={initial.reminderTime} disabled={!reminder} className="h-10 rounded-md border border-rule bg-surface px-2" />
        </div>
        <p className="text-sm text-muted">Le email partono solo se sul server sono configurati l&apos;invio email e l&apos;attività pianificata dei promemoria (docs/ARCHITECTURE.md).</p>
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Salvataggio…" : "Salva"}
        </Button>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const { busy, status, run } = useSubmit();
  return (
    <form
      className="flex flex-col gap-5"
      action={async (f) => {
        const ok = await run(() => api("/me/password", { body: { current: f.get("current"), next: f.get("next") } }), "Password aggiornata. Le sessioni sugli altri dispositivi sono state chiuse.");
        if (ok) (document.getElementById("pw-form") as HTMLFormElement | null)?.reset();
      }}
      id="pw-form"
    >
      <Field id="current" name="current" type="password" label="Password attuale" autoComplete="current-password" required />
      <Field id="next" name="next" type="password" label="Nuova password" autoComplete="new-password" required minLength={8} hint="Almeno 8 caratteri, con lettere e numeri." />
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div>
        <Button type="submit" variant="secondary" disabled={busy}>
          Cambia password
        </Button>
      </div>
    </form>
  );
}

export function DeleteAccountForm() {
  const router = useRouter();
  const { busy, status, run } = useSubmit();
  const [confirm, setConfirm] = useState(false);
  return (
    <form
      className="flex flex-col gap-4"
      action={async (f) => {
        const ok = await run(() => api("/me", { method: "DELETE", body: { password: f.get("deletePassword") } }), "Account eliminato.");
        if (ok) {
          router.replace("/");
          router.refresh();
        }
      }}
    >
      <p className="max-w-prose text-[0.9375rem] leading-relaxed">
        L&apos;eliminazione cancella subito e in modo definitivo il tuo account e tutti i dati collegati, in tutte le lingue. Se vuoi conservarne una copia, scarica prima i tuoi dati.
      </p>
      <label className="flex items-center gap-2 text-[0.9375rem]">
        <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} className="size-4" />
        Ho capito che l&apos;operazione non si può annullare
      </label>
      {confirm && <Field id="deletePassword" name="deletePassword" type="password" label="Conferma con la tua password" autoComplete="current-password" required />}
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div>
        <Button type="submit" variant="danger" disabled={!confirm || busy}>
          {busy ? "Eliminazione…" : "Elimina definitivamente l'account"}
        </Button>
      </div>
    </form>
  );
}

/** Microphone consent: shows the current choice and lets the learner give or withdraw it. */
export function VoiceConsentSetting() {
  const { granted, setGranted } = useVoiceConsent();
  const { busy, status, run } = useSubmit();
  return (
    <div className="mt-6 max-w-prose">
      <p className="text-[0.9375rem] leading-relaxed">
        Consenso all&apos;uso del microfono: <span className="font-medium">{granted ? "dato" : "non dato"}</span>.{" "}
        {granted ? "Ritirandolo, lo Speaking Studio, gli esercizi di pronuncia e la dettatura al tutor chiederanno di nuovo il consenso." : "Ti verrà chiesto la prima volta che usi lo Speaking Studio, un esercizio di pronuncia o la dettatura."}
      </p>
      <Button
        type="button"
        variant="secondary"
        className="mt-3"
        disabled={busy}
        onClick={() => run(async () => saveVoiceConsent(!granted, setGranted), granted ? "Consenso ritirato." : "Consenso registrato.")}
      >
        {granted ? "Ritira il consenso" : "Acconsento all'uso del microfono"}
      </Button>
      {status && (
        <div className="mt-3">
          <Notice tone={status.tone}>{status.text}</Notice>
        </div>
      )}
    </div>
  );
}
