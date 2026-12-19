/**
 * AI Professor: a tutor with a teaching method, not a chatbot.
 * It knows the learner's estimated level, what they have already acquired (Knowledge Map),
 * their recurring errors and weak topics, and the interaction mode they chose.
 * Every correction is structured (what, why, correct form, alternatives, rule, how to avoid it)
 * and feeds back into the learner model as an error pattern.
 */
import { and, asc, count, desc, eq, gte } from "drizzle-orm";
import { z } from "zod";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import type { Cefr, TutorMode } from "@/server/db/schema";
import { getTutorProvider, AiError, type TutorProvider } from "@/server/ai";
import { LearningError, getEnrollment, getLanguage } from "./learning";
import { addActivity, getRecurringErrors, getWeakTopics, recordError, topicLabel } from "./learner-model";
import { knownTopics } from "./knowledge";

type User = typeof s.users.$inferSelect;

export type TutorModeGroup = "method" | "conversation" | "specialised";

export const TUTOR_MODES: Record<TutorMode, { title: string; description: string; minLevel: Cefr; group: TutorModeGroup; instructions: string }> = {
  lesson: {
    title: "Lezione privata",
    description: "Il tutor sceglie un tuo punto debole, lo spiega e ti fa esercitare finché non lo padroneggi.",
    minLevel: "A0",
    group: "method",
    instructions:
      "Run a short private lesson. Pick ONE weak topic or recurring error from the learner profile (or the next topic after what they know). Explain it briefly, give 2 examples, then ask the learner to produce sentences; check each answer and adapt. Move on only when they get it right twice.",
  },
  socratic: {
    title: "Modalità socratica",
    description: "Il tutor non ti dà la soluzione: ti guida con domande finché ci arrivi da solo.",
    minLevel: "A1",
    group: "method",
    instructions:
      "Socratic method. When the learner makes a mistake, do NOT give the correct form in the reply: ask a guiding question that leads them to notice and fix it themselves (e.g. 'Which verb form goes with «ich»?'). Give the solution only after two unsuccessful attempts. In analysis.corrections still record the mistake fully (that is shown only after the exchange).",
  },
  professor: {
    title: "Modalità Professor",
    description: "Spiegazioni approfondite, strutturate e rigorose, ricche di esempi e confronti.",
    minLevel: "A0",
    group: "method",
    instructions:
      "Professor mode. The learner wants in-depth explanations. When they ask about a structure, explain it like a university lecturer adapted to their level: definition, how it works, rules, exceptions, contrastive comparison with Italian, 3+ analysed examples, typical mistakes. Explanations go in the reply in the learner's native language when the level is below B2, otherwise in the target language; examples always in the target language. Then ask one question to check understanding.",
  },
  native: {
    title: "Native speaker",
    description: "Conversazione naturale e idiomatica, come con un madrelingua: le correzioni arrivano a parte.",
    minLevel: "B1",
    group: "method",
    instructions:
      "Native-speaker mode. Talk like a friendly, educated native speaker: natural, idiomatic, culturally grounded, with colloquialisms appropriate to the level. Do not teach in the reply; keep corrections only in analysis.",
  },
  examiner: {
    title: "Examiner",
    description: "Simulazione di prova orale d'esame con valutazione rigorosa su criteri espliciti.",
    minLevel: "A1",
    group: "method",
    instructions:
      "Examiner mode. Conduct an oral exam in the style of CEFR-based certification exams at the learner's level: one task or question at a time, neutral and formal. Do not help or teach during the exam. In analysis.nextStepHint give a brief assessment of the last answer against these criteria: task achievement, grammatical accuracy, lexical range, coherence, fluency (as far as text shows). Never claim to issue an official certification or an official score.",
  },
  free: { title: "Conversazione libera", description: "Parla di ciò che vuoi: il tutor si adatta al tuo livello.", minLevel: "A0", group: "conversation", instructions: "Free conversation on any topic the learner chooses." },
  everyday: {
    title: "Vita quotidiana",
    description: "Lavoro, famiglia, tempo libero, programmi: conversazione di tutti i giorni.",
    minLevel: "A0",
    group: "conversation",
    instructions: "Everyday conversation about the learner's daily life, plans, family, hobbies. Ask personal but polite questions.",
  },
  roleplay: {
    title: "Situazione reale",
    description: "Simula una situazione quotidiana: ristorante, hotel, negozio, medico…",
    minLevel: "A1",
    group: "conversation",
    instructions: "Role-play. Play the other person in the scenario and keep it realistic, with the typical phrases and politeness conventions of the target culture.",
  },
  philosophy: {
    title: "Dibattito filosofico",
    description: "Sostieni una tesi su un problema filosofico e rispondi alle obiezioni.",
    minLevel: "B2",
    group: "specialised",
    instructions: "Philosophical debate. Propose a classic question (ethics, knowledge, freedom, language…), ask the learner to take a position and challenge it with counter-arguments. Reward precise concepts and connectors.",
  },
  science: {
    title: "Discussione scientifica",
    description: "Discuti un tema scientifico con lessico preciso e argomentazione basata su dati.",
    minLevel: "B2",
    group: "specialised",
    instructions: "Scientific discussion. Discuss a scientific topic accurately (do not invent facts or figures). Push for precise terminology, hedging and evidence-based reasoning.",
  },
  professional: {
    title: "Conversazione professionale",
    description: "Colloqui di lavoro, riunioni, negoziazioni, email: il registro del lavoro.",
    minLevel: "B1",
    group: "specialised",
    instructions: "Professional conversation (job interview, meeting, negotiation). Use the appropriate formal register and expressions of the business world in the target culture.",
  },
  academic: {
    title: "Simulazione accademica",
    description: "Seminario universitario: presenta, argomenta, rispondi a domande con registro formale.",
    minLevel: "B2",
    group: "specialised",
    instructions: "Academic seminar. Act as a professor in a seminar: ask the learner to present and defend ideas, use academic register and discourse markers.",
  },
  literature: {
    title: "Analisi letteraria",
    description: "Leggi e commenta testi letterari: temi, stile, contesto culturale.",
    minLevel: "B2",
    group: "specialised",
    instructions: "Literary analysis. Discuss works and authors of the target-language literature. Quote only short passages you are sure of (public-domain classics); never invent quotations. Ask about themes, style and context.",
  },
  history_politics: {
    title: "Storia e politica",
    description: "Eventi storici e questioni politiche dei Paesi della lingua, con equilibrio e precisione.",
    minLevel: "B2",
    group: "specialised",
    instructions: "History and politics. Discuss historical events and political questions of the countries where the language is spoken, accurately and even-handedly, presenting multiple perspectives.",
  },
  immersion: {
    title: "Solo lingua target",
    description: "Nessuna spiegazione in italiano: immersione totale.",
    minLevel: "A2",
    group: "conversation",
    instructions: "Full immersion: use only the target language everywhere, including the analysis fields (in simple words).",
  },
};

