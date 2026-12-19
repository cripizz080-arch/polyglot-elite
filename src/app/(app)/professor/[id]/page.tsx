import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { getTutorProvider } from "@/server/ai";
import { getLanguage } from "@/server/services/learning";
import { getConversation, openingLine, TUTOR_MODES } from "@/server/services/tutor";
import { Chat } from "./chat";

export const metadata: Metadata = { title: "Conversazione con il tutor" };

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = getDb();
  const found = await getConversation(db, user.id, id);
  if (!found) notFound();
  const { conv, messages } = found;
  const lang = (await getLanguage(db, conv.languageCode))!;
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/professor" className="text-sm text-muted hover:text-ink">
        AI Professor
      </Link>
      <header className="mt-3 mb-6">
        <h1 className="font-serif text-2xl font-semibold">{conv.title}</h1>
        <p className="text-sm text-muted">
          {TUTOR_MODES[conv.mode].title}, {lang.name.it.toLowerCase()} livello {conv.level}
        </p>
      </header>
      <Chat
        conversationId={conv.id}
        mode={conv.mode}
        langCode={lang.code}
        locale={lang.config.speech.locale}
        keyboard={lang.config.orthography.keyboard}
        opening={openingLine(conv.mode, conv.scenario)}
        configured={getTutorProvider() !== null}
        initial={messages.map((m) => ({ id: m.id, role: m.role, content: m.content, analysis: m.analysis ?? null }))}
      />
    </div>
  );
}
