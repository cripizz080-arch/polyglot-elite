import type { Metadata } from "next";
import { ForgotForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Password dimenticata" };

export default function ForgotPage() {
  return (
    <>
      <h1 className="mb-8 font-serif text-3xl font-semibold">Reimposta la password</h1>
      <ForgotForm />
    </>
  );
}
