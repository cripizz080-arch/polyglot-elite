import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import * as s from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import { getCourseMap, getEnrollment, getLessonContext } from "@/server/services/learning";
import { ACHIEVEMENTS } from "@/server/services/learner-model";
import { Theory } from "@/components/theory";
import { CefrTag, LinkButton, Notice, SKILL_LABEL } from "@/components/ui";
import { LessonStarter } from "./lesson-starter";
import { BookmarkButton } from "@/components/bookmark-button";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const ctx = await getLessonContext(getDb(), decodeURIComponent((await params).id));
  return { title: ctx?.lesson.title.it ?? "Lezione" };
}

export default async function LessonPage({ params }: Params) {
  const id = decodeURIComponent((await params).id);
  const user = await requireUser();
  const db = getDb();
  const ctx = await getLessonContext(db, id);
  if (!ctx) notFound();
  const lang = ctx.language;
  const enrollment = await getEnrollment(db, user.id, lang.code);
  const map = enrollment ? await getCourseMap(db, user.id, lang.code) : null;
  const entry = map?.levels.flatMap((l) => l.modules.flatMap((m) => m.units.flatMap((u) => u.lessons))).find((l) => l.id === id);
  const bookmarked = !!(await db.query.bookmarks.findFirst({ where: and(eq(s.bookmarks.userId, user.id), eq(s.bookmarks.kind, "lesson"), eq(s.bookmarks.refId, id)) }));
  const { lesson } = ctx;
  const isTest = lesson.kind === "unit_test";

  return (
    <article>
      <header className="mb-8 max-w-3xl">
        <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted">
          <CefrTag level={ctx.level.cefr} />
          <span>
            {lang.name.it}, {ctx.unit.title.it}
          </span>
        </p>
        <h1 className="font-serif text-[2.25rem] leading-tight font-semibold tracking-tight">{lesson.title.it}</h1>
        <p className="mt-2 text-sm text-muted">
          {isTest ? "Verifica di fine unità" : "Lezione"}, circa {lesson.estimatedMinutes} minuti. Competenze: {lesson.skills.map((k) => SKILL_LABEL[k]).join(", ")}.
        </p>
        <div className="mt-4 flex gap-2">
          <BookmarkButton kind="lesson" refId={id} initial={bookmarked} />
        </div>
      </header>

      {!enrollment ? (
        <Notice tone="warn">
          Non sei iscritto al corso di {lang.name.it.toLowerCase()}. <LinkButton href="/languages" variant="ghost">Vai alle lingue</LinkButton>
        </Notice>
      ) : entry?.status === "locked" ? (
        <>
          <Notice tone="info" title="Lezione non ancora sbloccata">
            Le lezioni si sbloccano in ordine, superando la precedente con il punteggio richiesto. Puoi comunque leggerne la teoria qui sotto.
          </Notice>
          {lesson.explanation.length > 0 && (
            <div className="mt-10">
              <Theory blocks={lesson.explanation} langCode={lang.code} locale={lang.config.speech.locale} />
            </div>
          )}
        </>
      ) : (
        <LessonStarter
          lessonId={id}
          keyboard={lang.config.orthography.keyboard}
          achievements={ACHIEVEMENTS}
          isTest={isTest}
          passThreshold={lesson.passThreshold}
          objectives={lesson.objectives.map((o) => o.it)}
          bestScore={entry?.bestScore ?? null}
          hasTheory={lesson.explanation.length > 0}
        >
          <Theory blocks={lesson.explanation} langCode={lang.code} locale={lang.config.speech.locale} />
        </LessonStarter>
      )}
    </article>
  );
}
