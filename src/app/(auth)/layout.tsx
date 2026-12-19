import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { Wordmark } from "@/components/brand";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/overview");
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 py-10">
      <Wordmark />
      <main className="mt-14 flex-1">{children}</main>
      <p className="mt-10 text-xs text-muted">I livelli indicati dall&apos;app sono stime didattiche, non certificazioni QCER ufficiali.</p>
    </div>
  );
}
