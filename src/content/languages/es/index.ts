import type { CourseDef } from "../../types";
import { T } from "../../dsl";
import { buildLevels } from "../../cefr";
import { esA0 } from "./a0";
import { esA1 } from "./a1";
import { esA2 } from "./a2";
import { esPlacement } from "./placement";
import { esTopics } from "./topics";
import { esReadings } from "./readings";
import { esLibrary } from "./library";
import { esListenings } from "./listenings";
import { esWritingTasks } from "./writing";
import { esSpeakingTasks } from "./speaking";

export const spanish: CourseDef = {
  code: "es",
  name: T("Spagnolo"),
  nativeName: "Español",
  status: "available",
  contentVersion: 3,
  config: {
    script: { code: "Latn", name: T("Alfabeto latino (con ñ)"), direction: "ltr", usesSpaces: true, hasLetterCase: true },
    speech: {
      locale: "es-ES",
      variants: [
        { locale: "es-ES", name: T("Spagna") },
        { locale: "es-MX", name: T("Messico") },
        { locale: "es-AR", name: T("Argentina") },
      ],
    },
    phonology: { tonal: false, notes: T("5 vocali pure come in italiano; h muta; j aspirata; b = v; seseo in America Latina.") },
    grammar: {
      features: ["grammatical_gender", "articles", "verb_conjugation", "pro_drop", "subjunctive", "ser_estar", "clitics"],
      wordOrder: "SVO (flessibile)",
      notes: T("Molto vicino all'italiano: attenzione a falsi amici, genere dei nomi, ser/estar e uso dei tempi passati."),
    },
    orthography: { diacritics: true, extraIgnoredChars: "", keyboard: [["á", "é", "í", "ó", "ú", "ü", "ñ", "¿", "¡"]] },
    registers: [T("tú (informale) / usted (formale)"), T("vosotros (Spagna) / ustedes (America Latina)"), T("voseo rioplatense")],
    resourceLevel: "high",
  },
  levels: buildLevels({ A0: esA0, A1: esA1, A2: esA2 }),
  placement: esPlacement,
  readings: [...esReadings, ...esLibrary],
  listenings: esListenings,
  writingTasks: esWritingTasks,
  speakingTasks: esSpeakingTasks,
  topicLabels: esTopics,
};
