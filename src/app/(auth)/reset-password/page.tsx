import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Nuova password" };

export default function ResetPage() {
  return (
    <>
      <h1 className="mb-8 font-serif text-3xl font-semibold">Scegli una nuova password</h1>
      <Suspense>
        <ResetForm />
      </Suspense>
    </>
  );
}
