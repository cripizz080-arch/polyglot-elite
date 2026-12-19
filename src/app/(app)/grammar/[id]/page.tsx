import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/server/db";
import { getLessonContext } from "@/server/services/learning";
import { requireUser } from "@/server/auth/session";
import { Theory } from "@/components/theory";
import { CefrTag, LinkButton } from "@/components/ui";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const ctx = await getLessonContext(getDb(), decodeURIComponent((await params).id));
  return { title: ctx ? `${ctx.lesson.title.it} (teoria)` : "Teoria" };
}

export default async function GrammarTopic({ params }: Params) {
  await requireUser();
  const id = decodeURIComponent((await params).id);
  const ctx = await getLessonContext(getDb(), id);
  if (!ctx || ctx.lesson.explanation.length === 0) notFound();
  const { lesson, language: lang } = ctx;
  return (
    <article className="max-w-3xl">
      <Link href="/grammar" className="text-sm text-muted hover:text-ink">
        Grammar Academy
      </Link>
      <header className="mt-4 mb-8">
        <p className="mb-3 flex items-center gap-2 text-sm text-muted">
          <CefrTag level={ctx.level.cefr} /> {ctx.unit.title.it}
        </p>
        <h1 className="font-serif text-[2.25rem] leading-tight font-semibold tracking-tight">{lesson.title.it}</h1>
        <ul className="mt-4 flex flex-col gap-1 text-[0.9375rem] text-muted">
          {lesson.objectives.map((o) => (
            <li key={o.it}>{o.it}</li>
          ))}
        </ul>
      </header>
      <Theory blocks={lesson.explanation} langCode={lang.code} locale={lang.config.speech.locale} />
      <div className="mt-12 border-t border-rule pt-6">
        <p className="mb-3 text-[0.9375rem]">Hai letto la teoria: ora verifica di saperla usare.</p>
        <LinkButton href={`/lesson/${lesson.id}`}>Vai agli esercizi della lezione</LinkButton>
      </div>
    </article>
  );
}
