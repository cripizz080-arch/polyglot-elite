import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import * as s from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import { getReading } from "@/server/services/reading";
import { LearningError } from "@/server/services/learning";
import { LinkButton, Notice } from "@/components/ui";
import { Reader } from "./reader";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const id = decodeURIComponent((await params).id);
  const row = await getDb().query.readings.findFirst({ where: eq(s.readings.id, id), columns: { title: true } });
  return { title: row ? `${row.title} (Reading Studio)` : "Reading Studio" };
}

export default async function ReadingPage({ params }: Params) {
  const user = await requireUser();
  const id = decodeURIComponent((await params).id);
  const result = await getReading(getDb(), user, id).catch((e: unknown) => {
    if (e instanceof LearningError && (e.code === "not_found" || e.code === "forbidden")) return e;
    throw e;
  });
  if (result instanceof LearningError) {
    if (result.code === "not_found") notFound();
    return (
      <div className="max-w-xl">
        <Link href="/reading" className="text-sm text-muted hover:text-ink">
          Reading Studio
        </Link>
        <div className="mt-6">
          <Notice tone="warn" title="Questo testo è di una lingua che non stai studiando">
            {result.message}
          </Notice>
        </div>
        <LinkButton href="/languages" className="mt-6">
          Vai alle tue lingue
        </LinkButton>
      </div>
    );
  }
  return <Reader data={result} />;
}
