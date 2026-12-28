import type { CourseDef } from "../../types";
import { T } from "../../dsl";
import { buildLevels } from "../../cefr";
import { deA0 } from "./a0";
import { deA1 } from "./a1";
import { deA2 } from "./a2";
import { dePlacement } from "./placement";
import { deTopics } from "./topics";
import { deReadings } from "./readings";
import { deListenings } from "./listenings";
import { deWritingTasks } from "./writing";
import { deSpeakingTasks } from "./speaking";
import { deLibrary } from "./library";

export const german: CourseDef = {
  code: "de",
  name: T("Tedesco"),
  nativeName: "Deutsch",
  status: "available",
  contentVersion: 3,
  config: {
    script: { code: "Latn", name: T("Alfabeto latino (con ä, ö, ü, ß)"), direction: "ltr", usesSpaces: true, hasLetterCase: true },
    speech: {
      locale: "de-DE",
      variants: [
        { locale: "de-DE", name: T("Germania") },
        { locale: "de-AT", name: T("Austria") },
        { locale: "de-CH", name: T("Svizzera") },
      ],
    },
    phonology: {
      tonal: false,
      notes: T("Vocali lunghe e brevi distintive, vocali arrotondate anteriori (ü, ö), desonorizzazione finale (Tag [taːk]), accento sulla radice."),
    },
    grammar: {
      features: ["grammatical_gender_3", "cases_4", "verb_second", "verb_final_subordinate", "separable_verbs", "konjunktiv", "modal_particles", "compounds"],
      wordOrder: "V2 nella principale, verbo finale nella subordinata",
      notes: T("Tre generi, quattro casi, posizione rigida del verbo coniugato: le difficoltà principali per un italofono sono il genere, la declinazione e il Satzbau."),
    },
    orthography: { diacritics: true, extraIgnoredChars: "", keyboard: [["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"]] },
    registers: [T("du (informale) / Sie (formale)"), T("ihr (voi informale)"), T("Hochdeutsch e varietà regionali (austriaco, svizzero)")],
    resourceLevel: "high",
  },
  levels: buildLevels({ A0: deA0, A1: deA1, A2: deA2 }),
  placement: dePlacement,
  readings: [...deReadings, ...deLibrary],
  listenings: deListenings,
  writingTasks: deWritingTasks,
  speakingTasks: deSpeakingTasks,
  topicLabels: deTopics,
};
