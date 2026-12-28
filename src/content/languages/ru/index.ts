import type { CourseDef } from "../../types";
import { T } from "../../dsl";
import { buildLevels } from "../../cefr";
import { ruA0 } from "./a0";
import { ruA1 } from "./a1";
import { ruA2 } from "./a2";
import { ruPlacement } from "./placement";
import { ruTopics } from "./topics";
import { ruReadings } from "./readings";
import { ruListenings } from "./listenings";
import { ruWritingTasks } from "./writing";
import { ruSpeakingTasks } from "./speaking";
import { ruLibrary } from "./library";

export const russian: CourseDef = {
  code: "ru",
  name: T("Russo"),
  nativeName: "Русский",
  status: "available",
  contentVersion: 3,
  config: {
    script: {
      code: "Cyrl",
      name: T("Alfabeto cirillico (33 lettere)"),
      direction: "ltr",
      usesSpaces: true,
      hasLetterCase: true,
      romanization: { system: "ISO 9 / traslitterazione scientifica", shownUntil: "A0" },
    },
    speech: { locale: "ru-RU", variants: [{ locale: "ru-RU", name: T("Russia (pronuncia standard di Mosca)") }] },
    phonology: {
      tonal: false,
      notes: T("Accento libero e mobile, riduzione delle vocali non accentate, consonanti dure e molli (palatalizzazione), desonorizzazione finale."),
    },
    grammar: {
      features: ["cases_6", "aspect", "verbs_of_motion", "no_articles", "no_present_copula", "grammatical_gender_3", "free_word_order", "participles", "gerunds"],
      wordOrder: "SVO non marcato; ordine libero guidato dalla struttura informativa",
      notes: T("Sei casi, aspetto perfettivo/imperfettivo, verbi di moto: la morfologia è ricca e l'ordine delle parole esprime il focus."),
    },
    // Stress marks (U+0301) used in teaching materials are ignored when comparing answers.
    orthography: {
      diacritics: false,
      extraIgnoredChars: "\u0301",
      keyboard: [
        ["й", "ц", "у", "к", "е", "н", "г", "ш", "щ", "з", "х", "ъ"],
        ["ф", "ы", "в", "а", "п", "р", "о", "л", "д", "ж", "э"],
        ["я", "ч", "с", "м", "и", "т", "ь", "б", "ю", "ё"],
      ],
    },
    registers: [T("ты (informale) / вы (formale)"), T("nome + patronimico nei rapporti formali"), T("registri: colloquiale, neutro, libresco, ufficiale")],
    resourceLevel: "high",
    limitations: T(
      "Il riconoscimento vocale del browser per il russo funziona bene su Chrome/Edge; su altri browser può non essere disponibile. La valutazione della pronuncia si basa sulla trascrizione: misura l'intelligibilità, non l'accuratezza fonetica fine (es. palatalizzazione).",
    ),
  },
  levels: buildLevels({ A0: ruA0, A1: ruA1, A2: ruA2 }),
  placement: ruPlacement,
  readings: [...ruReadings, ...ruLibrary],
  listenings: ruListenings,
  writingTasks: ruWritingTasks,
  speakingTasks: ruSpeakingTasks,
  topicLabels: ruTopics,
};
