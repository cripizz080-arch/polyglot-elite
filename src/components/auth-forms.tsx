"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, ApiError, errorMessage } from "@/lib/client/api";
import { Button, Field, Notice } from "@/components/ui";

type Issues = Record<string, string>;
const issuesOf = (e: unknown): Issues => {
  if (e instanceof ApiError && e.code === "validation") return { _: e.message };
  return { _: errorMessage(e) };
};

export function LoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(form: FormData) {
    setBusy(true);
    setError(null);
    try {
      await api("/auth/login", { body: { email: form.get("email"), password: form.get("password") } });
      router.replace("/overview");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }
  return (
    <form action={submit} className="flex flex-col gap-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <Field id="email" name="email" type="email" label="Email" autoComplete="email" required />
      <Field id="password" name="password" type="password" label="Password" autoComplete="current-password" required />
      <Button type="submit" disabled={busy}>
        {busy ? "Accesso in corso…" : "Accedi"}
      </Button>
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-muted underline-offset-4 hover:underline">
          Password dimenticata?
        </Link>
        <Link href="/register" className="font-medium text-accent underline-offset-4 hover:underline">
          Crea un account
        </Link>
      </div>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [issues, setIssues] = useState<Issues>({});
  async function submit(form: FormData) {
    setBusy(true);
    setIssues({});
    try {
      await api("/auth/register", {
        body: { displayName: form.get("displayName"), email: form.get("email"), password: form.get("password") },
      });
      router.replace("/languages");
      router.refresh();
    } catch (e) {
      setIssues(issuesOf(e));
      setBusy(false);
    }
  }
  return (
    <form action={submit} className="flex flex-col gap-5">
      {issues._ && <Notice tone="danger">{issues._}</Notice>}
      <Field id="displayName" name="displayName" label="Come ti chiami?" autoComplete="given-name" required maxLength={60} />
      <Field id="email" name="email" type="email" label="Email" autoComplete="email" required />
      <Field id="password" name="password" type="password" label="Password" autoComplete="new-password" required minLength={8} hint="Almeno 8 caratteri, con lettere e numeri." />
      <p className="text-sm leading-relaxed text-muted">
        Conserviamo solo ciò che serve a seguire i tuoi progressi. Puoi esportare o eliminare tutti i tuoi dati in qualsiasi momento dalle impostazioni.
      </p>
      <Button type="submit" disabled={busy}>
        {busy ? "Creazione in corso…" : "Crea l'account"}
      </Button>
      <p className="text-sm text-muted">
        Hai già un account?{" "}
        <Link href="/login" className="font-medium text-accent underline-offset-4 hover:underline">
          Accedi
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(form: FormData) {
    setBusy(true);
    setError(null);
    try {
      await api("/auth/forgot-password", { body: { email: form.get("email") } });
      setSent(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (sent)
    return (
      <Notice tone="success" title="Controlla la posta">
        Se l&apos;indirizzo corrisponde a un account, riceverai un link valido per 30 minuti. In sviluppo, senza servizio email configurato, il link viene scritto nel log del server.
      </Notice>
    );
  return (
    <form action={submit} className="flex flex-col gap-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <Field id="email" name="email" type="email" label="Email dell'account" autoComplete="email" required />
      <Button type="submit" disabled={busy}>
        {busy ? "Invio…" : "Invia il link di reimpostazione"}
      </Button>
      <Link href="/login" className="text-sm text-muted underline-offset-4 hover:underline">
        Torna all&apos;accesso
      </Link>
    </form>
  );
}

export function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(form: FormData) {
    setBusy(true);
    setError(null);
    try {
      await api("/auth/reset-password", { body: { token, password: form.get("password") } });
      setDone(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (!token) return <Notice tone="danger">Link non valido: richiedine uno nuovo da «Password dimenticata».</Notice>;
  if (done)
    return (
      <Notice tone="success" title="Password aggiornata">
        Ora puoi <Link href="/login" className="font-medium underline">accedere</Link> con la nuova password. Le sessioni aperte su altri dispositivi sono state chiuse.
      </Notice>
    );
  return (
    <form action={submit} className="flex flex-col gap-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <Field id="password" name="password" type="password" label="Nuova password" autoComplete="new-password" required minLength={8} hint="Almeno 8 caratteri, con lettere e numeri." />
      <Button type="submit" disabled={busy}>
        {busy ? "Salvataggio…" : "Imposta la nuova password"}
      </Button>
    </form>
  );
}
