/**
 * Human-readable (Italian) labels for topic tags such as "ru.sintaksis.bez-svyazki".
 *
 * Sources, in order:
 *   1. the course's curated `topicLabels` (every authored tag must have one: content:validate enforces it);
 *   2. generated vocabulary topics "<lang>.vocab.<unit-id>", labelled with the unit title;
 *   3. tutor topics "<lang>.tutor.<correction-type>", recorded by the AI Professor;
 *   4. lab topics "<lang>.writing.<category>" and "<lang>.speaking.<category>" (Writing Lab, Speaking Studio).
 * Unknown tags fall back to a readable version of the slug, so a missing label never breaks a page.
 */
import { COURSES } from "./registry";

const TUTOR_TOPIC: Record<string, string> = {
  grammar: "grammatica",
  morphology: "morfologia",
  syntax: "sintassi",
  lexical: "lessico",
  semantic: "significato",
  pragmatic: "pragmatica",
  spelling: "ortografia",
  phonetic: "pronuncia",
  register: "registro",
  naturalness: "naturalezza",
  punctuation: "punteggiatura",
  coherence: "coerenza",
  style: "stile",
  fluency: "fluidità",
  pronunciation: "pronuncia",
  vocabulary: "lessico",
};

let cache: Map<string, string> | null = null;

function build(): Map<string, string> {
  const m = new Map<string, string>();
  for (const c of COURSES) {
    for (const [tag, label] of Object.entries(c.topicLabels ?? {})) m.set(tag, label);
    for (const level of c.levels) {
      for (const mod of level.modules ?? []) {
        for (const unit of mod.units) m.set(`${c.code}.vocab.${unit.id}`, `Lessico: ${unit.title.it}`);
      }
    }
  }
  return m;
}

export function topicLabel(topic: string): string {
  cache ??= build();
  const known = cache.get(topic);
  if (known) return known;
  const parts = topic.split(".");
  if (parts[1] === "tutor" && parts[2]) return `Conversazioni con il tutor: ${TUTOR_TOPIC[parts[2]] ?? parts[2]}`;
  if (parts[1] === "writing" && parts[2]) return `Scrittura: ${TUTOR_TOPIC[parts[2]] ?? parts[2]}`;
  if (parts[1] === "speaking" && parts[2]) return `Parlato: ${TUTOR_TOPIC[parts[2]] ?? parts[2]}`;
  return parts.slice(1).map((p) => p.replace(/-/g, " ")).join(", ");
}
