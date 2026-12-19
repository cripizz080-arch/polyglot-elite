/** Labels of the Examination Center, shared by server pages and client components. */
export type ExamSectionKey = "reading" | "listening" | "writing" | "speaking";

export const EXAM_SECTIONS: ExamSectionKey[] = ["reading", "listening", "writing", "speaking"];

export const EXAM_SECTION_LABEL: Record<ExamSectionKey, string> = {
  reading: "Comprensione scritta",
  listening: "Comprensione orale",
  writing: "Produzione scritta",
  speaking: "Produzione orale",
};

export const EXAM_SECTION_HINT: Record<ExamSectionKey, string> = {
  reading: "Un testo e le domande di comprensione. Puoi cambiare le risposte fino alla consegna.",
  listening: "Una registrazione da ascoltare al massimo due volte, senza trascrizione, e le domande.",
  writing: "Un testo da scrivere su una consegna, senza correttore e senza dizionario.",
  speaking: "Risposte registrate al microfono. Ogni risposta si registra una sola volta.",
};

/** What each level asks of the candidate (CEFR global scale, adapted). */
export const EXAM_LEVEL_NOTE: Record<string, string> = {
  A1: "Testi e conversazioni molto semplici su te stesso e la vita quotidiana; un breve messaggio.",
  A2: "Testi brevi e situazioni pratiche; un messaggio o una breve email.",
  B1: "Testi su argomenti familiari, racconti di esperienze; un'email o un breve testo personale.",
  B2: "Articoli e discussioni su temi concreti e astratti; un testo argomentativo o una lettera formale.",
  C1: "Testi lunghi e complessi, significati impliciti; un saggio o un articolo ben strutturato.",
  C2: "Testi di qualsiasi tipo, anche letterari o specialistici; un testo con piena padronanza di stile e registro.",
};

export const OUTCOME = {
  true: { label: "Superato", cls: "bg-accent text-accent-ink" },
  false: { label: "Non superato", cls: "bg-warn-soft text-ink" },
  null: { label: "Non determinato", cls: "bg-surface-2 text-muted" },
} as const;
