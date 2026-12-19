/**
 * Knowledge Map: every grammar/phonetics/lexical topic of a course with an acquisition
 * state computed from evidence, never from completion alone.
 *
 * Evidence per topic (first-try answers only, so retries after a correction do not inflate it):
 *   - mastery: exponential moving average of scores (learner-model.ts)
 *   - attempts and distinct study days
 *   - time span between the first and the last correct retrieval (retention)
 *
 * States (thresholds documented in docs/ARCHITECTURE.md § Knowledge Map):
 *   not_started   no evidence and its lesson never opened
 *   introduced    lesson opened, < 3 graded answers
 *   acquiring     ≥ 3 answers, mastery < 0.6
 *   consolidating mastery ≥ 0.6 but not yet stable
 *   acquired      mastery ≥ 0.8 with ≥ 6 answers on ≥ 2 different days
 *   advanced      mastery ≥ 0.9 with ≥ 10 answers, retrieved correctly over ≥ 7 days on ≥ 3 days
 */
import { and, asc, eq, like, sql } from "drizzle-orm";
import type { DB } from "@/server/db";
import * as s from "@/server/db/schema";
import { topicLabel } from "./learner-model";

export const KNOWLEDGE_STATES = ["not_started", "introduced", "acquiring", "consolidating", "acquired", "advanced"] as const;
export type KnowledgeState = (typeof KNOWLEDGE_STATES)[number];

export const STATE_LABEL: Record<KnowledgeState, string> = {
  not_started: "Non affrontato",
  introduced: "Introdotto",
  acquiring: "In acquisizione",
  consolidating: "In consolidamento",
  acquired: "Acquisito",
  advanced: "Padronanza avanzata",
};

export interface TopicEvidence {
  mastery: number | null;
  attempts: number;
  days: number;
  spanDays: number;
  lessonOpened: boolean;
}

export function classify(e: TopicEvidence): KnowledgeState {
  if (e.attempts === 0) return e.lessonOpened ? "introduced" : "not_started";
  if (e.attempts < 3) return "introduced";
  const m = e.mastery ?? 0;
  if (m < 0.6) return "acquiring";
  if (m >= 0.9 && e.attempts >= 10 && e.days >= 3 && e.spanDays >= 7) return "advanced";
  if (m >= 0.8 && e.attempts >= 6 && e.days >= 2) return "acquired";
  return "consolidating";
}

export interface KnowledgeNode {
  topic: string;
  label: string;
  domain: string;
  kind: "grammar" | "phonetics" | "vocabulary" | "communication";
  cefr: s.Cefr;
  lessonId: string;
  lessonTitle: string;
  skills: s.Skill[];
  state: KnowledgeState;
  evidence: TopicEvidence;
  /** Topics introduced earlier in the same domain: the foundations this one builds on. */
  prerequisites: string[];
}

const PHONETIC = /(aussprache|fonetika|pronunciation|pronunciacion|sonidos|alfavit|alphabet|intonaciya|spelling)/;
const VOCAB = /\.vocab\./;
const GRAMMAR = /(verb|verben|glagol|grammar|gramatica|artikel|articles|articulos|rod|nomen|kasus|padezh|sintaksis|satzbau|be\.|ser|pronouns|posesivos|syntax)/;

function kindOf(topic: string): KnowledgeNode["kind"] {
  if (VOCAB.test(topic)) return "vocabulary";
  if (PHONETIC.test(topic)) return "phonetics";
  if (GRAMMAR.test(topic)) return "grammar";
  return "communication";
}

export async function getKnowledgeMap(db: DB, userId: string, languageCode: string) {
  // Course structure: topics in course order with the lesson that introduces them.
  const rows = await db
    .select({ topics: s.exercises.topics, skill: s.exercises.skill, lessonId: s.lessons.id, lessonTitle: s.lessons.title, order: s.lessons.courseOrder, cefr: s.exercises.cefr })
    .from(s.exercises)
    .innerJoin(s.lessons, eq(s.lessons.id, s.exercises.lessonId))
    .where(like(s.lessons.id, `${languageCode}.%`))
    .orderBy(asc(s.lessons.courseOrder), asc(s.exercises.position));

  const first = new Map<string, { lessonId: string; lessonTitle: string; cefr: s.Cefr; order: number; skills: Set<s.Skill> }>();
  for (const r of rows) {
    for (const t of r.topics) {
      const f = first.get(t);
      if (f) f.skills.add(r.skill);
      else first.set(t, { lessonId: r.lessonId, lessonTitle: r.lessonTitle.it, cefr: r.cefr, order: r.order, skills: new Set([r.skill]) });
    }
  }

  const [mastery, opened, evidence] = await Promise.all([
    db.select().from(s.topicMastery).where(and(eq(s.topicMastery.userId, userId), eq(s.topicMastery.languageCode, languageCode))),
    db.select({ lessonId: s.lessonProgress.lessonId }).from(s.lessonProgress).where(eq(s.lessonProgress.userId, userId)),
    db.execute<{ topic: string; attempts: number; days: number; span_days: number }>(sql`
      select t.topic,
             count(*)::int as attempts,
             count(distinct date(a.created_at))::int as days,
             coalesce(extract(epoch from (max(a.created_at) filter (where a.verdict = 'correct') - min(a.created_at) filter (where a.verdict = 'correct'))) / 86400, 0)::float as span_days
      from ${s.exerciseAttempts} a, unnest(a.topics) as t(topic)
      where a.user_id = ${userId} and a.language_code = ${languageCode} and a.first_try and a.verdict <> 'skipped'
      group by t.topic`),
  ]);
  const masteryBy = new Map(mastery.map((m) => [m.topic, m.mastery]));
  const openedSet = new Set(opened.map((o) => o.lessonId));
  const evBy = new Map(evidence.rows.map((e) => [e.topic, e]));

  const nodes: KnowledgeNode[] = [];
  const seenByDomain = new Map<string, string[]>();
  for (const [topic, f] of [...first].sort((a, b) => a[1].order - b[1].order)) {
    const parts = topic.split(".");
    const domain = parts.slice(1, 2).join(".");
    const ev = evBy.get(topic);
    const e: TopicEvidence = {
      mastery: masteryBy.get(topic) ?? null,
      attempts: ev?.attempts ?? 0,
      days: ev?.days ?? 0,
      spanDays: Math.round((ev?.span_days ?? 0) * 10) / 10,
      lessonOpened: openedSet.has(f.lessonId),
    };
    const before = seenByDomain.get(domain) ?? [];
    nodes.push({
      topic,
      label: topicLabel(topic),
      domain,
      kind: kindOf(topic),
      cefr: f.cefr,
      lessonId: f.lessonId,
      lessonTitle: f.lessonTitle,
      skills: [...f.skills],
      state: classify(e),
      evidence: e,
      prerequisites: before.slice(-2),
    });
    seenByDomain.set(domain, [...before, topic]);
  }

  const counts = Object.fromEntries(KNOWLEDGE_STATES.map((st) => [st, nodes.filter((n) => n.state === st).length])) as Record<KnowledgeState, number>;
  return { nodes, counts };
}

/** Topics the learner has at least started to acquire — fed to the AI tutor as "what the learner knows". */
export async function knownTopics(db: DB, userId: string, languageCode: string) {
  const { nodes } = await getKnowledgeMap(db, userId, languageCode);
  return {
    solid: nodes.filter((n) => n.state === "acquired" || n.state === "advanced").map((n) => n.label),
    inProgress: nodes.filter((n) => n.state === "consolidating" || n.state === "acquiring").map((n) => n.label),
  };
}
