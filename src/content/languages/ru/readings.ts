/**
 * Reading Studio — Russian graded texts.
 * Texts are printed without stress marks, as in real-world Russian; each glossary entry
 * carries the stressed form in `reading`. Originals are written for the course; the C1
 * text is the opening of "Anna Karenina" (public domain, pre-reform spelling modernised).
 */
import type { ReadingDef } from "../../types";
import { T, gloss, rq, vocab } from "../../dsl";

const G = "ru.lettura.globale";
const D = "ru.lettura.dettagli";
const I = "ru.lettura.inferenza";
const L = "ru.lettura.lessico";

export const ruReadings: ReadingDef[] = [
  {
    id: "moya-semya",
    cefr: "A1",
    title: "Моя семья",
    subtitle: T("Ira presenta sé stessa e la sua famiglia: età, possesso e caso prepositivo."),
    genre: "narrative",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Costruzione «у меня есть» per il possesso"), T("Caso prepositivo dopo «в» (в Казани, в парке)"), T("Età con «мне … лет»")],
      comprehension: [T("Capire una presentazione personale"), T("Trovare informazioni sui membri della famiglia")],
    },
    paragraphs: [
      {
        text: "Меня зовут Ира. Мне двадцать пять лет. Я живу в Казани и работаю в больнице. Я медсестра.",
        translation: T("Mi chiamo Ira. Ho venticinque anni. Vivo a Kazan' e lavoro in ospedale. Sono infermiera."),
      },
      {
        text: "У меня большая семья. Мой папа инженер, а мама учительница. У меня есть брат и сестра. Брат живёт в Москве, он программист. Сестра ещё школьница.",
        translation: T("Ho una famiglia numerosa. Mio padre è ingegnere e mia madre è insegnante. Ho un fratello e una sorella. Mio fratello vive a Mosca, è programmatore. Mia sorella va ancora a scuola."),
      },
      {
        text: "В воскресенье мы обедаем вместе у родителей. Мама готовит борщ и пироги. После обеда мы гуляем в парке или смотрим старые фотографии.",
        translation: T("La domenica pranziamo insieme dai genitori. La mamma prepara il boršč e i pirogi. Dopo pranzo passeggiamo nel parco o guardiamo vecchie foto."),
      },
    ],
    glossary: [
      gloss(vocab("bolnitsa", "больница", "noun", "ospedale", { reading: "больни́ца", gender: "f", forms: [["prepositivo", "в больни́це"]] }), "больнице"),
      gloss(vocab("medsestra", "медсестра", "noun", "infermiera", { reading: "медсестра́", gender: "f", notes: "Abbreviazione di «медици́нская сестра́»." })),
      gloss(vocab("shkolnitsa", "школьница", "noun", "scolara, studentessa (di scuola)", { reading: "шко́льница", gender: "f", forms: [["maschile", "шко́льник"]] })),
      gloss(vocab("obedat", "обедать", "verb", "pranzare", { reading: "обе́дать", forms: [["мы", "обе́даем"]], family: ["обе́д"] }), "обедаем"),
      gloss(vocab("vmeste", "вместе", "adverb", "insieme", { reading: "вме́сте" })),
      gloss(vocab("gotovit", "готовить", "verb", "cucinare, preparare", { reading: "гото́вить", forms: [["я", "гото́влю"], ["она", "гото́вит"]], notes: "Alternanza в → вл alla 1ª persona singolare: гото́влю." }), "готовит"),
      gloss(vocab("pirog", "пирог", "noun", "torta salata o dolce (pirog)", { reading: "пиро́г", gender: "m", forms: [["plurale", "пироги́"]], notes: "L'accento si sposta sulla desinenza: пиро́г → пироги́." }), "пироги"),
      gloss(vocab("gulyat", "гулять", "verb", "passeggiare", { reading: "гуля́ть", forms: [["мы", "гуля́ем"]] }), "гуляем"),
    ],
    notes: [
      { anchor: "Мне двадцать пять лет.", kind: "grammar", note: T("L'età si esprime con il dativo: «мне» (a me) + numero + «лет/год/года». Non si usa il verbo «avere».") },
      { anchor: "У меня есть брат и сестра.", kind: "grammar", note: T("Il possesso si esprime con «у» + genitivo («у меня») + «есть»: letteralmente «presso di me c'è».") },
      { anchor: "Мой папа инженер", kind: "grammar", note: T("Al presente il verbo «essere» si omette: «Мой папа инженер» = mio padre è ingegnere. Nella scrittura curata spesso si mette un trattino: «папа — инженер».") },
      { anchor: "в Казани", kind: "grammar", note: T("Caso prepositivo dopo «в» per lo stato in luogo: Казань → в Казани, Москва → в Москве.") },
      { anchor: "борщ и пироги", kind: "culture", note: T("Il boršč è una zuppa di barbabietola diffusa in tutta l'area slava orientale; i pirogi sono torte ripiene, salate o dolci, tipiche dei pranzi in famiglia.") },
    ],
    questions: [
      rq("q1", [G], { q: "Di che cosa parla soprattutto il testo?", native: true, options: ["Della famiglia di Ira", "Del lavoro in ospedale", "Della città di Kazan'"], why: "Ira si presenta brevemente e poi descrive genitori, fratello, sorella e il pranzo della domenica." }),
      rq("q2", [D], { q: "Che lavoro fa il fratello di Ira?", native: true, options: ["Il programmatore", "L'ingegnere", "L'infermiere"], why: "«Брат живёт в Москве, он программист». L'ingegnere è il padre." }),
      rq("q3", [I], { q: "Quanti anni può avere la sorella di Ira?", native: true, options: ["Meno di diciotto", "Circa trent'anni", "Più di Ira"], why: "È «ещё школьница», va ancora a scuola: è quindi minorenne e più giovane di Ira." }),
      rq("q4", [L], { q: "«Мы обедаем вместе у родителей» significa…", native: true, options: ["Pranziamo insieme a casa dei genitori", "Pranziamo con i genitori al ristorante", "I genitori pranzano da noi"], why: "«у» + genitivo indica anche «a casa di»: у родителей = dai genitori." }),
    ],
  },
  {
    id: "vykhodnye",
    cefr: "A2",
    title: "Как я провела выходные",
    subtitle: T("Il racconto di un fine settimana: l'aspetto verbale al passato."),
    genre: "blog",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Aspetto perfettivo e imperfettivo al passato (читала / дочитала)"), T("Verbi di moto e prefissi (поехать, вернуться)"), T("Accordo del passato con il genere (спала, работала)")],
      comprehension: [T("Ricostruire la sequenza degli eventi"), T("Distinguere azioni concluse e abitudini")],
    },
    paragraphs: [
      {
        text: "В субботу утром я долго спала, потому что всю неделю много работала. Потом я позвонила подруге Наташе, и мы решили поехать за город.",
        translation: T("Sabato mattina ho dormito a lungo, perché tutta la settimana avevo lavorato molto. Poi ho telefonato alla mia amica Nataša e abbiamo deciso di andare fuori città."),
      },
      {
        text: "Мы сели на электричку и через полтора часа были в маленьком старом городе. Там мы гуляли по центру, фотографировали церкви и пили чай в кафе. Погода была прекрасная, хотя дул холодный ветер.",
        translation: T("Abbiamo preso il treno locale e dopo un'ora e mezza eravamo in una piccola città antica. Lì abbiamo passeggiato per il centro, fotografato le chiese e bevuto il tè in un caffè. Il tempo era splendido, anche se tirava un vento freddo."),
      },
      {
        text: "Вечером мы вернулись в Москву. В воскресенье я весь день читала книгу, которую мне подарил брат, и наконец её дочитала. Хорошие были выходные!",
        translation: T("La sera siamo tornate a Mosca. Domenica ho letto tutto il giorno il libro che mi aveva regalato mio fratello e finalmente l'ho finito. È stato un bel fine settimana!"),
      },
    ],
    glossary: [
      gloss(vocab("vykhodnye", "выходные", "noun", "il fine settimana", { reading: "выходны́е", notes: "Aggettivo sostantivato plurale (выходны́е дни). «На выходны́х» = nel fine settimana." })),
      gloss(vocab("provesti", "провести", "verb", "trascorrere (tempo)", { reading: "провести́", forms: [["passato, f.", "провела́"]], notes: "Perfettivo; imperfettivo «проводи́ть»." }), "провела"),
      gloss(vocab("pozvonit", "позвонить", "verb", "telefonare (perfettivo)", { reading: "позвони́ть", forms: [["passato, f.", "позвони́ла"]], notes: "Regge il dativo: позвони́ть подру́ге." }), "позвонила"),
      gloss(vocab("reshit", "решить", "verb", "decidere; risolvere", { reading: "реши́ть", forms: [["passato, pl.", "реши́ли"]], notes: "Perfettivo; imperfettivo «реша́ть»." }), "решили"),
      gloss(vocab("za-gorod", "за город", "phrase", "fuori città (moto)", { reading: "за́ город", notes: "Con il moto si usa l'accusativo (за́ город); per lo stato «за́ городом». L'accento cade sulla preposizione." })),
      gloss(vocab("elektrichka", "электричка", "noun", "treno locale suburbano", { reading: "электри́чка", gender: "f", register: "colloquial", forms: [["accusativo", "электри́чку"]] }), "электричку"),
      gloss(vocab("dut", "дуть", "verb", "soffiare", { reading: "дуть", forms: [["passato, m.", "дул"]], coll: ["ду́ет ве́тер"] }), "дул"),
      gloss(vocab("podarit", "подарить", "verb", "regalare", { reading: "подари́ть", forms: [["passato, m.", "подари́л"]], family: ["пода́рок"] }), "подарил"),
      gloss(vocab("dochitat", "дочитать", "verb", "finire di leggere", { reading: "дочита́ть", forms: [["passato, f.", "дочита́ла"]], notes: "Il prefisso до- indica il compimento: дочита́ть, допи́сать, дое́сть." }), "дочитала"),
    ],
    notes: [
      { anchor: "я долго спала, потому что всю неделю много работала", kind: "grammar", note: T("Imperfettivo («спала», «работала») per azioni viste nella loro durata, spesso con «долго», «всю неделю».") },
      { anchor: "я позвонила подруге Наташе, и мы решили", kind: "grammar", note: T("Perfettivo («позвонила», «решили») per azioni concluse una dopo l'altra: la sequenza narrativa.") },
      { anchor: "я весь день читала книгу", kind: "grammar", note: T("«читала» (imperfettivo): l'attività di leggere durante la giornata.") },
      { anchor: "наконец её дочитала", kind: "grammar", note: T("«дочитала» (perfettivo): il risultato raggiunto, il libro è finito. La coppia читать / дочитать mostra bene la differenza tra processo e risultato.") },
      { anchor: "Хорошие были выходные!", kind: "style", note: T("Ordine delle parole marcato: l'aggettivo in prima posizione mette in rilievo il giudizio, tono colloquiale ed espressivo.") },
    ],
    questions: [
      rq("q1", [G], { q: "Come giudica l'autrice il suo fine settimana?", native: true, options: ["Positivamente", "È stato stancante e noioso", "È rimasta delusa dal tempo"], why: "Chiude con «Хорошие были выходные!» e il tempo era «прекрасная»." }),
      rq("q2", [D], { q: "Perché sabato mattina ha dormito a lungo?", native: true, options: ["Perché aveva lavorato molto durante la settimana", "Perché era malata", "Perché il treno partiva tardi"], why: "«потому что всю неделю много работала»." }),
      rq("q3", [L], { q: "Che cosa indica «дочитала» rispetto a «читала»?", native: true, options: ["Che ha finito il libro", "Che ha letto il libro di nuovo", "Che ha smesso di leggere senza finire"], why: "Il prefisso до- e l'aspetto perfettivo indicano il compimento: ha letto fino alla fine." }),
      rq("q4", [I], { q: "Chi ha regalato il libro all'autrice?", native: true, options: ["Suo fratello", "Nataša", "Lo ha comprato in città"], why: "«книгу, которую мне подарил брат»: il soggetto della relativa è «брат»." }),
    ],
  },
  {
    id: "dacha",
    cefr: "B1",
    title: "Дача: больше чем дом",
    subtitle: T("Articolo di cultura: storia e significato della dacia per i russi."),
    genre: "article",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Genitivo plurale dopo «из» e i numerali (тысячи машин)"), T("Frasi relative con «который»"), T("Strumentale con «с» (дом с участком)")],
      comprehension: [T("Capire storia e funzione di un'istituzione culturale"), T("Distinguere informazioni storiche e opinioni")],
    },
    paragraphs: [
      {
        text: "Летом в пятницу вечером из больших российских городов выезжают тысячи машин. Многие едут не на море, а на дачу: в небольшой загородный дом с участком земли, где часто есть огород.",
        translation: T("D'estate, il venerdì sera, migliaia di auto lasciano le grandi città russe. Molti non vanno al mare, ma in dacia: una piccola casa fuori città con un appezzamento di terra, dove spesso c'è un orto."),
      },
      {
        text: "Первые дачи появились ещё в восемнадцатом веке, при Петре Первом, но массовыми они стали в советское время. Тогда государство давало семьям небольшие участки, и люди сами строили на них домики. Овощи и фрукты, которые выращивали на даче, помогали пережить годы дефицита.",
        translation: T("Le prime dacie comparvero già nel Settecento, sotto Pietro il Grande, ma divennero un fenomeno di massa in epoca sovietica. Allora lo Stato assegnava alle famiglie piccoli appezzamenti, e la gente vi costruiva da sé delle casette. La verdura e la frutta coltivate in dacia aiutavano a superare gli anni della penuria."),
      },
      {
        text: "Сегодня для многих дача — это прежде всего место отдыха. Кто-то по-прежнему выращивает картошку и огурцы, а кто-то просто жарит шашлык и отдыхает от городского шума. Но для большинства дача остаётся символом свободы и связи с природой, а также местом, где собирается вся семья.",
        translation: T("Oggi per molti la dacia è prima di tutto un luogo di riposo. C'è chi coltiva ancora patate e cetrioli e chi semplicemente fa lo šašlyk alla brace e si riposa dal rumore della città. Ma per la maggior parte la dacia resta un simbolo di libertà e di legame con la natura, e anche il luogo in cui si riunisce tutta la famiglia."),
      },
    ],
    glossary: [
      gloss(vocab("dacha", "дача", "noun", "dacia, casa di campagna", { reading: "да́ча", gender: "f", forms: [["moto", "на да́чу"], ["stato", "на да́че"]], notes: "Si usa con «на», non con «в»: е́хать на да́чу, жить на да́че." }), "дачу", "даче", "дачи"),
      gloss(vocab("vyezzhat", "выезжать", "verb", "uscire (con un mezzo), partire", { reading: "выезжа́ть", notes: "Prefisso вы- = fuori. Perfettivo «вы́ехать»." }), "выезжают"),
      gloss(vocab("zagorodnyy", "загородный", "adjective", "suburbano, fuori città", { reading: "за́городный" })),
      gloss(vocab("uchastok", "участок", "noun", "appezzamento, lotto di terreno", { reading: "уча́сток", gender: "m", forms: [["genitivo", "уча́стка"], ["plurale", "уча́стки"]], notes: "La «о» cade nelle forme flesse (vocale mobile)." }), "участком", "участки"),
      gloss(vocab("ogorod", "огород", "noun", "orto", { reading: "огоро́д", gender: "m", notes: "Stessa radice di «го́род»: in origine indicava uno spazio recintato. Il giardino o frutteto è «сад»." })),
      gloss(vocab("vyrashchivat", "выращивать", "verb", "coltivare, far crescere", { reading: "выра́щивать", forms: [["perfettivo", "вы́растить"]] }), "выращивали", "выращивает"),
      gloss(vocab("perezhit", "пережить", "verb", "superare, sopravvivere a", { reading: "пережи́ть", notes: "Prefisso пере- = attraverso: «vivere attraverso» un periodo difficile." })),
      gloss(vocab("defitsit", "дефицит", "noun", "penuria (di beni)", { reading: "дефици́т", gender: "m", notes: "Parola chiave dell'ultima epoca sovietica: la mancanza di beni nei negozi." }), "дефицита"),
      gloss(vocab("po-prezhnemu", "по-прежнему", "adverb", "come prima, tuttora", { reading: "по-пре́жнему" })),
      gloss(vocab("shashlyk", "шашлык", "noun", "spiedini di carne alla brace", { reading: "шашлы́к", gender: "m", notes: "«Жа́рить шашлы́к» è il rito del fine settimana in dacia." })),
    ],
    notes: [
      { anchor: "не на море, а на дачу", kind: "grammar", note: T("«не… а…» = non… ma…: contrapposizione tra due alternative. «На» + accusativo per la direzione.") },
      { anchor: "при Петре Первом", kind: "grammar", note: T("«при» + prepositivo = sotto (il regno di), all'epoca di: при Петре́ Пе́рвом, при Ста́лине.") },
      { anchor: "которые выращивали на даче", kind: "grammar", note: T("Frase con soggetto indefinito: verbo alla 3ª plurale senza soggetto («si coltivavano»). Corrisponde al «si» impersonale italiano.") },
      { anchor: "Кто-то по-прежнему выращивает картошку и огурцы, а кто-то просто жарит шашлык", kind: "style", note: T("«Кто-то…, а кто-то…» = c'è chi…, e c'è chi…: struttura utile per descrivere abitudini diverse.") },
    ],
    questions: [
      rq("q1", [G], { q: "О чём эта статья?", options: ["О том, что такое дача и какую роль она играет в жизни россиян.", "О том, как построить дом за городом.", "О проблемах с транспортом летом."], why: "L'articolo spiega che cos'è la dacia, la sua storia e il suo significato attuale." }),
      rq("q2", [D], { q: "Когда дачи стали массовыми?", options: ["В советское время.", "При Петре Первом.", "Совсем недавно."], why: "«Первые дачи появились… при Петре Первом, но массовыми они стали в советское время»." }),
      rq("q3", [I], { q: "Почему в годы дефицита дача была особенно важна?", options: ["Потому что продукты с огорода помогали семьям, когда в магазинах было мало товаров.", "Потому что там можно было отдыхать от работы.", "Потому что государство платило за дачи."], why: "«Овощи и фрукты… помогали пережить годы дефицита»." }),
      rq("q4", [L], { q: "В выражении «отдыхает от городского шума» слово «шум» означает…", options: ["громкие звуки", "работу", "плохую погоду"], why: "«Шум» = rumore: ci si riposa dal rumore della città." }),
    ],
  },
  {
    id: "anna-karenina",
    cefr: "C1",
    title: "Анна Каренина — Часть первая, глава I",
    subtitle: T("L'incipit di Tolstoj: la famiglia Oblonskij nel caos."),
    genre: "literary",
    source: { kind: "public_domain", author: "Лев Толстой", work: "Анна Каренина", year: 1877 },
    objectives: {
      grammar: [T("Participi attivi (бывшею, сошедшиеся) e strumentale arcaico in -ею / -ою"), T("Ordine delle parole ed enfasi (Всё смешалось в доме Облонских)"), T("Comparativo con «более … чем»")],
      comprehension: [T("Cogliere il senso della massima d'apertura"), T("Inferire il conflitto tra i personaggi")],
    },
    paragraphs: [
      {
        text: "Все счастливые семьи похожи друг на друга, каждая несчастливая семья несчастлива по-своему.",
        translation: T("Tutte le famiglie felici si somigliano tra loro; ogni famiglia infelice è infelice a modo suo."),
      },
      {
        text: "Всё смешалось в доме Облонских. Жена узнала, что муж был в связи с бывшею в их доме француженкою-гувернанткой, и объявила мужу, что не может жить с ним в одном доме. Положение это продолжалось уже третий день и мучительно чувствовалось и самими супругами, и всеми членами семьи, и домочадцами. Все члены семьи и домочадцы чувствовали, что нет смысла в их сожительстве и что на каждом постоялом дворе случайно сошедшиеся люди более связаны между собой, чем они, члены семьи и домочадцы Облонских.",
        translation: T("In casa Oblonskij tutto era sottosopra. La moglie aveva scoperto che il marito aveva una relazione con la governante francese che era stata a servizio da loro, e aveva dichiarato al marito che non poteva vivere con lui sotto lo stesso tetto. Questa situazione durava ormai da tre giorni ed era vissuta come un tormento dagli stessi coniugi, da tutti i membri della famiglia e dalla servitù. Tutti, in famiglia e tra la servitù, sentivano che la loro convivenza non aveva più senso e che persone incontratesi per caso in una qualsiasi locanda erano più legate tra loro di quanto lo fossero loro, i familiari e i domestici degli Oblonskij."),
      },
    ],
    glossary: [
      gloss(vocab("pokhozhi", "похожий", "adjective", "simile, somigliante", { reading: "похо́жий", forms: [["forma breve, pl.", "похо́жи"]], coll: ["похо́ж на кого́-то"], notes: "Regge «на» + accusativo: похо́жи друг на дру́га = si somigliano." }), "похожи"),
      gloss(vocab("po-svoemu", "по-своему", "adverb", "a modo proprio", { reading: "по-сво́ему" })),
      gloss(vocab("smeshatsya", "смешаться", "verb", "mescolarsi, confondersi", { reading: "смеша́ться", forms: [["passato, n.", "смеша́лось"]], notes: "«Всё смеша́лось» = tutto era sottosopra; l'espressione è diventata proverbiale." }), "смешалось"),
      gloss(vocab("byt-v-svyazi", "быть в связи", "phrase", "avere una relazione (amorosa)", { register: "literary", notes: "Eufemismo ottocentesco; oggi «име́ть рома́н»." }), "был в связи"),
      gloss(vocab("byvshiy", "бывший", "adjective", "ex, che era stato", { reading: "бы́вший", notes: "Qui al caso strumentale nella forma antica «бы́вшею» (oggi «бы́вшей»): «che era stata in casa loro»." }), "бывшею"),
      gloss(vocab("guvernantka", "гувернантка", "noun", "istitutrice, governante", { reading: "гуверна́нтка", gender: "f", notes: "Nel testo «француженкою-гувернанткой»: strumentale, con la desinenza antica -ою nel primo elemento." }), "гувернанткой"),
      gloss(vocab("muchitelno", "мучительно", "adverb", "in modo tormentoso, dolorosamente", { reading: "мучи́тельно", family: ["му́ка", "му́чить"] })),
      gloss(vocab("domochadtsy", "домочадцы", "noun", "i familiari e la servitù di casa", { reading: "домоча́дцы", register: "literary", notes: "Tutti coloro che vivono in una casa, parenti e servitori." }), "домочадцами"),
      gloss(vocab("sozhitelstvo", "сожительство", "noun", "convivenza", { reading: "сожи́тельство", gender: "n", notes: "Oggi indica soprattutto la convivenza non sposata; in Tolstoj è il vivere insieme sotto un tetto." }), "сожительстве"),
      gloss(vocab("postoyalyy-dvor", "постоялый двор", "phrase", "locanda, stazione di posta", { reading: "постоя́лый двор", register: "literary" }), "постоялом дворе"),
    ],
    notes: [
      { anchor: "Все счастливые семьи похожи друг на друга, каждая несчастливая семья несчастлива по-своему.", kind: "style", note: T("Uno degli incipit più citati della letteratura mondiale: un aforisma generale che introduce subito il tema del romanzo, la famiglia. La ripetizione «несчастливая… несчастлива» crea un effetto di simmetria spezzata.") },
      { anchor: "Всё смешалось в доме Облонских.", kind: "style", note: T("Dopo l'aforisma, il passaggio brusco al caso concreto. L'espressione «Всё смешалось в доме Облонских» si usa ancora oggi, in tono scherzoso, per dire che regna il caos.") },
      { anchor: "бывшею в их доме француженкою-гувернанткой", kind: "grammar", note: T("Strumentale dopo «в связи с». Le desinenze in -ою/-ею sono forme ottocentesche, oggi poetiche; il participio «бывшею» regge un'intera determinazione posta davanti al nome.") },
      { anchor: "и самими супругами, и всеми членами семьи, и домочадцами", kind: "grammar", note: T("Costruzione passiva con lo strumentale d'agente («чувствовалось … супругами»): la situazione era sentita dai coniugi. La ripetizione di «и… и… и…» allarga il cerchio dal centro alla periferia della casa.") },
      { anchor: "случайно сошедшиеся люди", kind: "grammar", note: T("Participio attivo passato di «сойтись» (incontrarsi) usato come attributo: persone che si sono incontrate per caso.") },
    ],
    questions: [
      rq("q1", [G], { q: "Какую роль играет первая фраза романа?", options: ["Это общее наблюдение о семье, которое вводит главную тему романа.", "Это описание дома Облонских.", "Это слова жены Облонского."], why: "L'aforisma generale sulle famiglie introduce il tema; solo dopo si passa al caso concreto degli Oblonskij." }),
      rq("q2", [D], { q: "Что узнала жена Облонского?", options: ["Что у мужа был роман с гувернанткой.", "Что муж потерял работу.", "Что гувернантка уезжает во Францию."], why: "«Жена узнала, что муж был в связи с … француженкою-гувернанткой»." }),
      rq("q3", [I], { q: "Что хочет сказать автор сравнением с постоялым двором?", options: ["Что члены семьи чувствуют себя чужими друг другу, как случайные люди.", "Что Облонские хотят продать дом.", "Что в доме слишком много гостей."], why: "Persone incontratesi per caso in una locanda sono «более связаны», più legate dei membri di questa famiglia: il legame familiare si è spezzato." }),
      rq("q4", [L], { q: "Кто такие «домочадцы»?", options: ["Все, кто живёт в доме: родственники и слуги.", "Соседи Облонских.", "Гости, которые приехали на праздник."], why: "«Домочадцы» = familiari e servitù che vivono sotto lo stesso tetto." }),
    ],
  },
];
