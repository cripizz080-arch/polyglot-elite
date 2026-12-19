/** Small, unopinionated UI primitives shared by every screen. Server- and client-safe. */
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const base =
  "inline-flex items-center justify-center gap-2 rounded-md px-4 h-10 text-[0.9375rem] font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap";
const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:brightness-110",
  secondary: "bg-surface text-ink border border-rule hover:bg-surface-2",
  ghost: "text-ink hover:bg-surface-2",
  danger: "bg-danger text-white hover:brightness-110 dark:text-paper",
};

export function buttonClass(variant: Variant = "primary", extra = "") {
  return `${base} ${variants[variant]} ${extra}`;
}

export function Button({ variant = "primary", className = "", ...rest }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button {...rest} className={buttonClass(variant, className)} />;
}

export function LinkButton({ variant = "primary", className = "", ...rest }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...rest} className={buttonClass(variant, className)} />;
}

export function Field({ label, hint, error, id, ...rest }: ComponentProps<"input"> & { label: string; hint?: string; error?: string | null; id: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? `${id}-help` : undefined}
        className="h-11 rounded-md border border-rule bg-surface px-3 text-base text-ink placeholder:text-muted focus:border-accent focus:outline-none aria-invalid:border-danger"
        {...rest}
      />
      {(error || hint) && (
        <p id={`${id}-help`} className={`text-sm ${error ? "text-danger" : "text-muted"}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function Notice({ tone = "info", title, children }: { tone?: "info" | "warn" | "danger" | "success"; title?: string; children: ReactNode }) {
  const tones = {
    info: "bg-surface-2 text-ink",
    warn: "bg-warn-soft text-ink",
    danger: "bg-danger-soft text-ink",
    success: "bg-accent-soft text-ink",
  };
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`rounded-md px-4 py-3 text-sm leading-relaxed ${tones[tone]}`}>
      {title && <p className="mb-0.5 font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}

/** Horizontal proportion bar (0..1). */
export function Meter({ value, label, className = "" }: { value: number; label: string; className?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className={`h-1.5 w-full overflow-hidden rounded-full bg-surface-2 ${className}`}>
      <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function CefrTag({ level, muted = false }: { level: string; muted?: boolean }) {
  return (
    <span className={`inline-flex h-6 min-w-9 items-center justify-center rounded px-1.5 text-xs font-semibold tabular-nums ${muted ? "bg-surface-2 text-muted" : "bg-ink text-paper"}`}>
      {level}
    </span>
  );
}

export function PageHeader({ title, lead, actions }: { title: string; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="font-serif text-[2rem] leading-tight font-semibold tracking-tight">{title}</h1>
        {lead && <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Section({ title, aside, children, className = "" }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mb-10 ${className}`}>
      <div className="mb-3 flex items-baseline justify-between gap-4 border-b border-rule pb-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {aside && <div className="text-sm text-muted">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-rule px-6 py-8 text-center">
      <p className="font-medium">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const SKILL_LABEL: Record<string, string> = {
  reading: "Lettura",
  listening: "Ascolto",
  speaking: "Parlato",
  writing: "Scrittura",
  grammar: "Grammatica",
  vocabulary: "Lessico",
};

export const ERROR_LABEL: Record<string, string> = {
  grammar: "Grammatica",
  morphology: "Morfologia",
  syntax: "Sintassi",
  lexical: "Lessico",
  semantic: "Significato",
  pragmatic: "Pragmatica",
  spelling: "Ortografia",
  accent: "Accenti grafici",
  pronunciation: "Pronuncia",
  word_order: "Ordine delle parole",
  comprehension: "Comprensione",
  naturalness: "Naturalezza",
  register: "Registro",
  phonetic: "Fonetica",
  script: "Sistema di scrittura",
  punctuation: "Punteggiatura",
  coherence: "Coerenza",
  fluency: "Fluidità",
  style: "Stile",
};
