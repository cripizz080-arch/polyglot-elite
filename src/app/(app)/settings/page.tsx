import type { Metadata } from "next";
import { loadShell } from "@/server/services/shell";
import { PageHeader, Section } from "@/components/ui";
import { ThemeToggle } from "@/components/shell";
import { DeleteAccountForm, PasswordForm, ProfileForm, VoiceConsentSetting } from "./forms";

export const metadata: Metadata = { title: "Impostazioni" };

export default async function SettingsPage() {
  const { user } = await loadShell();
  const timezones = Intl.supportedValuesOf("timeZone");
  return (
    <>
      <PageHeader title="Impostazioni" lead={`Account ${user.email}`} />
      <div className="max-w-2xl">
        <Section title="Studio">
          <ProfileForm
            timezones={timezones}
            initial={{ displayName: user.displayName, dailyGoalXp: user.dailyGoalXp, pace: user.pace, timezone: user.timezone, reminderEnabled: user.reminderEnabled, reminderTime: user.reminderTime }}
          />
        </Section>

        <Section title="Aspetto">
          <p className="mb-2 text-sm text-muted">Il tema segue quello del sistema finché non ne scegli uno; la scelta resta salvata su questo dispositivo.</p>
          <ThemeToggle />
        </Section>

        <Section title="Password">
          <PasswordForm />
        </Section>

        <Section title="I tuoi dati">
          <p className="mb-4 max-w-prose text-[0.9375rem] leading-relaxed">
            Puoi scaricare in ogni momento una copia completa dei tuoi dati in formato JSON: profilo, iscrizioni, risposte, punteggi, errori, schede di ripasso, verifiche e conversazioni con il tutor. La password non è inclusa (è conservata solo come hash).
          </p>
          <a href="/api/v1/me/export" download className="inline-flex h-10 items-center rounded-md border border-rule bg-surface px-4 font-medium hover:bg-surface-2">
            Scarica i miei dati
          </a>
          <p className="mt-6 max-w-prose text-[0.9375rem] leading-relaxed">
            Le conversazioni con il tutor vengono inviate al fornitore AI configurato sul server solo per generare la risposta. Gli esercizi di pronuncia usano il riconoscimento vocale del browser: l&apos;audio non arriva a Polyglot e non viene salvato, ma alcuni browser (per esempio Chrome) lo inviano al proprio servizio di riconoscimento online.
          </p>
          <VoiceConsentSetting />
        </Section>

        <Section title="Elimina l'account">
          <DeleteAccountForm />
        </Section>
      </div>
    </>
  );
}