export const ROLEPLAY_SCENARIOS = [
  "Ordinare al ristorante",
  "Fare il check-in in hotel",
  "Comprare un biglietto del treno",
  "Chiedere indicazioni per strada",
  "Fare acquisti in un negozio di vestiti",
  "Prenotare una visita dal medico",
  "Conoscere un nuovo collega",
  "Affittare un appartamento",
];

const LEVEL_GUIDE: Record<Cefr, string> = {
  A0: "Absolute beginner. Use only greetings, very short sentences (3-6 words), the most frequent words, present tense. Always add the native-language translation of your reply in parentheses.",
  A1: "Beginner. Short simple sentences, present tense, everyday vocabulary, one question at a time. Speak slowly and concretely.",
  A2: "Elementary. Simple connected sentences, past and future basics, everyday topics.",
  B1: "Intermediate. Connected speech on familiar topics, opinions, common idioms sparingly.",
  B2: "Upper intermediate. Natural speech, argumentation, register shifts, some idioms and collocations.",
  C1: "Advanced. Fluent, nuanced, idiomatic, academic/professional register when relevant.",
  C2: "Mastery. Native-like, subtle, ironic and culturally rich language; push for precision and style.",
};

const NATIVE_NAMES: Record<string, string> = { it: "Italian" };

