import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import * as s from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import { getSpeakingTask } from "@/server/services/speaking";
import { getLanguage, LearningError } from "@/server/services/learning";
import { LinkButton, Notice } from "@/components/ui";
import { Studio } from "./studio";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const id = decodeURIComponent((await params).id);
  const row = await getDb().query.speakingTasks.findFirst({ where: eq(s.speakingTasks.id, id), columns: { data: true } });
  return { title: row ? `${row.data.title.it} (Speaking Studio)` : "Speaking Studio" };
}

export default async function SpeakingTaskPage({ params }: Params) {
  const user = await requireUser();
  const id = decodeURIComponent((await params).id);
  const db = getDb();
  const result = await getSpeakingTask(db, user, id).catch((e: unknown) => {
    if (e instanceof LearningError && (e.code === "not_found" || e.code === "forbidden")) return e;
    throw e;
  });
  if (result instanceof LearningError) {
    if (result.code === "not_found") notFound();
    return (
      <div className="max-w-xl">
        <Link href="/speaking" className="text-sm text-muted hover:text-ink">
          Speaking Studio
        </Link>
        <div className="mt-6">
          <Notice tone="warn" title="Questo compito è di una lingua che non stai studiando">
            {result.message}
          </Notice>
        </div>
        <LinkButton href="/languages" className="mt-6">
          Vai alle tue lingue
        </LinkButton>
      </div>
    );
  }
  const lang = (await getLanguage(db, id.split(".")[0]!))!;
  return <Studio taskId={id} initial={result} language={{ code: lang.code, name: lang.name.it, locale: lang.config.speech.locale }} />;
}
