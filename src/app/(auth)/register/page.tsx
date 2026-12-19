import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Crea un account" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="mb-2 font-serif text-3xl font-semibold">Crea il tuo account</h1>
      <p className="mb-8 text-muted">Dopo la registrazione scegli la lingua e, se vuoi, fai il test d&apos;ingresso.</p>
      <RegisterForm />
    </>
  );
}
