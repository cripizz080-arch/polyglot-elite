/**
 * Italian labels of the Writing Lab and the Speaking Studio, shared by server and client.
 * Record types make a missing label a compile error.
 */
import type { REGISTERS, SPEAKING_KINDS, WRITING_GENRES } from "@/content/types";

export const WRITING_GENRE_LABEL: Record<(typeof WRITING_GENRES)[number], string> = {
  sentences: "Frasi",
  paragraph: "Paragrafo",
  message: "Messaggio",
  email: "Email",
  formal_letter: "Lettera formale",
  story: "Racconto",
  summary: "Riassunto",
  article: "Articolo",
  review: "Recensione",
  argumentative: "Testo argomentativo",
  essay: "Saggio",
  report: "Relazione",
};

export const REGISTER_LABEL: Record<(typeof REGISTERS)[number], string> = {
  informal: "registro informale",
  neutral: "registro neutro",
  formal: "registro formale",
  academic: "registro accademico",
};

export const SPEAKING_KIND_LABEL: Record<(typeof SPEAKING_KINDS)[number], string> = {
  read_aloud: "Lettura ad alta voce",
  answer: "Domande a sorpresa",
  describe: "Descrizione",
  monologue: "Esposizione",
  argue: "Argomentazione",
  roleplay: "Conversazione simulata",
};

/** Colour of each error category in highlights and legends: fixed order, never by rank. */
export const CATEGORY_STYLE: Record<string, { mark: string; dot: string }> = {
  grammar: { mark: "bg-danger-soft decoration-danger", dot: "bg-danger" },
  syntax: { mark: "bg-danger-soft decoration-danger", dot: "bg-danger" },
  lexical: { mark: "bg-warn-soft decoration-warn", dot: "bg-warn" },
  register: { mark: "bg-warn-soft decoration-warn", dot: "bg-warn" },
  coherence: { mark: "bg-warn-soft decoration-warn", dot: "bg-warn" },
  spelling: { mark: "bg-accent-soft decoration-accent", dot: "bg-accent" },
  punctuation: { mark: "bg-accent-soft decoration-accent", dot: "bg-accent" },
  style: { mark: "bg-surface-2 decoration-muted", dot: "bg-muted" },
};

export const CRITERION_LABEL: Record<string, string> = {
  task: "Svolgimento della consegna",
  coherence: "Coerenza e coesione",
  vocabulary: "Lessico",
  grammar: "Grammatica",
  register: "Registro",
  fluency: "Fluidità",
  pronunciation: "Pronuncia",
  appropriateness: "Adeguatezza",
};

export type SpeakingCriterionKey = "grammar" | "vocabulary" | "fluency" | "coherence" | "pronunciation" | "appropriateness";

/** Criteria of the Speaking Studio, in the order they are shown. */
export const SPEAKING_CRITERION_LABEL: Record<SpeakingCriterionKey, string> = {
  grammar: "Grammatica",
  vocabulary: "Lessico",
  fluency: "Fluidità",
  coherence: "Coerenza",
  pronunciation: "Pronuncia",
  appropriateness: "Adeguatezza",
};
export const SPEAKING_CRITERIA = Object.keys(SPEAKING_CRITERION_LABEL) as SpeakingCriterionKey[];