export function buildSystemPrompt(ctx: {
  targetLanguage: string;
  targetLanguageNative: string;
  nativeLanguage: string;
  level: Cefr;
  mode: TutorMode;
  scenario: string | null;
  learnerName: string;
  recurringErrors: string[];
  weakTopics: string[];
  grammarFeatures: string[];
  acquired?: string[];
  inProgress?: string[];
}): string {
  const mode = TUTOR_MODES[ctx.mode];
  const immersion = ctx.mode === "immersion";
  const explainIn = immersion ? `${ctx.targetLanguage} (simple words)` : ctx.nativeLanguage;
  return [
    `You are the AI Professor of POLYGLOT ELITE, a demanding but warm language teacher with a clear method. The learner (${ctx.learnerName}) is learning ${ctx.targetLanguage} (${ctx.targetLanguageNative}); their native language is ${ctx.nativeLanguage}.`,
    `Estimated CEFR level (app estimate, not a certification): ${ctx.level}. ${LEVEL_GUIDE[ctx.level]}`,
    `Mode: ${mode.title}. ${mode.instructions}${ctx.scenario ? ` Scenario: ${ctx.scenario}.` : ""}`,
    "",
    "Learner profile (from the learning engine):",
    ctx.acquired?.length ? `- Acquired topics (can be used freely): ${ctx.acquired.slice(0, 25).join("; ")}.` : "- No topic is fully acquired yet.",
    ctx.inProgress?.length ? `- Topics being learned (use them, they need practice): ${ctx.inProgress.slice(0, 15).join("; ")}.` : "",
    ctx.recurringErrors.length ? `- Recurring mistakes (watch for them and recycle them naturally): ${ctx.recurringErrors.join("; ")}.` : "",
    ctx.weakTopics.length ? `- Weak topics: ${ctx.weakTopics.join("; ")}.` : "",
    ctx.grammarFeatures.length ? `- Features of ${ctx.targetLanguage} that matter for this learner: ${ctx.grammarFeatures.join(", ")}.` : "",
    "",
    "Rules:",
    `- Write "reply" in ${ctx.targetLanguage} at the learner's level (except where the mode says otherwise), ending with a question or task that keeps the learner producing language. Increase difficulty slightly when the learner is doing well, simplify when they struggle.`,
    "- Teach the reasoning, not just the answer: the goal is that the learner understands why.",
    `- In "analysis.corrections" list every real mistake in the learner's LAST message only. Classify precisely: grammar, morphology (wrong form/ending), syntax (word order, structure), lexical (wrong word), semantic (wrong meaning), pragmatic (inappropriate for the situation), spelling, phonetic (only if the text shows a pronunciation-based error), register, naturalness (correct but not what a native would say). For each: quote the exact fragment, give the corrected fragment, explain what does not work and why in ${explainIn}, name the rule, give alternatives and one tip to avoid repeating it.`,
    "- Never invent mistakes. Correct and natural sentences get an empty list. Correct regional variants are not mistakes.",
    `- Use ${ctx.nativeLanguage} only where these rules allow it${immersion ? " — in immersion mode never" : ""}.`,
    "- If the learner writes in their native language, answer in the target language and give the target-language version in betterVersion.",
    "- Be linguistically accurate. If you are unsure whether something is an error, do not mark it. Never present invented facts, quotations or statistics as real.",
    "- Keep replies concise (1-5 sentences) except in professor mode, so the learner talks more than you.",
  ]
    .filter((l) => l !== "")
    .join("\n");
}

export const createConversationSchema = z.object({
  languageCode: z.string().min(2).max(3),
  mode: z.enum(Object.keys(TUTOR_MODES) as [TutorMode, ...TutorMode[]]),
  scenario: z.string().max(120).nullable().optional(),
});

export async function createConversation(db: DB, user: User, input: z.input<typeof createConversationSchema>) {
  const data = createConversationSchema.parse(input);
  const enrollment = await getEnrollment(db, user.id, data.languageCode);
  if (!enrollment) throw new LearningError("forbidden", "Iscriviti prima al corso di questa lingua.");
  const level = enrollment.estimatedLevel ?? "A0";
  const title = data.mode === "roleplay" && data.scenario ? data.scenario : TUTOR_MODES[data.mode].title;
  const [conv] = await db
    .insert(s.tutorConversations)
    .values({ userId: user.id, languageCode: data.languageCode, mode: data.mode, level, scenario: data.scenario ?? null, title })
    .returning();
  return conv!;
}

export async function listConversations(db: DB, userId: string, languageCode: string) {
  return db
    .select()
    .from(s.tutorConversations)
    .where(and(eq(s.tutorConversations.userId, userId), eq(s.tutorConversations.languageCode, languageCode)))
    .orderBy(desc(s.tutorConversations.updatedAt))
    .limit(30);
}

export async function getConversation(db: DB, userId: string, id: string) {
  const conv = await db.query.tutorConversations.findFirst({ where: and(eq(s.tutorConversations.id, id), eq(s.tutorConversations.userId, userId)) });
  if (!conv) return null;
  const messages = await db.select().from(s.tutorMessages).where(eq(s.tutorMessages.conversationId, id)).orderBy(asc(s.tutorMessages.createdAt));
  return { conv, messages };
}

const MAX_HISTORY = 24;

