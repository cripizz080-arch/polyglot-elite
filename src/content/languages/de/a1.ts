/** Deutsch A1 — «sein», Ja/Nein-Fragen, Genus und Artikel. */
import type { ModuleDef } from "../../types";
import { T, choice, cloze, translate, order, dictation, speak, vocab } from "../../dsl";

export const deA1: ModuleDef[] = [
  {
    id: "a1-ich-und-die-welt",
    title: T("Io e il mondo intorno a me"),
    description: T("Il verbo «sein», le domande, il genere dei nomi e gli articoli."),
    units: [
      {
        id: "u4-sein-artikel",
        title: T("Essere e nominare le cose"),
        goal: T("Coniugare «sein», formulare domande sì/no, usare der/die/das ed ein/eine."),
        lessons: [
          {
            id: "l1-sein",
            title: T("Il verbo «sein» e le domande sì/no"),
            objectives: [T("Coniugare «sein» al presente"), T("Formare domande sì/no con il verbo in prima posizione"), T("Dire professione e nazionalità senza articolo")],
            estimatedMinutes: 15,
            explanation: [
              {
                type: "table",
                caption: T("sein (essere) — presente"),
                headers: [T("Persona"), T("sein"), T("Italiano")],
                rows: [
                  ["ich", "bin", "sono"],
                  ["du", "bist", "sei"],
                  ["er / sie / es", "ist", "è"],
                  ["wir", "sind", "siamo"],
                  ["ihr", "seid", "siete"],
                  ["sie / Sie", "sind", "sono / Lei è"],
                ],
                speakColumns: [1],
              },
              {
                type: "rule",
                title: T("Domande sì/no: il verbo va al primo posto"),
                text: T(
                  "Nella frase affermativa il verbo coniugato occupa la SECONDA posizione: «Du bist Student.» Nella domanda sì/no si sposta in PRIMA posizione: «Bist du Student?». In italiano basta cambiare l'intonazione; in tedesco cambia l'ordine delle parole.",
                ),
              },
              {
                type: "rule",
                title: T("Professione e nazionalità senza articolo"),
                text: T("Come in italiano: «Ich bin Lehrerin» (sono insegnante). Per le donne si usa la forma in -in: der Lehrer → die Lehrerin, der Student → die Studentin."),
              },
              {
                type: "examples",
                items: [
                  { target: "Wir sind aus Italien. Seid ihr auch aus Italien?", translation: T("Siamo italiani. Anche voi siete italiani?") },
                  { target: "Sind Sie Frau Keller? — Ja, das bin ich.", translation: T("È Lei la signora Keller? — Sì, sono io.") },
                ],
              },
              { type: "tip", text: T("«seid» (siete) e «seit» (da, preposizione di tempo) si pronunciano uguali: la grafia distingue il verbo con la -d.") },
            ],
            vocab: [
              vocab("sein", "sein", "verb", "essere", { forms: [["ich", "bin"], ["du", "bist"], ["er/sie/es", "ist"], ["wir", "sind"], ["ihr", "seid"], ["sie/Sie", "sind"]], freq: 1 }),
              vocab("student", "der Student", "noun", "lo studente", { gender: "m", forms: [["femminile", "die Studentin"], ["plurale", "die Studenten"]] }),
              vocab("studentin", "die Studentin", "noun", "la studentessa", { gender: "f", forms: [["plurale", "die Studentinnen"]] }),
              vocab("lehrer", "der Lehrer", "noun", "l'insegnante (uomo)", { gender: "m", forms: [["femminile", "die Lehrerin"], ["plurale", "die Lehrer"]] }),
              vocab("lehrerin", "die Lehrerin", "noun", "l'insegnante (donna)", { gender: "f" }),
              vocab("ja", "ja", "particle", "sì"),
              vocab("nein", "nein", "particle", "no"),
              vocab("auch", "auch", "adverb", "anche"),
            ],
            generate: ["meaning_choice", "match"],
            exercises: [
              cloze("wir-sind", "grammar", ["de.verben.sein"], { text: "Wir ___ aus Italien.", answers: ["sind"], tr: "Siamo italiani (veniamo dall'Italia).", why: "wir → sind.", errors: [["seid", "grammar", "«seid» è la forma di «ihr» (voi). Con «wir»: «sind»."]] }),
              cloze("du-bist", "grammar", ["de.verben.sein"], {
                text: "Du ___ Studentin, oder?",
                answers: ["bist"],
                tr: "Sei una studentessa, vero?",
                why: "du → bist.",
                errors: [["ist", "grammar", "«ist» è la 3ª persona (er/sie/es). Con «du»: «bist»."], ["bin", "grammar", "«bin» va con «ich». Con «du»: «bist»."]],
              }),
              cloze("ihr-seid", "grammar", ["de.verben.sein"], {
                text: "Ihr ___ müde.",
                answers: ["seid"],
                tr: "Siete stanchi.",
                why: "ihr → seid.",
                errors: [["seit", "spelling", "Si pronuncia uguale, ma «seit» è una preposizione («da»). Il verbo «essere» con «ihr» è «seid»."], ["sind", "grammar", "«sind» va con wir/sie/Sie. Con «ihr»: «seid»."]],
              }),
              order("bist-du-student", ["de.satzbau.ja-nein-frage"], {
                tokens: ["Bist", "du", "Student?"],
                distractors: ["ist"],
                tr: "Sei studente?",
                why: "Domanda sì/no: il verbo coniugato va in prima posizione.",
                alt: [],
              }),
              choice("frage-sie", "grammar", ["de.satzbau.ja-nein-frage", "de.verben.sein"], {
                q: "___ Sie Lehrer, Herr Braun?",
                options: ["Sind", "Ist", "Seid"],
                why: "Domanda sì/no con il verbo in prima posizione; con «Sie» formale: «sind».",
                wrong: { 1: ["grammar", "Il «Sie» di cortesia vuole il verbo alla 3ª plurale: «Sind Sie…?»."] },
              }),
              translate("studentin", "writing", ["de.nomen.beruf"], {
                src: "Sono una studentessa.",
                answers: ["Ich bin Studentin.", "Ich bin eine Studentin."],
                why: "Professione senza articolo (come in italiano «sono studentessa») e forma femminile in -in.",
                errors: [["Ich bin Student.", "morphology", "Per una donna si usa la forma femminile in -in: «Studentin»."]],
              }),
              choice("read-keller", "reading", ["de.verben.sein"], { nativeOptions: true,
                q: "Che lavoro fa la signora Keller?",
                native: true,
                instr: "Leggi e rispondi.",
                passage: "Das ist Frau Keller. Sie ist Lehrerin in Berlin. Ihr Mann ist auch Lehrer.",
                options: ["È insegnante", "È studentessa", "È medico"],
                why: "«Sie ist Lehrerin» = è insegnante.",
              }),
              speak("speak-sein", ["de.verben.sein"], { text: "Wir sind aus Italien. Und ihr?", tr: "Noi siamo italiani. E voi?", why: "sind [zɪnt]: la -d finale si pronuncia [t]." }),
            ],
          },
          {
            id: "l2-artikel",
            title: T("Der, die, das: il genere dei nomi"),
            objectives: [T("Imparare i nomi sempre con l'articolo"), T("Usare le regole di tendenza per prevedere il genere"), T("Usare ein / eine")],
            estimatedMinutes: 18,
            explanation: [
              {
                type: "paragraph",
                text: T(
                  "Il tedesco ha tre generi: maschile (der), femminile (die) e neutro (das). Il genere grammaticale spesso NON coincide con quello italiano: «die Sonne» (il sole) è femminile, «der Mond» (la luna) è maschile, «das Mädchen» (la ragazza) è neutro. Per questo ogni nome va imparato insieme al suo articolo, come un'unica parola.",
                ),
              },
              {
                type: "table",
                caption: T("Articoli al nominativo"),
                headers: [T("Articolo"), T("Maschile"), T("Femminile"), T("Neutro"), T("Plurale")],
                rows: [
                  ["determinativo", "der Tisch", "die Lampe", "das Haus", "die Häuser"],
                  ["indeterminativo", "ein Tisch", "eine Lampe", "ein Haus", "— Häuser"],
                ],
                speakColumns: [1, 2, 3, 4],
              },
              {
                type: "rule",
                title: T("Regole di tendenza (molto affidabili)"),
                text: T(
                  "Sono FEMMINILI i nomi in -ung, -heit, -keit, -schaft, -ion, -tät (die Zeitung, die Freiheit, die Nation, die Universität). Sono NEUTRI i diminutivi in -chen e -lein (das Mädchen, das Fräulein), anche se indicano persone di sesso femminile. Sono MASCHILI i giorni, i mesi, le stagioni e la maggior parte delle persone di sesso maschile (der Montag, der Mai, der Vater). I nomi in -e sono spesso femminili (die Lampe), ma con eccezioni importanti (der Name, der Junge, das Ende).",
                ),
              },
              { type: "rule", title: T("Il plurale ha un solo articolo"), text: T("Al plurale l'articolo determinativo è sempre «die», qualunque sia il genere al singolare: der Tisch → die Tische; das Haus → die Häuser.") },
              { type: "tip", text: T("Strategia di memoria: associa un colore a ogni genere (es. blu der, rosso die, verde das) e scrivi i nomi colorati nelle tue note. La Vocabulary Lab mostra il genere di ogni nome.") },
            ],
            vocab: [
              vocab("tisch", "der Tisch", "noun", "il tavolo", { gender: "m", forms: [["plurale", "die Tische"]] }),
              vocab("lampe", "die Lampe", "noun", "la lampada", { gender: "f", forms: [["plurale", "die Lampen"]] }),
              vocab("haus", "das Haus", "noun", "la casa", { gender: "n", forms: [["plurale", "die Häuser"]], coll: ["zu Hause", "nach Hause"] }),
              vocab("maedchen", "das Mädchen", "noun", "la ragazza, la bambina", { gender: "n", notes: "Neutro perché diminutivo in -chen.", forms: [["plurale", "die Mädchen"]] }),
              vocab("zeitung", "die Zeitung", "noun", "il giornale", { gender: "f", forms: [["plurale", "die Zeitungen"]] }),
              vocab("sonne", "die Sonne", "noun", "il sole", { gender: "f", notes: "Femminile in tedesco, maschile in italiano." }),
              vocab("mond", "der Mond", "noun", "la luna", { gender: "m", notes: "Maschile in tedesco, femminile in italiano." }),
              vocab("name", "der Name", "noun", "il nome", { gender: "m", notes: "Eccezione: in -e ma maschile." }),
            ],
            generate: ["meaning_choice", "match", "produce"],
            exercises: [
              choice("das-maedchen", "grammar", ["de.nomen.genus"], {
                q: "___ Mädchen spielt im Garten.",
                options: ["Das", "Die", "Der"],
                why: "Tutti i nomi in -chen sono neutri: «das Mädchen».",
                wrong: { 1: ["grammar", "Il genere grammaticale qui non segue il sesso: i diminutivi in -chen sono sempre neutri."] },
              }),
              choice("die-zeitung", "grammar", ["de.nomen.genus"], { q: "___ Zeitung liegt auf dem Tisch.", options: ["Die", "Der", "Das"], why: "Nomi in -ung → femminili." }),
              cloze("ein-tisch", "grammar", ["de.artikel.unbestimmt"], { text: "Das ist ___ Tisch.", answers: ["ein"], tr: "Questo è un tavolo.", why: "«Tisch» è maschile: «ein Tisch».", errors: [["eine", "grammar", "«eine» è femminile. «Tisch» è maschile (der Tisch): «ein Tisch»."]] }),
              cloze("eine-lampe", "grammar", ["de.artikel.unbestimmt"], { text: "Das ist ___ Lampe.", answers: ["eine"], tr: "Questa è una lampada.", why: "«Lampe» è femminile: «eine Lampe».", errors: [["ein", "grammar", "«Lampe» è femminile (die Lampe): serve «eine»."]] }),
              choice("die-sonne", "grammar", ["de.nomen.genus", "de.kontrastiv.genus-it"], {
                q: "«Il sole» in tedesco:",
                native: true,
                options: ["die Sonne", "der Sonne", "das Sonne"],
                why: "Il genere tedesco non segue l'italiano: die Sonne (f), der Mond (m).",
                wrong: { 1: ["grammar", "Interferenza dall'italiano («il sole» è maschile): in tedesco è femminile."] },
              }),
              choice("plural-die", "grammar", ["de.artikel.plural"], { q: "Qual è il plurale di «das Haus»?", native: true, options: ["die Häuser", "das Häuser", "der Häuser"], why: "Al plurale l'articolo è sempre «die»." }),
              order("ein-haus", ["de.artikel.unbestimmt"], { tokens: ["Das", "ist", "ein", "Haus."], distractors: ["eine"], tr: "Questa è una casa.", why: "«Haus» è neutro: «ein Haus».", skill: "writing" }),
              dictation("dict-mond", ["de.nomen.genus"], { audio: "Der Mond und die Sonne.", tr: "La luna e il sole.", why: "Due articoli «invertiti» rispetto all'italiano." }),
              speak("speak-artikel", ["de.nomen.genus"], { text: "der Tisch, die Lampe, das Haus", tr: "il tavolo, la lampada, la casa", why: "Ripeti sempre il nome con il suo articolo." }),
            ],
          },
          {
            id: "test",
            kind: "unit_test",
            title: T("Verifica: sein, domande e articoli"),
            objectives: [T("Dimostrare di padroneggiare «sein», l'ordine nelle domande sì/no e il genere dei nomi studiati")],
            estimatedMinutes: 12,
            exercises: [
              cloze("t-ist", "grammar", ["de.verben.sein"], { text: "Das Mädchen ___ müde.", answers: ["ist"], tr: "La ragazza è stanca.", why: "3ª persona singolare: «ist»." }),
              cloze("t-sind", "grammar", ["de.verben.sein"], { text: "Herr und Frau Weber ___ Lehrer.", answers: ["sind"], tr: "Il signore e la signora Weber sono insegnanti.", why: "Soggetto plurale: «sind»." }),
              choice("t-frage", "grammar", ["de.satzbau.ja-nein-frage"], { q: "Quale domanda è corretta?", native: true, options: ["Ist das deine Zeitung?", "Das ist deine Zeitung?", "Deine Zeitung das ist?"], why: "Domanda sì/no: verbo in prima posizione. (La seconda è possibile solo come domanda di sorpresa, con intonazione marcata.)" }),
              choice("t-genus-ung", "grammar", ["de.nomen.genus"], { q: "Qual è il genere di «Wohnung» (appartamento)?", native: true, options: ["femminile: die Wohnung", "maschile: der Wohnung", "neutro: das Wohnung"], why: "-ung → sempre femminile. Anche se non conosci la parola, la regola funziona." }),
              choice("t-genus-chen", "grammar", ["de.nomen.genus"], { q: "Qual è il genere di «Brötchen» (panino)?", native: true, options: ["neutro: das Brötchen", "femminile: die Brötchen", "maschile: der Brötchen"], why: "-chen → sempre neutro." }),
              cloze("t-eine", "grammar", ["de.artikel.unbestimmt"], { text: "Ich lese ___ Zeitung.", answers: ["eine"], tr: "Leggo un giornale.", why: "die Zeitung → eine Zeitung." }),
              translate("t-name", "writing", ["de.nomen.genus"], { src: "Il nome è bello.", answers: ["Der Name ist schön.", "Der Name ist schön"], why: "«der Name»: in -e, ma maschile.", errors: [["Die Name ist schön.", "grammar", "«Name» è un'eccezione: termina in -e ma è maschile (der Name)."]] }),
              choice("t-listen", "listening", ["de.verben.sein"], { nativeOptions: true, q: "🔊 Chi è Tobias?", native: true, instr: "Ascolta e rispondi.", audio: "Das ist Tobias. Er ist Student und kommt aus Hamburg.", options: ["Uno studente di Amburgo", "Un insegnante di Amburgo", "Uno studente di Berlino"], why: "«Er ist Student und kommt aus Hamburg.»" }),
              speak("t-speak", ["de.satzbau.ja-nein-frage"], { text: "Bist du müde? Nein, ich bin nicht müde.", tr: "Sei stanco? No, non sono stanco.", why: "Intonazione ascendente nella domanda sì/no." }),
            ],
          },
        ],
      },
    ],
  },
];
