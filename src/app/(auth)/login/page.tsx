import type { Metadata } from "next";
import { LoginForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Accedi" };

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-8 font-serif text-3xl font-semibold">Accedi</h1>
      <LoginForm />
    </>
  );
}