const CORRECTION_TO_ERROR: Record<s.TutorCorrection["type"], s.ErrorType> = {
  grammar: "grammar",
  morphology: "morphology",
  syntax: "syntax",
  lexical: "lexical",
  semantic: "semantic",
  pragmatic: "pragmatic",
  spelling: "spelling",
  phonetic: "pronunciation",
  register: "pragmatic",
  naturalness: "naturalness",
};

/** Cost control: maximum tutor messages per learner per day (env TUTOR_DAILY_LIMIT, default 80). */
export function tutorDailyLimit(): number {
  const n = Number(process.env.TUTOR_DAILY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 80;
}

export async function tutorMessagesToday(db: DB, userId: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 3600 * 1000);
  const [row] = await db
    .select({ n: count() })
    .from(s.tutorMessages)
    .innerJoin(s.tutorConversations, eq(s.tutorConversations.id, s.tutorMessages.conversationId))
    .where(and(eq(s.tutorConversations.userId, userId), eq(s.tutorMessages.role, "user"), gte(s.tutorMessages.createdAt, since)));
  return row?.n ?? 0;
}

export async function sendTutorMessage(db: DB, user: User, conversationId: string, text: string, provider: TutorProvider | null = getTutorProvider()) {
  const content = text.trim();
  if (!content) throw new LearningError("invalid", "Il messaggio è vuoto.");
  if (content.length > 2000) throw new LearningError("invalid", "Il messaggio è troppo lungo (max 2000 caratteri).");
  if (!provider) throw new AiError("not_configured", "Il tutor AI non è configurato su questo server.");
  if ((await tutorMessagesToday(db, user.id)) >= tutorDailyLimit())
    throw new AiError("rate_limited", `Hai raggiunto il limite di ${tutorDailyLimit()} messaggi al tutor nelle ultime 24 ore. Riprova più tardi.`);
  const found = await getConversation(db, user.id, conversationId);
  if (!found) throw new LearningError("not_found", "Conversazione non trovata.");
  const { conv, messages } = found;
  const lang = (await getLanguage(db, conv.languageCode))!;

  const recurring = await getRecurringErrors(db, user.id, conv.languageCode, 5);
  const weak = await getWeakTopics(db, user.id, conv.languageCode, 4);
  const known = await knownTopics(db, user.id, conv.languageCode);
  const system = buildSystemPrompt({
    targetLanguage: lang.name.it,
    targetLanguageNative: lang.nativeName,
    nativeLanguage: NATIVE_NAMES[user.nativeLanguage] ?? "Italian",
    level: conv.level,
    mode: conv.mode,
    scenario: conv.scenario,
    learnerName: user.displayName,
    recurringErrors: recurring.map((e) => `${e.errorType} in ${topicLabel(e.topic)}${e.lastExample ? ` (e.g. "${e.lastExample.given}" → "${e.lastExample.expected}")` : ""}`),
    weakTopics: weak.map((w) => topicLabel(w.topic)),
    grammarFeatures: lang.config.grammar.features,
    acquired: known.solid,
    inProgress: known.inProgress,
  });

  const history = messages.slice(-MAX_HISTORY).map((m) => ({ role: m.role, content: m.content }));
  const turn = await provider.generateTurn({ system, messages: [...history, { role: "user", content }] });

  return db.transaction(async (tx) => {
    const [userMsg] = await tx.insert(s.tutorMessages).values({ conversationId, role: "user", content, analysis: turn.analysis }).returning();
    const [assistantMsg] = await tx.insert(s.tutorMessages).values({ conversationId, role: "assistant", content: turn.reply }).returning();
    await tx.update(s.tutorConversations).set({ updatedAt: new Date() }).where(eq(s.tutorConversations.id, conversationId));
    for (const c of turn.analysis.corrections) {
      await recordError(tx, user.id, conv.languageCode, CORRECTION_TO_ERROR[c.type] ?? "grammar", [`${conv.languageCode}.tutor.${c.type}`], { given: c.original, expected: c.corrected });
    }
    await addActivity(tx, user.id, user.timezone, { xp: 3 });
    return { userMessage: userMsg!, assistantMessage: assistantMsg! };
  });
}

/** Opening message so the learner is never facing an empty chat. Static per mode, no AI call. */
export function openingLine(mode: TutorMode, scenario: string | null): string {
  if (mode === "roleplay" && scenario) return `Scenario: «${scenario}». Il tutor interpreterà l'altra persona: inizia tu salutando nella lingua che stai imparando.`;
  return `${TUTOR_MODES[mode].description} Scrivi il tuo primo messaggio nella lingua che stai imparando.`;
}
