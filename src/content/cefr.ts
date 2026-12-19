/**
 * Language-independent CEFR descriptors (adapted from the CEFR global scale and
 * the 2020 Companion Volume). Each course reuses them as level objectives and adds
 * its own, language-specific progression (modules → units → lessons).
 */
import type { Cefr } from "@/server/db/schema";
import type { CanDo, LevelDef, LocalizedText, ModuleDef } from "./types";

export const CEFR_ORDER: Cefr[] = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];

export const cefrIndex = (l: Cefr) => CEFR_ORDER.indexOf(l);

export const CEFR_META: Record<Cefr, { title: LocalizedText; description: LocalizedText; canDo: CanDo[] }> = {
  A0: {
    title: { it: "Fondamenta (Pre-A1)" },
    description: { it: "Sistema di scrittura, suoni, saluti, numeri e prime frasi." },
    canDo: [
      { skill: "reading", text: { it: "Riconosco lettere/caratteri e leggo parole molto comuni." } },
      { skill: "listening", text: { it: "Riconosco suoni, saluti e numeri pronunciati lentamente." } },
      { skill: "speaking", text: { it: "Saluto, dico il mio nome e uso formule di cortesia." } },
      { skill: "writing", text: { it: "Scrivo il mio nome e parole isolate senza errori di grafia." } },
      { skill: "grammar", text: { it: "Uso frasi fisse e la struttura di base di una frase semplice." } },
      { skill: "vocabulary", text: { it: "Conosco circa 100 parole di uso immediato." } },
    ],
  },
  A1: {
    title: { it: "Principiante (Breakthrough)" },
    description: { it: "Presentarsi, vita quotidiana, acquisti, luoghi e domande semplici." },
    canDo: [
      { skill: "reading", text: { it: "Capisco testi brevissimi: cartelli, moduli, messaggi semplici." } },
      { skill: "listening", text: { it: "Capisco domande personali e istruzioni lente e chiare." } },
      { skill: "speaking", text: { it: "Faccio e rispondo a domande su me stesso, la famiglia, i luoghi." } },
      { skill: "writing", text: { it: "Compilo un modulo e scrivo un messaggio breve con frasi semplici." } },
      { skill: "grammar", text: { it: "Uso il presente, l'accordo di base e le domande." } },
      { skill: "vocabulary", text: { it: "Conosco circa 500 parole su temi quotidiani." } },
    ],
  },
  A2: {
    title: { it: "Elementare (Waystage)" },
    description: { it: "Raccontare esperienze semplici, descrivere, passato e futuro." },
    canDo: [
      { skill: "reading", text: { it: "Trovo informazioni prevedibili in testi brevi (annunci, orari, email)." } },
      { skill: "listening", text: { it: "Capisco l'essenziale di annunci e conversazioni su temi familiari." } },
      { skill: "speaking", text: { it: "Gestisco scambi di routine e racconto eventi passati in modo semplice." } },
      { skill: "writing", text: { it: "Scrivo note e messaggi personali collegando frasi con connettivi semplici." } },
      { skill: "grammar", text: { it: "Uso tempi passati e futuri di base e i comparativi." } },
      { skill: "vocabulary", text: { it: "Conosco circa 1.000 parole e le principali collocazioni quotidiane." } },
    ],
  },
  B1: {
    title: { it: "Intermedio (Threshold)" },
    description: { it: "Opinioni, argomentazione semplice, testi autentici accessibili." },
    canDo: [
      { skill: "reading", text: { it: "Capisco testi fattuali e lettere personali su temi noti." } },
      { skill: "listening", text: { it: "Seguo i punti principali di un discorso standard chiaro." } },
      { skill: "speaking", text: { it: "Partecipo senza preparazione a conversazioni su temi familiari." } },
      { skill: "writing", text: { it: "Scrivo testi coerenti su argomenti noti, esprimendo opinioni." } },
      { skill: "grammar", text: { it: "Controllo un repertorio grammaticale ampio in situazioni prevedibili." } },
      { skill: "vocabulary", text: { it: "Conosco circa 2.000 parole e riesco a parafrasare quando mi mancano." } },
    ],
  },
  B2: {
    title: { it: "Intermedio superiore (Vantage)" },
    description: { it: "Argomentazione complessa, contenuti autentici, registri." },
    canDo: [
      { skill: "reading", text: { it: "Leggo articoli e relazioni su temi attuali adattando la strategia di lettura." } },
      { skill: "listening", text: { it: "Capisco discorsi articolati e la maggior parte di notiziari e film." } },
      { skill: "speaking", text: { it: "Interagisco con scioltezza con parlanti nativi e sostengo un punto di vista." } },
      { skill: "writing", text: { it: "Scrivo testi chiari e dettagliati, argomentando pro e contro." } },
      { skill: "grammar", text: { it: "Buon controllo grammaticale; gli errori non causano fraintendimenti." } },
      { skill: "vocabulary", text: { it: "Conosco circa 4.000 parole, incluso lessico di settore del mio campo." } },
    ],
  },
  C1: {
    title: { it: "Avanzato (Effective Operational Proficiency)" },
    description: { it: "Testi complessi, sfumature, lingua accademica e professionale." },
    canDo: [
      { skill: "reading", text: { it: "Capisco testi lunghi e complessi, cogliendo significati impliciti." } },
      { skill: "listening", text: { it: "Seguo discorsi lunghi anche quando la struttura non è esplicita." } },
      { skill: "speaking", text: { it: "Mi esprimo in modo fluido e spontaneo, senza cercare le parole." } },
      { skill: "writing", text: { it: "Produco testi ben strutturati, accademici e professionali." } },
      { skill: "grammar", text: { it: "Mantengo un alto grado di correttezza; uso strutture sintattiche avanzate." } },
      { skill: "vocabulary", text: { it: "Padroneggio idiomi, collocazioni e un lessico ampio e preciso." } },
    ],
  },
  C2: {
    title: { it: "Padronanza (Mastery)" },
    description: { it: "Comprensione quasi completa, stile, ironia e riferimenti culturali." },
    canDo: [
      { skill: "reading", text: { it: "Leggo con facilità qualsiasi testo, anche astratto o letterario." } },
      { skill: "listening", text: { it: "Capisco qualsiasi lingua parlata, anche veloce e con accenti diversi." } },
      { skill: "speaking", text: { it: "Esprimo sfumature sottili di significato con precisione." } },
      { skill: "writing", text: { it: "Scrivo testi sofisticati con stile appropriato e struttura efficace." } },
      { skill: "grammar", text: { it: "Controllo grammaticale costante anche nelle strutture più complesse." } },
      { skill: "vocabulary", text: { it: "Padroneggio idiomi, registri e varianti; riformulo concetti complessi." } },
    ],
  },
};

/** Builds the seven CEFR levels of a course, attaching the modules authored so far. */
export function buildLevels(modulesByLevel: Partial<Record<Cefr, ModuleDef[]>>): LevelDef[] {
  return CEFR_ORDER.map((cefr) => ({
    cefr,
    title: CEFR_META[cefr].title,
    description: CEFR_META[cefr].description,
    canDo: CEFR_META[cefr].canDo,
    modules: modulesByLevel[cefr] ?? [],
  }));
}

/** Rasch difficulty (logits) assigned to placement items of each level. */
export const LEVEL_DIFFICULTY: Record<Exclude<Cefr, "A0">, number> = {
  A1: -2.0,
  A2: -1.2,
  B1: -0.4,
  B2: 0.4,
  C1: 1.2,
  C2: 2.0,
};
