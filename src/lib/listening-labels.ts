/**
 * Italian labels and study advice for the Listening Lab, shared by the server (analysis) and the
 * client (player, list). The Record types make a missing label a compile error.
 */
import type { LISTENING_GENRES, LISTENING_PACES, LISTENING_TASKS } from "@/content/types";

export type ListeningKind = (typeof LISTENING_TASKS)[number];

export const LISTENING_GENRE_LABEL: Record<(typeof LISTENING_GENRES)[number], string> = {
  dialogue: "Dialogo",
  monologue: "Monologo",
  announcement: "Annuncio",
  interview: "Intervista",
  news: "Notiziario",
  lecture: "Lezione",
  voicemail: "Messaggio vocale",
  podcast: "Podcast",
  story: "Racconto",
};

export const PACE_LABEL: Record<(typeof LISTENING_PACES)[number], string> = {
  slow: "eloquio lento",
  natural: "velocità naturale",
  fast: "eloquio rapido",
};

export const KIND_LABEL: Record<ListeningKind, string> = {
  gist: "Comprensione generale",
  detail: "Comprensione dettagliata",
  conversation: "Comprensione della conversazione",
  inference: "Informazioni implicite",
  words: "Riconoscimento delle parole",
  dictation: "Dettato",
};

/** Study advice for the weakest kind of task: how to listen differently, not just "try again". */
export const KIND_ADVICE: Record<ListeningKind, string> = {
  gist: "Al primo ascolto non fermarti sulle parole che non capisci: cerca chi parla, dove si trova e perché. Rispondi alla domanda generale prima di riascoltare.",
  detail: "Leggi le domande prima di ascoltare, così sai quali informazioni cercare (numeri, orari, nomi). Al secondo ascolto concentrati solo su quelle.",
  conversation: "Segui i turni di parola: ogni voce ha un nome e un ruolo. Chiediti che cosa vuole ciascuno e se alla fine sono d'accordo.",
  inference: "Le risposte implicite stanno nel tono, nelle esitazioni e in ciò che non viene detto. Chiediti: perché lo dice in questo modo? Che cosa lascia capire?",
  words: "Nel parlato le parole si fondono: ascolta la frase intera a velocità ridotta, poi a velocità normale, e cerca l'accento tonico di ogni parola.",
  dictation: "Ascolta la frase intera una volta senza scrivere, poi scrivi a blocchi di 3-4 parole. Alla fine rileggi controllando accordi, desinenze e accenti.",
};

/** "1:05" from milliseconds. */
export function formatClock(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
