import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { getLanguage } from "@/server/services/learning";
import { PlacementRunner } from "./placement-runner";

export const metadata: Metadata = { title: "Test d'ingresso" };

export default async function PlacementPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: code } = await params;
  await requireUser();
  const lang = await getLanguage(getDb(), code);
  if (!lang || lang.status === "planned") notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <PlacementRunner code={lang.code} name={lang.name.it} nativeName={lang.nativeName} keyboard={lang.config.orthography.keyboard} />
    </div>
  );
}
