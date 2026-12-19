/** Русский A1 — кто/что, это, отрицание, род существительных. */
import type { ModuleDef } from "../../types";
import { T, choice, cloze, translate, order, dictation, speak, vocab } from "../../dsl";

export const ruA1: ModuleDef[] = [
  {
    id: "a1-kto-chto",
    title: T("Chi? Che cosa?"),
    description: T("Indicare e identificare persone e cose, negare, riconoscere il genere dei nomi."),
    units: [
      {
        id: "u3-eto",
        title: T("Persone, cose e genere"),
        goal: T("Chiedere «chi è / che cos'è», rispondere e negare; attribuire il genere ai nomi e riprenderli con он, она, оно."),
        lessons: [
          {
            id: "l1-kto-chto",
            title: T("Кто это? Что это?"),
            objectives: [T("Distinguere кто (animati) e что (inanimati)"), T("Negare con «не»"), T("Formare domande sì/no con l'intonazione")],
            estimatedMinutes: 15,
            explanation: [
              {
                type: "rule",
                title: T("Animato e inanimato"),
                text: T(
                  "Per chiedere di una persona o di un animale si usa «кто?» (chi?); per le cose «что?» (che cosa?). L'italiano dice «che cos'è questo gatto?» ma il russo distingue: «Кто э́то? — Э́то кот». La distinzione animato/inanimato tornerà nella declinazione.",
                ),
              },
              {
                type: "examples",
                items: [
                  { target: "Кто э́то? — Э́то студе́нтка.", translation: T("Chi è? — È una studentessa.") },
                  { target: "Что э́то? — Э́то кни́га.", translation: T("Che cos'è? — È un libro.") },
                  { target: "Э́то не студе́нт, э́то врач.", translation: T("Questo non è uno studente, è un medico.") },
                ],
              },
              {
                type: "rule",
                title: T("Le domande sì/no: stesso ordine, intonazione diversa"),
                text: T("«Э́то врач.» (È un medico.) / «Э́то врач?» (È un medico?). L'ordine non cambia: nella domanda la voce sale bruscamente sulla parola su cui verte la domanda e ridiscende subito dopo (intonazione detta IK-3)."),
              },
              { type: "rule", title: T("Che cosa si legge [što]"), text: T("«что» si pronuncia [ʂto]: la «ч» qui suona come «ш». È una delle poche eccezioni di lettura da memorizzare.") },
            ],
            vocab: [
              vocab("kto", "кто", "pronoun", "chi", { ipa: "/kto/" }),
              vocab("chto", "что", "pronoun", "che cosa", { ipa: "/ʂto/", notes: "Si legge [što]." }),
              vocab("student", "студент", "noun", "studente", { reading: "студе́нт", gender: "m", forms: [["femminile", "студе́нтка"]] }),
              vocab("studentka", "студентка", "noun", "studentessa", { reading: "студе́нтка", gender: "f" }),
              vocab("vrach", "врач", "noun", "medico", { gender: "m", notes: "Si usa anche per le donne: «Она́ врач»." }),
              vocab("drug", "друг", "noun", "amico", { gender: "m", ipa: "/druk/", forms: [["femminile", "подру́га"], ["plurale", "друзья́"]] }),
              vocab("podruga", "подруга", "noun", "amica", { reading: "подру́га", gender: "f" }),
              vocab("kniga", "книга", "noun", "libro", { reading: "кни́га", gender: "f" }),
              vocab("ne", "не", "particle", "non", { notes: "Precede la parola negata." }),
            ],
            generate: ["meaning_choice", "match", "produce"],
            exercises: [
              choice("kto-person", "grammar", ["ru.voprosy.kto-chto"], { q: "Per chiedere chi è una persona si usa:", native: true, options: ["Кто это?", "Что это?"], why: "«Кто» per esseri animati (persone e animali)." }),
              choice("chto-pron", "speaking", ["ru.fonetika.chto"], { nativeOptions: true, q: "Come si pronuncia «что»?", native: true, options: ["[ʂto] (što)", "[tɕto] (ciò)", "[kto]"], why: "Eccezione di lettura: «что» = [ʂto]." }),
              cloze("chto-kniga", "grammar", ["ru.voprosy.kto-chto"], {
                text: "___ это? — Это книга.",
                answers: ["Что"],
                tr: "Che cos'è? — È un libro.",
                why: "Il libro è inanimato: «что».",
                errors: [["Кто", "grammar", "«Кто» si usa per persone e animali. Per un oggetto: «что»."]],
              }),
              cloze("kto-kot", "grammar", ["ru.voprosy.kto-chto"], {
                text: "___ это? — Это кот.",
                answers: ["Кто"],
                tr: "Chi è? — È un gatto.",
                why: "Gli animali sono animati: si chiede con «кто».",
                errors: [["Что", "grammar", "In russo gli animali sono grammaticalmente animati: «Кто э́то? — Э́то кот»."]],
              }),
              translate("ne-kniga", "writing", ["ru.sintaksis.otricanie"], { src: "Questo non è un libro.", answers: ["Это не книга.", "Это не книга"], why: "«не» precede la parola negata: «Э́то не кни́га»." }),
              order("ne-student-vrach", ["ru.sintaksis.otricanie"], { tokens: ["Это", "не", "студент,", "это", "врач."], tr: "Questo non è uno studente, è un medico.", why: "«не» va subito prima di ciò che si nega.", skill: "writing" }),
              choice("vrach-woman", "vocabulary", ["ru.rod.professii"], { q: "Anna fa il medico. Si dice: «Анна — ___».", options: ["врач", "врачка", "врачиня"], why: "Molti nomi di professione restano maschili anche per le donne: «Анна — врач». «врачка» è colloquiale e può suonare sprezzante.", wrong: { 1: ["pragmatic", "«врачка» esiste nel parlato colloquiale ma non è neutra: nello standard si dice «врач»."] } }),
              dictation("dict-kto", ["ru.voprosy.kto-chto"], { audio: "Кто это? Это мой друг.", tr: "Chi è? È un mio amico.", why: "«друг» [druk]: desonorizzazione finale." }),
              speak("speak-kto", ["ru.intonaciya.ik3"], { text: "Это студентка? Нет, это врач.", reading: "Э́то студе́нтка? Нет, э́то врач.", tr: "È una studentessa? No, è un medico.", why: "Domanda: alza la voce su «студе́нтка» e riscendi subito." }),
            ],
          },
          {
            id: "l2-rod",
            title: T("Il genere dei nomi: он, она, оно"),
            objectives: [T("Prevedere il genere dalla desinenza"), T("Riprendere i nomi con он, она, оно"), T("Ricordare le eccezioni (папа, мужчина, nomi in -ь)")],
            estimatedMinutes: 16,
            explanation: [
              {
                type: "table",
                caption: T("Genere e desinenze (nominativo singolare)"),
                headers: [T("Genere"), T("Desinenza"), T("Esempi"), T("Pronome")],
                rows: [
                  ["maschile", "consonante, -й", "дом, музе́й", "он"],
                  ["femminile", "-а, -я", "кни́га, неде́ля", "она́"],
                  ["neutro", "-о, -е", "окно́, мо́ре", "оно́"],
                  ["maschile o femminile", "-ь (da memorizzare)", "день (m), ночь (f)", "он / она́"],
                ],
                speakColumns: [2],
              },
              {
                type: "rule",
                title: T("Il significato vince sulla desinenza"),
                text: T("I nomi che indicano persone di sesso maschile sono maschili anche se finiscono in -а/-я: па́па, мужчи́на (uomo), дя́дя (zio). Concordano al maschile: «Па́па до́ма. Он тут»."),
              },
              {
                type: "rule",
                title: T("он / она / оно anche per le cose"),
                text: T("In russo i pronomi di 3ª persona si usano anche per gli oggetti, secondo il genere grammaticale: «Где мо́ре? — Оно́ там» (Dov'è il mare? — È là). L'italiano spesso omette il pronome; il russo, in risposte come queste, lo esprime."),
              },
              { type: "tip", text: T("Quando incontri un nome in -ь, memorizzalo con un aggettivo o un pronome: «мой день» (m), «моя́ ночь» (f).") },
            ],
            vocab: [
              vocab("on", "он", "pronoun", "lui; esso (m)"),
              vocab("ona", "она", "pronoun", "lei; essa (f)", { reading: "она́" }),
              vocab("ono", "оно", "pronoun", "esso (n)", { reading: "оно́" }),
              vocab("muzey", "музей", "noun", "museo", { reading: "музе́й", gender: "m" }),
              vocab("more", "море", "noun", "mare", { reading: "мо́ре", gender: "n", notes: "Neutro: «оно́»." }),
              vocab("den", "день", "noun", "giorno", { gender: "m", notes: "In -ь, maschile." }),
              vocab("noch", "ночь", "noun", "notte", { gender: "f", notes: "In -ь, femminile." }),
              vocab("muzhchina", "мужчина", "noun", "uomo", { reading: "мужчи́на", gender: "m", notes: "In -а ma maschile per significato." }),
              vocab("gde", "где", "adverb", "dove (stato)", { ex: "Где музе́й?", exIt: "Dov'è il museo?" }),
            ],
            generate: ["meaning_choice", "match", "produce"],
            exercises: [
              choice("okno-gender", "grammar", ["ru.rod.okonchaniya"], { nativeOptions: true, q: "«окно́» (finestra) è:", native: true, options: ["neutro", "maschile", "femminile"], why: "Desinenza -о → neutro." , wrong: { 2: ["grammar", "Interferenza dall'italiano («la finestra»): in russo conta la desinenza -о → neutro."] } }),
              choice("muzhchina-gender", "grammar", ["ru.rod.isklyucheniya"], { nativeOptions: true, q: "«мужчи́на» (uomo) è:", native: true, options: ["maschile: per i nomi di persona conta il significato", "femminile: finisce in -а"], why: "Il genere naturale prevale sulla desinenza." }),
              cloze("ono-more", "grammar", ["ru.rod.mestoimeniya"], {
                text: "Где море? — ___ там.",
                answers: ["Оно"],
                tr: "Dov'è il mare? — È là.",
                why: "«мо́ре» è neutro (-е): si riprende con «оно́».",
                errors: [["Он", "grammar", "Interferenza dall'italiano («il mare»): «мо́ре» è neutro → «оно́»."], ["Она", "grammar", "«мо́ре» non è femminile: la desinenza -е indica il neutro → «оно́»."]],
              }),
              cloze("on-muzey", "grammar", ["ru.rod.mestoimeniya"], { text: "Где музей? — ___ тут.", answers: ["Он"], tr: "Dov'è il museo? — È qui.", why: "«музе́й» termina in -й: maschile → «он»." }),
              choice("noch-gender", "grammar", ["ru.rod.myagkiy-znak"], { nativeOptions: true, q: "«ночь» (notte) è:", native: true, options: ["femminile", "maschile", "neutro"], why: "I nomi in -ь vanno memorizzati: ночь è femminile, день maschile." }),
              cloze("on-papa", "grammar", ["ru.rod.isklyucheniya"], {
                text: "Где папа? — ___ дома.",
                answers: ["Он"],
                tr: "Dov'è papà? — È a casa.",
                why: "«па́па» è maschile per significato: «он».",
                errors: [["Она", "grammar", "Non farti ingannare dalla desinenza -а: «па́па» è maschile."]],
              }),
              translate("gde-kniga", "writing", ["ru.rod.mestoimeniya"], { src: "Dov'è il libro? — È qui.", answers: ["Где книга? — Она тут.", "Где книга? Она тут.", "Где книга? — Она здесь.", "Где книга? Она здесь."], why: "«кни́га» è femminile → «она́»." }),
              dictation("dict-den-noch", ["ru.rod.myagkiy-znak"], { audio: "День и ночь.", tr: "Il giorno e la notte.", why: "Entrambi in -ь: «день» (m), «ночь» (f)." }),
              speak("speak-more", ["ru.rod.mestoimeniya"], { text: "Это море. Оно там.", reading: "Э́то мо́ре. Оно́ там.", tr: "Questo è il mare. È là.", why: "оно́ [ɐˈno]: prima «о» ridotta." }),
            ],
          },
          {
            id: "test",
            kind: "unit_test",
            title: T("Verifica: кто/что, negazione e genere"),
            objectives: [T("Dimostrare di identificare persone e cose, negare e attribuire il genere")],
            estimatedMinutes: 12,
            exercises: [
              cloze("t-kto", "grammar", ["ru.voprosy.kto-chto"], { text: "___ это? — Это моя подруга.", answers: ["Кто"], tr: "Chi è? — È una mia amica.", why: "Persona → «кто»." }),
              cloze("t-chto", "grammar", ["ru.voprosy.kto-chto"], { text: "___ это? — Это журнал.", answers: ["Что"], tr: "Che cos'è? — È una rivista.", why: "Oggetto → «что»." }),
              choice("t-nedelya", "grammar", ["ru.rod.okonchaniya"], { nativeOptions: true, q: "Qual è il genere di «неде́ля» (settimana)?", native: true, options: ["femminile", "maschile", "neutro"], why: "-я → femminile." }),
              choice("t-dyadya", "grammar", ["ru.rod.isklyucheniya"], { q: "«дя́дя» (zio): quale pronome?", native: true, options: ["он", "она"], why: "Persona di sesso maschile → maschile, nonostante la -я." }),
              cloze("t-ona", "grammar", ["ru.rod.mestoimeniya"], { text: "Где школа? — ___ там.", answers: ["Она"], tr: "Dov'è la scuola? — È là.", why: "«шко́ла» (-а) → «она́»." }),
              translate("t-ne-vrach", "writing", ["ru.sintaksis.otricanie"], { src: "Lui non è un medico, è uno studente.", answers: ["Он не врач, он студент.", "Он не врач, а студент.", "Он не врач, он студент", "Он не врач, а студент"], why: "«не» prima della parola negata; «а» = ma, invece (contrapposizione)." }),
              choice("t-read", "reading", ["ru.voprosy.kto-chto"], { nativeOptions: true, q: "Che cosa fa Ivan?", native: true, instr: "Leggi e rispondi.", passage: "Это Иван. Он не студент, он врач. А это его сестра Ольга. Она студентка.", options: ["È medico", "È studente", "È insegnante"], why: "«Он не студе́нт, он врач»." }),
              choice("t-listen", "listening", ["ru.intonaciya.ik3"], { nativeOptions: true, q: "🔊 La frase è una domanda o un'affermazione?", native: true, instr: "Ascolta e rispondi.", audio: "Это ваша книга?", options: ["Una domanda", "Un'affermazione"], why: "Stesso ordine delle parole: solo l'intonazione (e il punto interrogativo) la rende una domanda." }),
              speak("t-speak", ["ru.rod.mestoimeniya"], { text: "Где окно? Оно там.", reading: "Где окно́? Оно́ там.", tr: "Dov'è la finestra? È là.", why: "окно́ [ɐkˈno], оно́ [ɐˈno]." }),
            ],
          },
        ],
      },
    ],
  },
];
