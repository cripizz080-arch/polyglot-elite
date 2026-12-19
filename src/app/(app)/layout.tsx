import { AppShell } from "@/components/shell";
import { loadShell } from "@/server/services/shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, courses, active } = await loadShell();
  return (
    <AppShell
      userName={user.displayName}
      voiceConsent={user.voiceConsentAt !== null}
      active={active?.language.code ?? null}
      courses={courses.map((c) => ({ code: c.language.code, nativeName: c.language.nativeName, name: c.language.name.it, level: c.enrollment.estimatedLevel }))}
    >
      {children}
    </AppShell>
  );
}
