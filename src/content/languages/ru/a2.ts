/** Русский A2 — прошедшее время (род и число, был, шёл, мог, ел, у меня был), вид глагола в прошедшем времени. */
import type { ModuleDef } from "../../types";
import { T, choice, cloze, translate, order, match, speak, vocab } from "../../dsl";

export const ruA2: ModuleDef[] = [
  {
    id: "a2-rasskaz",
    title: T("Raccontare che cosa è successo"),
    description: T("Il passato russo: un solo tempo, che si accorda nel genere, e la scelta dell'aspetto."),
    units: [
      {
        id: "u9-proshloe",
        title: T("Il passato e l'aspetto"),
        goal: T("Formare il passato accordandolo con il genere e il numero del soggetto, usare i passati irregolari più frequenti e scegliere tra aspetto imperfettivo e perfettivo."),
        lessons: [
          {
            id: "l1-proshedshee",
            title: T("Я чита́л, она́ чита́ла: il passato"),
            objectives: [T("Formare il passato con -л, -ла, -ло, -ли"), T("Accordare il passato con il genere del soggetto, anche con я e ты"), T("Usare был, шёл, мог, ел e у меня был / была")],
            estimatedMinutes: 20,
            explanation: [
              {
                type: "paragraph",
                text: T(
                  "Il russo ha un solo tempo passato, e si forma in modo semplice: dall'infinito si toglie -ть e si aggiunge -л. Ma il passato non si accorda con la persona, come il presente: si accorda con il genere e il numero del soggetto, come un aggettivo. Un uomo dice «я чита́л», una donna «я чита́ла».",
                ),
              },
              {
                type: "table",
                caption: T("Passato di чита́ть e быть"),
                headers: [T("Soggetto"), T("чита́ть"), T("быть")],
                rows: [
                  ["он, я / ты (uomo)", "чита́л", "был"],
                  ["она́, я / ты (donna)", "чита́ла", "была́"],
                  ["оно́", "чита́ло", "бы́ло"],
                  ["мы, вы, они́", "чита́ли", "бы́ли"],
                ],
                speakColumns: [1, 2],
              },
              {
                type: "rule",
                title: T("вы è sempre plurale"),
                text: T("Con вы il passato è sempre in -ли, anche quando si dà del Lei a una sola persona: «Вы бы́ли в Москве́?» (è stato / è stata a Mosca?). Nella negazione con быть l'accento si sposta su не: «не́ был», «не́ было», «не́ были», ma «не была́»."),
              },
              {
                type: "table",
                caption: T("Passati irregolari frequenti"),
                headers: [T("Infinito"), T("он"), T("она́"), T("они́")],
                rows: [
                  ["идти́ (andare)", "шёл", "шла", "шли"],
                  ["мочь (potere)", "мог", "могла́", "могли́"],
                  ["есть (mangiare)", "ел", "е́ла", "е́ли"],
                ],
                speakColumns: [1, 2, 3],
              },
              {
                type: "rule",
                title: T("у меня́ был / была́ / бы́ло"),
                text: T(
                  "Nel passato di «у меня́ есть» il verbo si accorda con la cosa posseduta, che è il soggetto grammaticale: «У меня́ был ко́т», «У меня́ была́ соба́ка», «У меня́ бы́ли друзья́». Al negativo si usa sempre не́ было + genitivo: «У меня́ не́ было вре́мени» (non avevo tempo).",
                ),
              },
              {
                type: "examples",
                items: [
                  { target: "Вчера́ я был в теа́тре, а Ле́на была́ на рабо́те.", translation: T("Ieri io (uomo) ero a teatro, e Lena era al lavoro.") },
                  { target: "Где вы бы́ли? — Мы бы́ли на мо́ре.", translation: T("Dove siete stati? — Siamo stati al mare.") },
                  { target: "Я не могла́ прийти́, потому́ что у меня́ не́ было вре́мени.", translation: T("(Una donna:) Non sono potuta venire perché non avevo tempo.") },
                ],
              },
              { type: "tip", text: T("Il passato russo traduce sia il passato prossimo sia l'imperfetto italiano: «я чита́л» può essere «ho letto», «leggevo» o «stavo leggendo». La differenza la fa l'aspetto, che vedrai nella prossima lezione.") },
            ],
            vocab: [
              vocab("vchera", "вчера", "adverb", "ieri", { reading: "вчера́" }),
              vocab("byt", "быть", "verb", "essere", { forms: [["он", "был"], ["она́", "была́"], ["они́", "бы́ли"]], notes: "Al presente di solito si omette." }),
              vocab("nazad", "назад", "adverb", "fa (tempo); indietro", { reading: "наза́д", coll: ["два го́да наза́д", "неде́лю наза́д"] }),
              vocab("ranshe", "раньше", "adverb", "prima, una volta", { reading: "ра́ньше" }),
              vocab("shyol", "шёл", "verb", "andava (passato di идти́)", { forms: [["она́", "шла"], ["они́", "шли"]] }),
              vocab("mog", "мог", "verb", "poteva (passato di мочь)", { forms: [["она́", "могла́"], ["они́", "могли́"]] }),
              vocab("detstvo", "детство", "noun", "infanzia", { reading: "де́тство", gender: "n", coll: ["в де́тстве"] }),
              vocab("vremya", "время", "noun", "tempo", { reading: "вре́мя", gender: "n", forms: [["genitivo", "вре́мени"]], notes: "Neutro in -мя: genitivo вре́мени." }),
            ],
            generate: ["meaning_choice", "match"],
            exercises: [
              cloze("chitala", "grammar", ["ru.glagol.proshedshee"], { text: "Вчера Анна ___ книгу. (читать)", answers: ["читала"], tr: "Ieri Anna ha letto un libro.", why: "Soggetto femminile: -ла.", errors: [["читал", "grammar", "Anna è femminile: «читала»."], ["читает", "grammar", "«читает» è il presente. Con вчера: «читала»."]] }),
              cloze("byl", "grammar", ["ru.glagol.proshedshee"], { text: "Мой брат ___ в Италии. (быть)", answers: ["был"], tr: "Mio fratello è stato in Italia.", why: "Soggetto maschile: был." }),
              cloze("byla", "grammar", ["ru.glagol.proshedshee"], { text: "Мама ___ дома. (быть)", answers: ["была"], tr: "La mamma era a casa.", why: "Soggetto femminile: была.", errors: [["был", "grammar", "мама è femminile: «была»."]] }),
              cloze("byli", "grammar", ["ru.glagol.proshedshee"], { text: "Где вы ___ вчера? (быть)", answers: ["были"], tr: "Dove siete stati ieri? / Dov'è stato ieri?", why: "вы vuole sempre il plurale: были.", errors: [["был", "grammar", "Con вы il passato è sempre plurale: «были»."]] }),
              cloze("shla", "grammar", ["ru.glagol.proshedshee"], { text: "Она ___ домой. (идти)", answers: ["шла"], tr: "Stava andando a casa.", why: "идти è irregolare: шла.", errors: [["идла", "morphology", "Il passato di идти è irregolare: «шла»."]] }),
              cloze("mogli", "grammar", ["ru.glagol.proshedshee"], { text: "Мы не ___ прийти. (мочь)", answers: ["могли"], tr: "Non siamo potuti venire.", why: "мочь → могли.", errors: [["мочли", "morphology", "Il passato di мочь è irregolare: «могли»."]] }),
              choice("ya-zhenshchina", "grammar", ["ru.glagol.proshedshee"], { q: "Una donna dice: «Ieri ho lavorato».", native: true, options: ["Вчера я работала.", "Вчера я работал.", "Вчера я работали."], why: "Il passato si accorda con il genere di chi parla: работала." }),
              choice("u-menya-byla", "grammar", ["ru.glagol.proshedshee", "ru.u-menya-est"], { q: "В детстве у меня ___ собака.", options: ["была", "был", "было"], why: "Il verbo concorda con la cosa posseduta: собака (femminile) → была." }),
              choice("ne-bylo", "grammar", ["ru.glagol.proshedshee", "ru.padezhi.roditelnyy.net"], { q: "Вчера у меня не ___ времени.", options: ["было", "была", "был"], why: "Al negativo: не было + genitivo." }),
              order("gde-ty-byl", ["ru.glagol.proshedshee"], { tokens: ["Где", "ты", "был", "в", "субботу?"], distractors: ["есть"], tr: "Dove sei stato sabato?", why: "Domanda a un uomo: был." }),
              translate("dva-goda-nazad", "writing", ["ru.glagol.proshedshee"], {
                src: "Due anni fa vivevamo a Mosca.",
                answers: ["Два года назад мы жили в Москве.", "Мы жили в Москве два года назад."],
                why: "жить → жили (plurale); два года назад.",
                errors: [["Два года назад мы живём в Москве.", "grammar", "Serve il passato: «жили»."], ["Два года назад мы жили в Москва.", "grammar", "Dopo в serve il prepositivo: «в Москве»."]],
              }),
              choice("listen-vchera", "listening", ["ru.glagol.proshedshee"], {
                nativeOptions: true,
                native: true,
                instr: "Ascolta e rispondi.",
                audio: "Вчера я был очень занят. Утром я был на работе, днём ходил к врачу, а вечером у меня был урок английского.",
                q: "🔊 Che cosa ha fatto la sera?",
                options: ["Ha avuto lezione di inglese", "È andato dal medico", "È stato al lavoro"],
                why: "«вечером у меня был урок английского».",
              }),
              speak("speak-byl", ["ru.glagol.proshedshee"], { text: "Вчера я был в театре, а она была на работе.", reading: "Вчера́ я был в теа́тре, а она́ была́ на рабо́те.", tr: "Ieri io ero a teatro, e lei era al lavoro.", why: "«был» si pronuncia con ы, [bɨl]; «была́» con l'accento sulla fine." }),
            ],
          },
          {
            id: "l2-vid",
            title: T("Чита́л или прочита́л? L'aspetto nel passato"),
            objectives: [T("Riconoscere le coppie di aspetto: чита́ть / прочита́ть, де́лать / сде́лать"), T("Usare l'imperfettivo per processo, ripetizione e fatto generico"), T("Usare il perfettivo per un risultato raggiunto")],
            estimatedMinutes: 22,
            explanation: [
              {
                type: "paragraph",
                text: T(
                  "Quasi ogni verbo russo esiste in due versioni: imperfettiva e perfettiva. L'imperfettivo guarda all'azione in sé, mentre si svolge o mentre si ripete; il perfettivo guarda al suo compimento, al risultato. Nel passato la differenza ricorda quella tra imperfetto e passato prossimo, ma non coincide.",
                ),
              },
              {
                type: "table",
                caption: T("Coppie di aspetto frequenti"),
                headers: [T("Imperfettivo"), T("Perfettivo"), T("Italiano")],
                rows: [
                  ["чита́ть", "прочита́ть", "leggere"],
                  ["писа́ть", "написа́ть", "scrivere"],
                  ["де́лать", "сде́лать", "fare"],
                  ["смотре́ть", "посмотре́ть", "guardare"],
                  ["покупа́ть", "купи́ть", "comprare"],
                  ["говори́ть", "сказа́ть", "dire"],
                ],
                speakColumns: [0, 1],
              },
              {
                type: "rule",
                title: T("Quando l'imperfettivo"),
                text: T(
                  "Processo o durata: «Я до́лго чита́л» (ho letto a lungo). Ripetizione: «Ка́ждый день я чита́л газе́ту». Fatto generico, quando conta che l'azione sia avvenuta e non il risultato: «Ты чита́л «Войну́ и мир»? — Чита́л» (l'hai mai letto?). Domanda sull'attività: «Что ты де́лал вчера́?».",
                ),
              },
              {
                type: "rule",
                title: T("Quando il perfettivo"),
                text: T(
                  "Azione unica portata a termine, con un risultato: «Я прочита́л кни́гу» (l'ho finita), «Она́ написа́ла письмо́» (la lettera è pronta). Azioni in sequenza in un racconto: «Он пришёл, сел и написа́л письмо́». Parole spia: уже́, наконе́ц (finalmente), за час (in un'ora).",
                ),
              },
              {
                type: "examples",
                items: [
                  { target: "Вчера́ я весь ве́чер писа́л письмо́ и наконе́ц написа́л его́.", translation: T("Ieri ho scritto la lettera tutta la sera e finalmente l'ho finita.") },
                  { target: "Что ты де́лал в суббо́ту? — Смотре́л фильм.", translation: T("Che cosa hai fatto sabato? — Ho guardato un film.") },
                  { target: "Ты уже́ купи́л биле́ты? — Да, купи́л вчера́.", translation: T("Hai già comprato i biglietti? — Sì, li ho comprati ieri.") },
                ],
              },
              { type: "tip", text: T("I perfettivi formati con un prefisso (про-, на-, с-, по-) si imparano in coppia con l'imperfettivo, come due forme dello stesso verbo. Alcune coppie hanno radici diverse: говори́ть / сказа́ть, брать / взять.") },
            ],
            vocab: [
              vocab("prochitat", "прочитать", "verb", "leggere (fino in fondo) — perfettivo", { reading: "прочита́ть", notes: "Coppia: чита́ть (imperfettivo)." }),
              vocab("napisat", "написать", "verb", "scrivere (fino in fondo) — perfettivo", { reading: "написа́ть", notes: "Coppia: писа́ть." }),
              vocab("sdelat", "сделать", "verb", "fare (portare a termine) — perfettivo", { reading: "сде́лать", notes: "Coppia: де́лать." }),
              vocab("posmotret", "посмотреть", "verb", "guardare (una volta, fino in fondo) — perfettivo", { reading: "посмотре́ть", notes: "Coppia: смотре́ть." }),
              vocab("kupit", "купить", "verb", "comprare — perfettivo", { reading: "купи́ть", notes: "Coppia: покупа́ть." }),
              vocab("skazat", "сказать", "verb", "dire — perfettivo", { reading: "сказа́ть", notes: "Coppia: говори́ть." }),
              vocab("uzhe", "уже", "adverb", "già", { reading: "уже́" }),
              vocab("nakonets", "наконец", "adverb", "finalmente", { reading: "наконе́ц" }),
            ],
            generate: ["meaning_choice", "match", "produce"],
            exercises: [
              choice("dolgo", "grammar", ["ru.glagol.vid"], { q: "Вчера я долго ___ эту статью.", options: ["читал", "прочитал"], why: "до́лго indica la durata: imperfettivo.", wrong: { 1: ["grammar", "Con «долго» si guarda alla durata: imperfettivo «читал»."] } }),
              choice("uzhe-prochital", "grammar", ["ru.glagol.vid"], { q: "Я уже ___ эту книгу, можешь её взять.", options: ["прочитал", "читал"], why: "Risultato raggiunto (il libro è finito, puoi prenderlo): perfettivo." }),
              choice("kazhdyy-den", "grammar", ["ru.glagol.vid"], { q: "В детстве я каждый день ___ мультфильмы.", options: ["смотрел", "посмотрел"], why: "Azione ripetuta: imperfettivo.", wrong: { 1: ["grammar", "«каждый день» indica ripetizione: imperfettivo «смотрел»."] } }),
              choice("chto-delal", "grammar", ["ru.glagol.vid"], { q: "Что ты ___ вчера вечером?", options: ["делал", "сделал"], why: "Domanda sull'attività, non sul risultato: imperfettivo." }),
              cloze("napisala", "grammar", ["ru.glagol.vid", "ru.glagol.proshedshee"], { text: "Маша наконец ___ письмо. (написать)", answers: ["написала"], tr: "Maša ha finalmente scritto la lettera.", why: "Perfettivo, soggetto femminile: написала." }),
              cloze("kupili", "grammar", ["ru.glagol.vid", "ru.glagol.proshedshee"], { text: "Вы уже ___ билеты? (купить)", answers: ["купили"], tr: "Avete già comprato i biglietti?", why: "Perfettivo купить, вы → купили." }),
              cloze("skazal", "grammar", ["ru.glagol.vid"], { text: "Что он тебе ___? (сказать)", answers: ["сказал"], tr: "Che cosa ti ha detto?", why: "Una cosa detta una volta: perfettivo сказал." }),
              match("pary", ["ru.glagol.vid"], [["читать", "прочитать"], ["писать", "написать"], ["делать", "сделать"], ["покупать", "купить"], ["говорить", "сказать"]], "Coppie imperfettivo / perfettivo."),
              order("posmotreli", ["ru.glagol.vid"], { tokens: ["Мы", "посмотрели", "фильм", "и", "пошли", "домой."], distractors: ["смотрели"], tr: "Abbiamo visto il film e siamo andati a casa.", why: "Azioni in sequenza: perfettivo." }),
              translate("sdelal-domashku", "writing", ["ru.glagol.vid"], {
                src: "Hai già fatto i compiti? (a un ragazzo)",
                answers: ["Ты уже сделал домашнее задание?", "Ты уже сделал уроки?", "Ты сделал домашнее задание?", "Ты уже сделал домашку?"],
                why: "уже + risultato: perfettivo сделал.",
                errors: [["Ты уже делал домашнее задание?", "grammar", "Con уже e un risultato atteso serve il perfettivo: «сделал»."], ["Ты уже сделала домашнее задание?", "grammar", "A un ragazzo: «сделал»."]],
              }),
              choice("listen-vid", "listening", ["ru.glagol.vid"], {
                nativeOptions: true,
                native: true,
                instr: "Ascolta e rispondi.",
                audio: "Весь вечер я писал доклад. Писал, писал, но так и не написал: в одиннадцать я очень устал и лёг спать.",
                q: "🔊 Ha finito la relazione?",
                options: ["No, era troppo stanco", "Sì, alle undici", "Sì, in un'ora"],
                why: "«так и не написал» = alla fine non l'ha finita.",
              }),
              speak("speak-vid", ["ru.glagol.vid"], { text: "Ты уже купил билеты? Да, купил вчера.", reading: "Ты уже́ купи́л биле́ты? Да, купи́л вчера́.", tr: "Hai già comprato i biglietti? Sì, li ho comprati ieri.", why: "«уже́»: ж è sempre dura, [ʊˈʐɛ]." }),
            ],
          },
          {
            id: "test",
            kind: "unit_test",
            title: T("Verifica: il passato e l'aspetto"),
            objectives: [T("Dimostrare di saper formare il passato e scegliere l'aspetto")],
            estimatedMinutes: 12,
            exercises: [
              cloze("t-rabotali", "grammar", ["ru.glagol.proshedshee"], { text: "Мои родители ___ в школе. (работать)", answers: ["работали"], tr: "I miei genitori lavoravano in una scuola.", why: "Plurale: -ли." }),
              cloze("t-byla", "grammar", ["ru.glagol.proshedshee"], { text: "Ты ___ в Петербурге, Оля? (быть)", answers: ["была"], tr: "Sei stata a San Pietroburgo, Olja?", why: "Si parla a una donna: была." }),
              cloze("t-el", "grammar", ["ru.glagol.proshedshee"], { text: "Утром папа ничего не ___. (есть)", answers: ["ел"], tr: "Stamattina il papà non ha mangiato niente.", why: "есть (mangiare) → ел." }),
              choice("t-u-nas", "grammar", ["ru.glagol.proshedshee"], { q: "Раньше у нас ___ большая квартира.", options: ["была", "был", "были"], why: "квартира è femminile: была." }),
              choice("t-chasto", "grammar", ["ru.glagol.vid"], { q: "Летом мы часто ___ в бассейн.", options: ["ходили", "пошли"], why: "часто = ripetizione: imperfettivo." }),
              choice("t-rezultat", "grammar", ["ru.glagol.vid"], { q: "Смотри, я ___ новую куртку!", options: ["купила", "покупала"], why: "Risultato visibile: perfettivo." }),
              cloze("t-prochitali", "grammar", ["ru.glagol.vid"], { text: "Мы ___ эту книгу за неделю. (прочитать)", answers: ["прочитали"], tr: "Abbiamo letto questo libro in una settimana.", why: "за неделю = in una settimana, risultato: perfettivo." }),
              translate("t-ne-bylo", "writing", ["ru.glagol.proshedshee"], {
                src: "Ieri non avevo tempo.",
                answers: ["Вчера у меня не было времени.", "У меня вчера не было времени.", "У меня не было времени вчера."],
                why: "у меня не было + genitivo: времени.",
                errors: [["Вчера у меня не был времени.", "grammar", "Al negativo si dice sempre «не было»."], ["Вчера у меня не было время.", "grammar", "Dopo не было serve il genitivo: «времени»."]],
              }),
              choice("t-listen", "listening", ["ru.glagol.proshedshee"], {
                nativeOptions: true,
                native: true,
                instr: "Ascolta e rispondi.",
                audio: "Раньше я жила в маленьком городе на Волге. Пять лет назад я переехала в Москву, потому что нашла здесь работу.",
                q: "🔊 Perché si è trasferita a Mosca?",
                options: ["Ha trovato lavoro lì", "Per studiare", "Per la famiglia"],
                why: "«потому что нашла здесь работу».",
              }),
              speak("t-speak", ["ru.glagol.vid", "ru.glagol.proshedshee"], { text: "Весь вечер я писал письмо и наконец написал его.", reading: "Весь ве́чер я писа́л письмо́ и наконе́ц написа́л его́.", tr: "Ho scritto la lettera tutta la sera e finalmente l'ho finita.", why: "«его́» si pronuncia [jɪˈvo]: la г si legge в." }),
            ],
          },
        ],
      },
    ],
  },
];
