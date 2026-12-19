import type { READING_GENRES } from "@/content/types";

/** Every genre needs an Italian label: the type makes a missing one a compile error. */
export const GENRE_LABEL: Record<(typeof READING_GENRES)[number], string> = {
  narrative: "Racconto",
  dialogue: "Dialogo",
  article: "Articolo",
  email: "Email",
  letter: "Lettera",
  informative: "Testo informativo",
  biography: "Biografia",
  history: "Testo storico",
  philosophy: "Testo filosofico",
  science: "Divulgazione scientifica",
  literary: "Testo letterario",
  argumentative: "Testo argomentativo",
  essay: "Saggio",
  interview: "Intervista",
  blog: "Blog",
};

export const NOTE_LABEL: Record<string, string> = {
  grammar: "Grammatica",
  vocabulary: "Lessico",
  culture: "Cultura",
  style: "Stile",
};
