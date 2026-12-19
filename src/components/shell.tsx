"use client";

import { useTheme } from "@/lib/client/hooks";
import { VoiceConsentProvider } from "@/components/voice-consent";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/client/api";
import { Wordmark } from "@/components/brand";

export interface ShellCourse {
  code: string;
  nativeName: string;
  name: string;
  level: string | null;
}

const NAV: { group: string; items: { href: string; label: string }[] }[] = [
  {
    group: "Studio",
    items: [
      { href: "/overview", label: "Panoramica" },
      { href: "/path", label: "Percorso" },
      { href: "/grammar", label: "Grammar Academy" },
      { href: "/vocabulary", label: "Vocabulary Lab" },
      { href: "/reading", label: "Reading Studio" },
      { href: "/listening", label: "Listening Lab" },
      { href: "/writing", label: "Writing Lab" },
      { href: "/speaking", label: "Speaking Studio" },
      { href: "/professor", label: "AI Professor" },
    ],
  },
  {
    group: "Progressi",
    items: [
      { href: "/exams", label: "Examination Center" },
      { href: "/knowledge", label: "Knowledge Map" },
      { href: "/analytics", label: "Analytics" },
    ],
  },
  {
    group: "Account",
    items: [
      { href: "/languages", label: "Le mie lingue" },
      { href: "/settings", label: "Impostazioni" },
    ],
  },
];

function LanguageSwitcher({ courses, active }: { courses: ShellCourse[]; active: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (courses.length === 0)
    return (
      <Link href="/languages" className="block rounded-md border border-dashed border-rule px-3 py-2 text-sm text-muted hover:text-ink">
        Scegli la prima lingua
      </Link>
    );
  return (
    <label className="block">
      <span className="sr-only">Lingua attiva</span>
      <select
        className="lang h-11 w-full cursor-pointer rounded-md border border-rule bg-surface px-3 text-[1.05rem] font-semibold"
        value={active ?? ""}
        disabled={busy}
        onChange={async (e) => {
          setBusy(true);
          try {
            await api("/me/active-language", {
              body: { languageCode: e.target.value },
            });
            router.refresh();
          } catch (err) {
            alert(errorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        {courses.map((c) => (
          <option key={c.code} value={c.code}>
            {c.nativeName}
            {c.level ? `  (${c.level})` : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ThemeToggle() {
  const theme = useTheme();
  if (!theme) return <span className="h-9" />;
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        localStorage.setItem("pg-theme", next);
      }}
      className="h-9 rounded-md px-3 text-left text-sm text-muted hover:bg-surface-2 hover:text-ink"
    >
      {theme === "dark" ? "Tema chiaro" : "Tema scuro"}
    </button>
  );
}

function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="h-9 rounded-md px-3 text-left text-sm text-muted hover:bg-surface-2 hover:text-ink"
      onClick={async () => {
        await api("/auth/logout", { method: "POST", body: {} }).catch(() => undefined);
        router.replace("/login");
        router.refresh();
      }}
    >
      Esci
    </button>
  );
}

/**
 * Each laboratory has its own accent colour on the common design system (see globals.css):
 * the attribute is set on the main area from the route and on the lab's navigation entry.
 */
const LAB_OF: [string, string][] = [
  ["/grammar", "grammar"],
  ["/vocabulary", "vocabulary"],
  ["/reading", "reading"],
  ["/listening", "listening"],
  ["/writing", "writing"],
  ["/speaking", "speaking"],
  ["/professor", "professor"],
  ["/exams", "exams"],
];
const labOf = (path: string) => LAB_OF.find(([p]) => path === p || path.startsWith(`${p}/`))?.[1];

export function AppShell({ userName, courses, active, voiceConsent, children }: { userName: string; courses: ShellCourse[]; active: string | null; voiceConsent: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Close the mobile drawer after navigation (state adjusted during render, not in an effect).
  const [drawerPath, setDrawerPath] = useState(pathname);
  if (drawerPath !== pathname) {
    setDrawerPath(pathname);
    setOpen(false);
  }

  const nav = (
    <nav aria-label="Navigazione principale" className="flex flex-1 flex-col gap-6">
      {NAV.map((g) => (
        <div key={g.group}>
          <p className="mb-1 px-3 text-xs font-medium text-muted">{g.group}</p>
          <ul>
            {g.items.map((it) => {
              const current = pathname === it.href || pathname.startsWith(`${it.href}/`);
              const lab = labOf(it.href);
              return (
                <li key={it.href} data-lab={lab}>
                  <Link
                    href={it.href}
                    aria-current={current ? "page" : undefined}
                    className={`flex h-9 items-center rounded-md px-3 text-[0.9375rem] ${current ? "bg-surface font-semibold text-ink shadow-[inset_2px_0_0_var(--accent)]" : "text-ink/80 hover:bg-surface-2"}`}
                  >
                    <span className="flex-1">{it.label}</span>
                    {lab && <span aria-hidden className={`size-1.5 rounded-full bg-accent ${current ? "" : "opacity-60"}`} />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        Vai al contenuto
      </a>
      {/* mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-rule bg-paper/95 px-4 backdrop-blur lg:hidden">
        <Wordmark href="/overview" />
        <button type="button" aria-expanded={open} aria-controls="sidebar" onClick={() => setOpen((o) => !o)} className="h-9 rounded-md px-3 text-sm font-medium hover:bg-surface-2">
          {open ? "Chiudi" : "Menu"}
        </button>
      </div>
      <aside
        id="sidebar"
        className={`${open ? "fixed inset-x-0 top-14 bottom-0 z-20 flex" : "hidden"} flex-col gap-6 overflow-y-auto border-r border-rule bg-paper px-3 py-5 lg:sticky lg:top-0 lg:flex lg:h-dvh`}
      >
        <div className="hidden px-3 lg:block">
          <Wordmark href="/overview" />
        </div>
        <div className="px-1">
          <LanguageSwitcher courses={courses} active={active} />
        </div>
        {nav}
        <div className="flex flex-col border-t border-rule pt-3">
          <p className="truncate px-3 pb-1 text-sm font-medium">{userName}</p>
          <ThemeToggle />
          <LogoutButton />
        </div>
      </aside>
      <main id="main" data-lab={labOf(pathname)} className="min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-5xl">
          <VoiceConsentProvider initial={voiceConsent}>{children}</VoiceConsentProvider>
        </div>
      </main>
    </div>
  );
}
