import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import * as s from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import { getListening, PLAYBACK_RATES } from "@/server/services/listening";
import { LearningError } from "@/server/services/learning";
import { LinkButton, Notice } from "@/components/ui";
import { Player } from "./player";

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ rate?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const id = decodeURIComponent((await params).id);
  const row = await getDb().query.listenings.findFirst({ where: eq(s.listenings.id, id), columns: { title: true } });
  return { title: row ? `${row.title} (Listening Lab)` : "Listening Lab" };
}

export default async function ListeningPage({ params, searchParams }: Params) {
  const user = await requireUser();
  const id = decodeURIComponent((await params).id);
  const requested = Number((await searchParams).rate);
  const initialRate = (PLAYBACK_RATES as readonly number[]).includes(requested) ? requested : 1;
  const result = await getListening(getDb(), user, id).catch((e: unknown) => {
    if (e instanceof LearningError && (e.code === "not_found" || e.code === "forbidden")) return e;
    throw e;
  });
  if (result instanceof LearningError) {
    if (result.code === "not_found") notFound();
    return (
      <div className="max-w-xl">
        <Link href="/listening" className="text-sm text-muted hover:text-ink">
          Listening Lab
        </Link>
        <div className="mt-6">
          <Notice tone="warn" title="Questo ascolto è di una lingua che non stai studiando">
            {result.message}
          </Notice>
        </div>
        <LinkButton href="/languages" className="mt-6">
          Vai alle tue lingue
        </LinkButton>
      </div>
    );
  }
  return <Player data={result} initialRate={initialRate} />;
}
