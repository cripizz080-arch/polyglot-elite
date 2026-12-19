import { z } from "zod";
import { searchDictionary } from "@/server/services/dashboard";
import { authed } from "@/server/http/handler";

export const GET = authed(z.object({ lang: z.string().min(2).max(3), q: z.string().max(80) }), async ({ db, user, body }) => {
  const rows = await searchDictionary(db, body.lang, body.q, user.id);
  return {
    results: rows.map(({ vocab, lesson }) => ({
      id: vocab.id,
      term: vocab.term,
      reading: vocab.reading,
      partOfSpeech: vocab.partOfSpeech,
      gender: vocab.gender,
      ipa: vocab.ipa,
      details: vocab.details,
      translation: vocab.translation[user.nativeLanguage] ?? vocab.translation.it,
      example: vocab.example,
      exampleTranslation: vocab.exampleTranslation ? (vocab.exampleTranslation[user.nativeLanguage] ?? vocab.exampleTranslation.it) : null,
      notes: vocab.notes ? (vocab.notes[user.nativeLanguage] ?? vocab.notes.it) : null,
      lesson: lesson ? { id: lesson.id, title: lesson.title[user.nativeLanguage] ?? lesson.title.it } : null,
    })),
  };
});
