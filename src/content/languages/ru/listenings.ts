/**
 * Listening Lab — Russian. Original scripts graded A1–C1 and an authentic C2 text in the public
 * domain (Chekhov). Scripts are written without stress marks, as the learner would hear them;
 * the stress of key words is given in the glossary.
 */
import type { ListeningDef } from "../../types";
import { T, gloss, listeningTasks, vocab } from "../../dsl";

const L = listeningTasks("ru");

export const ruListenings: ListeningDef[] = [
  {
    id: "kak-proyti-k-metro",
    cefr: "A1",
    title: "Как пройти к метро?",
    subtitle: T("Chiedere la strada per la metropolitana"),
    genre: "dialogue",
    source: { kind: "original" },
    situation: T("Una ragazza chiede a un passante dove si trova la metropolitana."),
    objectives: {
      comprehension: [T("Capire indicazioni stradali semplici"), T("Riconoscere le formule di cortesia per fermare uno sconosciuto")],
      language: [T("Imperativo: идите"), T("Avverbi di luogo: прямо, направо, недалеко")],
    },
    pace: "slow",
    speakers: [
      { id: "anna", name: "Анна", voice: "ru-RU-natasha", role: T("ragazza che chiede la strada") },
      { id: "prokhozhiy", name: "Прохожий", voice: "ru-RU-denis", role: T("passante") },
    ],
    lines: [
      { speaker: "anna", text: "Извините, пожалуйста. Вы не скажете, где здесь метро?", translation: T("Mi scusi. Saprebbe dirmi dov'è la metropolitana qui?") },
      { speaker: "prokhozhiy", text: "Метро? Это недалеко. Идите прямо, потом направо.", translation: T("La metro? Non è lontano. Vada dritto, poi a destra.") },
      { speaker: "anna", text: "Прямо и направо. А это далеко?", translation: T("Dritto e a destra. Ed è lontano?") },
      { speaker: "prokhozhiy", text: "Нет, пять минут пешком. Вы увидите большую букву М.", translation: T("No, cinque minuti a piedi. Vedrà una grande lettera M.") },
      { speaker: "anna", text: "Спасибо. А где можно купить билет?", translation: T("Grazie. E dove si può comprare il biglietto?") },
      { speaker: "prokhozhiy", text: "В метро, в кассе. Или в автомате. Можно платить картой.", translation: T("Nella metro, alla cassa. Oppure al distributore automatico. Si può pagare con la carta.") },
      { speaker: "anna", text: "А сколько стоит билет?", translation: T("E quanto costa il biglietto?") },
      { speaker: "prokhozhiy", text: "Я точно не знаю. Кажется, семьдесят рублей.", translation: T("Non lo so con precisione. Mi pare settanta rubli.") },
      { speaker: "anna", text: "Большое спасибо!", translation: T("Grazie mille!") },
      { speaker: "prokhozhiy", text: "Не за что. Всего доброго!", translation: T("Di niente. Buona giornata!") },
    ],
    glossary: [
      gloss(vocab("nedaleko", "недалеко", "adverb", "non lontano, vicino", { reading: "недалеко́", ex: "Метро недалеко.", ant: ["далеко"] })),
      gloss(vocab("pryamo", "прямо", "adverb", "dritto", { reading: "пря́мо", ex: "Идите прямо." })),
      gloss(vocab("napravo", "направо", "adverb", "a destra (moto)", { reading: "напра́во", ex: "Потом направо.", ant: ["налево"] })),
      gloss(vocab("peshkom", "пешком", "adverb", "a piedi", { reading: "пешко́м", ex: "Пять минут пешком." })),
      gloss(vocab("kassa", "касса", "noun", "cassa, biglietteria", { reading: "ка́сса", gender: "f", ex: "Билеты продают в кассе.", forms: [["prepositivo", "в кассе"]] }), "кассе"),
    ],
    tasks: [
      L.q("t1", "gist", {
        q: "Che cosa chiede Anna al passante?",
        options: ["Dov'è la metropolitana", "Dov'è la stazione dei treni", "A che ora chiude la metro", "Dove può cambiare dei soldi"],
        why: "«Вы не скажете, где здесь метро?» = Saprebbe dirmi dov'è la metro qui? «Метро» è indeclinabile e neutro.",
      }),
      L.q("t2", "detail", {
        q: "Come si arriva alla metro?",
        options: ["Dritto, poi a destra", "A sinistra, poi dritto", "Dritto, poi a sinistra", "A destra, poi ancora a destra"],
        why: "«Идите прямо, потом направо»: прямо = dritto, направо = a destra (a sinistra sarebbe «налево»). Anna lo ripete per sicurezza: «Прямо и направо».",
      }),
      L.q("t3", "detail", {
        q: "Quanto tempo ci vuole per arrivare?",
        options: ["Cinque minuti a piedi", "Cinque minuti in autobus", "Quindici minuti a piedi", "Un'ora"],
        why: "«Пять минут пешком»: пять = cinque, пешком = a piedi. Dopo пять il nome va al genitivo plurale: минут.",
      }),
      L.q("t4", "conversation", {
        q: "Come si rivolge Anna al passante?",
        options: ["Con il Вы di cortesia e una domanda indiretta", "Con il ты, come a un amico", "Senza salutare né scusarsi", "Chiamandolo per nome"],
        why: "«Извините, пожалуйста. Вы не скажете…?»: la domanda alla forma negativa («non mi direbbe…?») è la formula più cortese per fermare uno sconosciuto in russo.",
      }),
      L.q("t5", "inference", {
        q: "Quanto è sicuro il passante del prezzo del biglietto?",
        options: ["Non molto: lo dice ma non ne è certo", "Del tutto: lo sa con precisione", "Per niente: non risponde", "È sicuro perché lavora nella metro"],
        why: "«Я точно не знаю. Кажется…»: «точно» = con esattezza, «кажется» = mi sembra. Dà un'indicazione, ma con riserva.",
      }),
      L.words("t6", {
        options: ["метро", "прямо", "направо", "билет", "картой", "налево", "автобус", "улица", "деньги"],
        heard: [0, 1, 2, 3, 4],
        why: "Si sentono метро, прямо, направо, билет e картой (con la carta). «Налево» (a sinistra) non viene detto: la direzione è a destra. Non si parla né di autobus né di contanti (деньги).",
      }),
      L.dict("t7", 1, "Метро? Это недалеко. Идите прямо, потом направо.", "Avverbi di luogo da imparare insieme: недалеко (non lontano), прямо (dritto), направо (a destra), налево (a sinistra). «Идите» è l'imperativo cortese di «идти»."),
    ],
  },
  {
    id: "soobshchenie-ot-igorya",
    cefr: "A2",
    title: "Сообщение от Игоря",
    subtitle: T("Un invito alla dacia in un messaggio vocale"),
    genre: "voicemail",
    source: { kind: "original" },
    situation: T("Igor lascia un messaggio vocale alla sua amica Olja per invitarla alla dacia nel fine settimana."),
    objectives: {
      comprehension: [T("Capire un invito: quando, come, che cosa portare"), T("Calcolare la durata di un viaggio da più informazioni")],
      language: [T("Verbi di moto: ехать, поехать"), T("Imperativo e imperativo negativo: возьми, не покупай, перезвони")],
    },
    speakers: [{ id: "igor", name: "Игорь", voice: "ru-RU-denis", role: T("un amico di Olja") }],
    lines: [
      { speaker: "igor", text: "Привет, Оля, это Игорь. Звоню тебе, потому что ты не отвечаешь на сообщения.", translation: T("Ciao Olja, sono Igor. Ti chiamo perché non rispondi ai messaggi.") },
      { speaker: "igor", text: "В субботу мы с Леной едем на дачу. Хочешь поехать с нами?", translation: T("Sabato io e Lena andiamo alla dacia. Vuoi venire con noi?") },
      { speaker: "igor", text: "Мы поедем на электричке в девять утра с Белорусского вокзала. Встретимся у кассы.", translation: T("Andremo con il treno suburbano alle nove di mattina dalla stazione Belorusskij. Ci vediamo alla biglietteria.") },
      { speaker: "igor", text: "Дорога занимает примерно полтора часа, а потом ещё двадцать минут пешком.", translation: T("Il viaggio dura circa un'ora e mezza, e poi ci sono altri venti minuti a piedi.") },
      { speaker: "igor", text: "Возьми с собой тёплую куртку: вечером там холодно, особенно у реки.", translation: T("Porta una giacca pesante: la sera lì fa freddo, soprattutto vicino al fiume.") },
      { speaker: "igor", text: "Еду не покупай, мама Лены уже всё приготовила.", translation: T("Non comprare da mangiare, la mamma di Lena ha già preparato tutto.") },
      { speaker: "igor", text: "Перезвони мне, пожалуйста, до пятницы. Пока!", translation: T("Richiamami entro venerdì, per favore. Ciao!") },
    ],
    glossary: [
      gloss(vocab("poltora-chasa", "полтора часа", "phrase", "un'ora e mezza", { reading: "полтора́ часа́", ex: "Дорога занимает полтора часа." })),
      gloss(vocab("perezvonit", "перезвонить", "verb", "richiamare (al telefono)", { reading: "перезвони́ть", ex: "Перезвони мне вечером.", forms: [["imperativo", "перезвони"]] }), "Перезвони"),
    ],
    tasks: [
      L.q("t1", "gist", {
        q: "Perché Igor chiama Olja?",
        options: ["Per invitarla alla dacia sabato", "Per chiederle di cucinare per sabato", "Per dirle che il viaggio è annullato", "Per chiederle un passaggio in macchina"],
        why: "«В субботу мы с Леной едем на дачу. Хочешь поехать с нами?» Il resto (treno, giacca, cibo) sono i dettagli dell'invito. «Мы с Леной» = io e Lena.",
      }),
      L.q("t2", "detail", {
        q: "Come e quando partono?",
        options: ["In treno suburbano, alle nove di mattina", "In macchina, alle nove di sera", "In autobus, alle nove di mattina", "In treno, alle dieci"],
        why: "«Мы поедем на электричке в девять утра»: электричка è il treno suburbano; «утра» (del mattino) precisa che sono le 9:00, non le 21:00.",
      }),
      L.q("t3", "detail", {
        q: "Che cosa deve portare Olja?",
        options: ["Una giacca pesante", "Da mangiare", "Un sacco a pelo", "Niente: deve solo comprare il biglietto"],
        why: "«Возьми с собой тёплую куртку». Il cibo invece no: «Еду не покупай» (imperativo negativo imperfettivo: non comprare).",
      }),
      L.q("t4", "inference", {
        q: "Quanto dura in tutto il viaggio fino alla dacia?",
        options: ["Quasi due ore", "Un'ora e mezza", "Venti minuti", "Più di tre ore"],
        why: "«Полтора часа» (un'ora e mezza) di treno + «ещё двадцать минут пешком»: in tutto circa un'ora e cinquanta. Il totale non viene detto: va calcolato.",
      }),
      L.q("t5", "inference", {
        q: "Perché Igor lascia un messaggio vocale invece di scrivere?",
        options: ["Perché Olja non risponde ai messaggi scritti", "Perché non ha internet", "Perché il messaggio è troppo lungo", "Perché ha perso il numero di Lena"],
        why: "«Звоню тебе, потому что ты не отвечаешь на сообщения»: «сообщения» qui sono i messaggi scritti, a cui Olja non risponde.",
      }),
      L.words("t6", {
        options: ["дачу", "электричке", "куртку", "реки", "вокзала", "машине", "самолёте", "озера", "шапку"],
        heard: [0, 1, 2, 3, 4],
        why: "Si sentono дачу, электричке, куртку, реки (у реки, vicino al fiume) e вокзала (с вокзала, dalla stazione). Non si va in macchina; il freddo è vicino al fiume, non al lago (озеро); Igor parla di una giacca, non di un berretto (шапка).",
      }),
      L.dict("t7", 5, "Еду не покупай, мама Лены уже всё приготовила.", "«Еда» (cibo) all'accusativo: «еду». Attenzione: «еду» è anche la prima persona di «ехать» (я еду, io vado), solo il contesto distingue. «Лены» è il genitivo di Лена: la mamma di Lena.", ["Еду не покупай, мама Лены уже все приготовила."]),
    ],
  },
  {
    id: "na-velosipede-do-baykala",
    cefr: "B1",
    title: "На велосипеде до Байкала",
    subtitle: T("Intervista radiofonica a un uomo che ha attraversato la Russia in bicicletta"),
    genre: "interview",
    source: { kind: "original" },
    situation: T("In un programma radiofonico, la conduttrice Marina intervista Aleksej, che l'estate scorsa è andato in bicicletta da Mosca al lago Bajkal."),
    objectives: {
      comprehension: [T("Seguire il racconto di un viaggio: motivi, difficoltà, ricordi"), T("Capire numeri e durate")],
      language: [T("Aspetto: проезжал (ripetuto) / проехал (concluso)"), T("Verbi di moto con prefisso: проехать")],
    },
    speakers: [
      { id: "marina", name: "Марина", voice: "ru-RU-natasha", role: T("conduttrice") },
      { id: "aleksey", name: "Алексей", voice: "ru-RU-denis", role: T("viaggiatore") },
    ],
    lines: [
      { speaker: "marina", text: "Добрый вечер! В студии Алексей Смирнов. Прошлым летом он проехал на велосипеде от Москвы до Байкала. Алексей, зачем вам это было нужно?", translation: T("Buonasera! In studio c'è Aleksej Smirnov. L'estate scorsa è andato in bicicletta da Mosca al Bajkal. Aleksej, perché l'ha fatto?") },
      { speaker: "aleksey", text: "Честно говоря, я давно мечтал о таком путешествии. Я работал в офисе и понял, что хочу увидеть свою страну не из окна поезда.", translation: T("A dire il vero, sognavo da tempo un viaggio così. Lavoravo in ufficio e ho capito che volevo vedere il mio paese non dal finestrino di un treno.") },
      { speaker: "marina", text: "Сколько времени заняла дорога?", translation: T("Quanto tempo ci è voluto?") },
      { speaker: "aleksey", text: "Почти три месяца. Я проезжал примерно сто километров в день, а иногда отдыхал по два-три дня в маленьких городах.", translation: T("Quasi tre mesi. Facevo circa cento chilometri al giorno, e a volte mi riposavo due o tre giorni in qualche cittadina.") },
      { speaker: "marina", text: "Было трудно?", translation: T("È stato difficile?") },
      { speaker: "aleksey", text: "Очень. Особенно в Сибири: там часто шли дожди, а дороги иногда были просто ужасные. Один раз у меня сломался велосипед, и я два дня ждал запчасти.", translation: T("Molto. Soprattutto in Siberia: pioveva spesso, e le strade a volte erano semplicemente terribili. Una volta mi si è rotta la bici e ho aspettato due giorni i pezzi di ricambio.") },
      { speaker: "marina", text: "А что вам больше всего запомнилось?", translation: T("E che cosa le è rimasto più impresso?") },
      { speaker: "aleksey", text: "Люди. Меня постоянно приглашали домой, кормили, предлагали переночевать. Я этого совсем не ожидал.", translation: T("Le persone. Mi invitavano continuamente a casa, mi davano da mangiare, mi offrivano di passare la notte. Non me lo aspettavo per niente.") },
      { speaker: "marina", text: "Поедете ещё раз?", translation: T("Ci tornerà?") },
      { speaker: "aleksey", text: "Обязательно. Но в следующий раз, наверное, возьму с собой друга.", translation: T("Senz'altro. Ma la prossima volta probabilmente porterò con me un amico.") },
    ],
    glossary: [
      gloss(vocab("mechtat", "мечтать", "verb", "sognare (desiderare)", { reading: "мечта́ть", ex: "Я давно мечтал о таком путешествии.", notes: "Regge о + prepositivo: мечтать о чём." }), "мечтал"),
      gloss(vocab("zapchasti", "запчасти", "noun", "pezzi di ricambio", { reading: "запча́сти", ex: "Я ждал запчасти.", notes: "Da «запасные части»." })),
      gloss(vocab("perenochevat", "переночевать", "verb", "pernottare, passare la notte", { reading: "переночева́ть", ex: "Мне предложили переночевать." })),
      gloss(vocab("zapomnitsya", "запомниться", "verb", "restare impresso (nella memoria)", { reading: "запо́мниться", ex: "Что вам больше всего запомнилось?", notes: "Costruzione impersonale: ciò che si ricorda è il soggetto, chi ricorda è al dativo." }), "запомнилось"),
      gloss(vocab("obyazatelno", "обязательно", "adverb", "senz'altro, sicuramente", { reading: "обяза́тельно", ex: "Обязательно приеду!" })),
    ],
    tasks: [
      L.q("t1", "gist", {
        q: "Di che cosa parla l'intervista?",
        options: ["Di un viaggio in bicicletta da Mosca al lago Bajkal", "Di un viaggio in treno attraverso la Siberia", "Di come riparare una bicicletta", "Del turismo sul lago Bajkal"],
        why: "«Прошлым летом он проехал на велосипеде от Москвы до Байкала»: l'intervista racconta motivi, difficoltà e ricordi di quel viaggio. Il treno è proprio ciò che Aleksej non voleva.",
      }),
      L.q("t2", "detail", {
        q: "Quanto è durato il viaggio?",
        options: ["Quasi tre mesi", "Più di tre mesi", "Tre settimane", "Cento giorni esatti"],
        why: "«Почти три месяца»: почти = quasi. «Сто километров в день» è la distanza giornaliera, non la durata.",
      }),
      L.q("t3", "detail", {
        q: "Che cosa è successo una volta in Siberia?",
        options: ["Gli si è rotta la bici e ha aspettato due giorni i pezzi di ricambio", "Si è perso per due giorni", "È stato fermato dalla polizia", "Si è ammalato per la pioggia"],
        why: "«Один раз у меня сломался велосипед, и я два дня ждал запчасти». «У меня сломался» = mi si è rotto: la costruzione con у + genitivo indica a chi succede.",
      }),
      L.q("t4", "conversation", {
        q: "Come risponde Aleksej alla domanda «Было трудно?»",
        options: ["Conferma con una sola parola, poi porta degli esempi concreti", "Dice che non è stato difficile", "Evita la domanda e parla d'altro", "Dice che non se lo ricorda"],
        why: "«Очень.» (Molto.) e poi «Особенно в Сибири: …»: la risposta breve e i dettagli dopo i due punti sono un modo naturale di argomentare nel parlato.",
      }),
      L.q("t5", "inference", {
        q: "Che cosa lascia capire la frase «в следующий раз, наверное, возьму с собой друга»?",
        options: ["Che viaggiare da solo a volte è stato pesante", "Che il viaggio con un amico è più economico", "Che l'amico era arrabbiato di non essere stato invitato", "Che non vuole più viaggiare"],
        why: "Aleksej non lo dice apertamente, ma dopo aver raccontato pioggia, strade pessime e due giorni di attesa da solo, la scelta di un compagno fa capire che la solitudine ha pesato.",
      }),
      L.words("t6", {
        options: ["велосипеде", "Байкала", "Сибири", "дожди", "запчасти", "самолёте", "машину", "горы", "палатке"],
        heard: [0, 1, 2, 3, 4],
        why: "Si sentono велосипеде, Байкала, Сибири, дожди e запчасти. Aleksej non parla di montagne né di tenda: dormiva spesso da chi lo ospitava.",
      }),
      L.dict("t7", 9, "Обязательно. Но в следующий раз, наверное, возьму с собой друга.", "«Возьму» è il futuro di «взять» (perfettivo): un'azione unica e conclusa. «Друга» è accusativo animato: per i maschili animati coincide con il genitivo."),
    ],
  },
  {
    id: "pisat-ot-ruki",
    cefr: "B2",
    title: "Нужно ли учить детей писать от руки?",
    subtitle: T("Un dibattito radiofonico con una maestra elementare"),
    genre: "interview",
    source: { kind: "original" },
    situation: T("Il conduttore Sergej discute con Ol'ga Petrova, maestra elementare, se nell'era dei computer abbia ancora senso insegnare a scrivere a mano."),
    objectives: {
      comprehension: [T("Riconoscere una tesi e gli argomenti che la sostengono"), T("Capire il ruolo di chi fa l'avvocato del diavolo")],
      language: [T("Participi: написанные от руки"), T("Costruzioni con чтобы e вопрос в том, …")],
    },
    speakers: [
      { id: "sergey", name: "Сергей", voice: "ru-RU-denis", role: T("conduttore") },
      { id: "olga", name: "Ольга", voice: "ru-RU-natasha", role: T("maestra elementare") },
    ],
    lines: [
      { speaker: "sergey", text: "Сегодня мы говорим о том, нужно ли в эпоху компьютеров учить детей писать от руки. У нас в гостях Ольга Петрова, учительница начальных классов. Ольга, многие родители считают, что это пустая трата времени. Вы с ними согласны?", translation: T("Oggi parliamo di se, nell'epoca dei computer, sia necessario insegnare ai bambini a scrivere a mano. Nostra ospite è Ol'ga Petrova, maestra elementare. Ol'ga, molti genitori pensano che sia una perdita di tempo. Lei è d'accordo?") },
      { speaker: "olga", text: "Нет, не согласна. Когда ребёнок пишет от руки, он не просто записывает слова, он их запоминает. Некоторые исследования показывают, что конспекты, написанные от руки, помогают лучше понять материал.", translation: T("No, non sono d'accordo. Quando un bambino scrive a mano non si limita a trascrivere le parole: le memorizza. Alcune ricerche mostrano che gli appunti presi a mano aiutano a capire meglio la materia.") },
      { speaker: "sergey", text: "Но ведь взрослые сегодня почти не пишут ручкой. Зачем тратить на это столько часов?", translation: T("Ma gli adulti oggi non scrivono quasi più a penna. Perché dedicarci tante ore?") },
      { speaker: "olga", text: "Я не говорю, что нужно отказаться от клавиатуры.", translation: T("Non dico che bisogna rinunciare alla tastiera.") },
      { speaker: "olga", text: "Дети должны уметь и то, и другое. Вопрос в том, с чего начинать.", translation: T("I bambini devono saper fare l'una e l'altra cosa. La questione è da che cosa cominciare.") },
      { speaker: "sergey", text: "И с чего же?", translation: T("E da che cosa, allora?") },
      { speaker: "olga", text: "С руки. Пока ребёнок учится писать буквы, он одновременно учится видеть, из каких частей они состоят. Печатать гораздо проще, если ты уже понимаешь, как устроено слово.", translation: T("Dalla mano. Mentre impara a scrivere le lettere, il bambino impara anche a vedere di quali parti sono fatte. Scrivere a tastiera è molto più facile se capisci già come è fatta una parola.") },
      { speaker: "sergey", text: "А как же почерк? Многие дети пишут так, что их невозможно прочитать.", translation: T("E la calligrafia? Molti bambini scrivono in modo illeggibile.") },
      { speaker: "olga", text: "Красивый почерк — не главное. Главное, чтобы ребёнку было удобно и чтобы он не боялся писать.", translation: T("Una bella calligrafia non è la cosa principale. La cosa principale è che il bambino si senta a suo agio e non abbia paura di scrivere.") },
    ],
    glossary: [
      gloss(vocab("ot-ruki", "от руки", "phrase", "a mano", { reading: "от руки́", ex: "Писать от руки." })),
      gloss(vocab("pustaya-trata", "пустая трата времени", "phrase", "una perdita di tempo", { ex: "Это пустая трата времени." })),
      gloss(vocab("konspekt", "конспект", "noun", "appunti (di una lezione), riassunto", { reading: "конспе́кт", gender: "m", ex: "Конспекты, написанные от руки…", forms: [["plurale", "конспекты"]] }), "конспекты"),
      gloss(vocab("klaviatura", "клавиатура", "noun", "tastiera", { reading: "клавиату́ра", gender: "f", ex: "Отказаться от клавиатуры.", forms: [["genitivo", "клавиатуры"]] }), "клавиатуры"),
      gloss(vocab("pocherk", "почерк", "noun", "calligrafia, grafia", { reading: "по́черк", gender: "m", ex: "У него красивый почерк." })),
    ],
    tasks: [
      L.q("t1", "gist", {
        q: "Qual è la posizione di Ol'ga?",
        options: ["Bisogna insegnare a scrivere a mano, senza rinunciare alla tastiera", "Bisogna sostituire la scrittura a mano con la tastiera", "La scrittura a mano serve solo per avere una bella calligrafia", "Non ha un'opinione precisa"],
        why: "«Нет, не согласна» e poi «Дети должны уметь и то, и другое»: entrambe le abilità, ma cominciando dalla mano («С руки»).",
      }),
      L.q("t2", "detail", {
        q: "Che cosa mostrano, secondo Ol'ga, alcune ricerche?",
        options: ["Che gli appunti presi a mano aiutano a capire meglio", "Che i bambini scrivono più velocemente a mano", "Che la tastiera rovina la calligrafia", "Che i genitori preferiscono la scrittura a mano"],
        why: "«Конспекты, написанные от руки, помогают лучше понять материал»: «написанные» è un participio passato passivo, come «scritti» in italiano.",
      }),
      L.q("t3", "detail", {
        q: "Che cosa conta di più per Ol'ga quando si parla di calligrafia?",
        options: ["Che il bambino si senta a suo agio e non abbia paura di scrivere", "Che la scrittura sia bella", "Che il bambino scriva velocemente", "Che usi la penna giusta"],
        why: "«Красивый почерк — не главное. Главное, чтобы ребёнку было удобно и чтобы он не боялся писать.» Dopo «главное, чтобы» il verbo va al passato (было, боялся), come il congiuntivo italiano.",
      }),
      L.q("t4", "conversation", {
        q: "Che ruolo ha Sergej nella conversazione?",
        options: ["Riporta le obiezioni più comuni per mettere alla prova la tesi dell'ospite", "Sostiene apertamente la posizione di Ol'ga", "È d'accordo con i genitori e non cambia idea", "Si limita a presentare l'ospite"],
        why: "Prima cita i genitori («многие родители считают…»), poi gli adulti che non scrivono più a penna, poi la calligrafia: fa l'avvocato del diavolo. «Ведь» rafforza l'obiezione («ma in fondo…»).",
      }),
      L.q("t5", "inference", {
        q: "Perché, secondo Ol'ga, è meglio cominciare dalla mano?",
        options: ["Perché scrivendo a mano il bambino capisce come sono fatte lettere e parole, e poi scrive meglio anche a tastiera", "Perché la tastiera è troppo difficile per i bambini piccoli", "Perché a scuola non ci sono abbastanza computer", "Perché i genitori lo chiedono"],
        why: "Il ragionamento è in due passi: scrivendo le lettere si impara «из каких частей они состоят»; e «печатать гораздо проще, если ты уже понимаешь, как устроено слово». La mano prepara la tastiera.",
      }),
      L.words("t6", {
        options: ["клавиатуры", "почерк", "буквы", "родители", "конспекты", "планшет", "экран", "тетради", "карандаш"],
        heard: [0, 1, 2, 3, 4],
        why: "Si sentono клавиатуры, почерк, буквы, родители e конспекты. Nessuno nomina tablet, schermi, quaderni (тетради) o matite: si parla di «ручка», la penna.",
      }),
      L.dict("t7", 3, "Я не говорю, что нужно отказаться от клавиатуры.", "«Отказаться от чего» = rinunciare a qualcosa: от + genitivo, quindi «клавиатуры». Prima di «что» ci vuole la virgola."),
    ],
  },
  {
    id: "vid-glagola",
    cefr: "C1",
    title: "Зачем русскому глаголу два вида?",
    subtitle: T("Una lezione sull'aspetto verbale"),
    genre: "lecture",
    source: { kind: "original" },
    situation: T("Un docente di lingua russa apre una lezione per studenti italiani sull'aspetto perfettivo e imperfettivo."),
    objectives: {
      comprehension: [T("Seguire una spiegazione grammaticale data interamente in russo"), T("Distinguere definizione, esempio e consiglio pratico")],
      language: [T("Lessico metalinguistico: совершенный и несовершенный вид, результат, процесс"), T("Costruzioni impersonali: не стоит + infinito")],
    },
    speakers: [{ id: "prepod", name: "Преподаватель", voice: "ru-RU-denis", role: T("docente di russo") }],
    lines: [
      { speaker: "prepod", text: "Для итальянца одна из самых трудных тем русской грамматики — вид глагола. Почему у одного действия две формы: делать и сделать, писать и написать?", translation: T("Per un italiano uno degli argomenti più difficili della grammatica russa è l'aspetto del verbo. Perché una stessa azione ha due forme: делать e сделать, писать e написать?") },
      { speaker: "prepod", text: "Начнём с того, что вид — это не время. Он показывает не когда произошло действие, а как говорящий на него смотрит.", translation: T("Cominciamo col dire che l'aspetto non è il tempo. Non indica quando è avvenuta l'azione, ma come la guarda chi parla.") },
      { speaker: "prepod", text: "Совершенный вид представляет действие как целое, с результатом: я написал письмо, и письмо готово.", translation: T("L'aspetto perfettivo presenta l'azione come un tutto, con il suo risultato: ho scritto la lettera, e la lettera è pronta.") },
      { speaker: "prepod", text: "Несовершенный вид смотрит на действие изнутри: как на процесс, на повторение или просто на сам факт, без внимания к результату.", translation: T("L'aspetto imperfettivo guarda l'azione dall'interno: come un processo, come una ripetizione o semplicemente come un fatto, senza badare al risultato.") },
      { speaker: "prepod", text: "Поэтому вопрос «Вы читали эту книгу?» вполне естественен, даже если вы прочитали её до конца. Говорящего интересует опыт, а не результат.", translation: T("Per questo la domanda «Ha letto questo libro?» con l'imperfettivo è del tutto naturale, anche se l'ha letto fino in fondo. A chi parla interessa l'esperienza, non il risultato.") },
      { speaker: "prepod", text: "Итальянский язык выражает похожие различия с помощью разных прошедших времён, но совпадение лишь частичное.", translation: T("L'italiano esprime differenze simili con diversi tempi del passato, ma la corrispondenza è solo parziale.") },
      { speaker: "prepod", text: "Поэтому не стоит искать в русском виде точный перевод итальянских времён. Лучше спрашивать себя: что здесь важно — результат, процесс или повторение?", translation: T("Per questo non conviene cercare nell'aspetto russo la traduzione esatta dei tempi italiani. Meglio chiedersi: che cosa conta qui, il risultato, il processo o la ripetizione?") },
    ],
    glossary: [
      gloss(vocab("sovershennyy-vid", "совершенный вид", "phrase", "aspetto perfettivo", { reading: "соверше́нный вид", register: "technical", ex: "«Сделать» — глагол совершенного вида." })),
      gloss(vocab("nesovershennyy-vid", "несовершенный вид", "phrase", "aspetto imperfettivo", { reading: "несоверше́нный вид", register: "technical", ex: "«Делать» — глагол несовершенного вида." })),
      gloss(vocab("iznutri", "изнутри", "adverb", "dall'interno", { reading: "изнутри́", ex: "Смотреть на действие изнутри." })),
      gloss(vocab("povtorenie", "повторение", "noun", "ripetizione", { reading: "повторе́ние", gender: "n", ex: "Несовершенный вид выражает повторение." })),
      gloss(vocab("ne-stoit", "не стоит", "phrase", "non conviene, non vale la pena (+ infinito)", { ex: "Не стоит искать точный перевод." })),
    ],
    tasks: [
      L.q("t1", "gist", {
        q: "Qual è l'idea centrale della lezione?",
        options: ["L'aspetto non indica quando avviene l'azione, ma come la guarda chi parla", "L'aspetto russo corrisponde ai tempi del passato italiano", "L'aspetto perfettivo si usa solo al passato", "Per imparare l'aspetto bisogna memorizzare liste di verbi"],
        why: "«Вид — это не время. Он показывает не когда произошло действие, а как говорящий на него смотрит.» È la frase che regge tutta la lezione.",
      }),
      L.q("t2", "detail", {
        q: "Che cosa esprime l'aspetto perfettivo?",
        options: ["L'azione vista come un tutto, con il suo risultato", "Un'azione abituale", "Un'azione in corso", "Un'azione futura"],
        why: "«Совершенный вид представляет действие как целое, с результатом: я написал письмо, и письмо готово.» L'esempio mostra il risultato: la lettera è pronta.",
      }),
      L.q("t3", "detail", {
        q: "Perché «Вы читали эту книгу?» va bene anche se il libro è stato letto fino in fondo?",
        options: ["Perché interessa l'esperienza, non il risultato", "Perché «читать» non ha un perfettivo", "Perché nelle domande si usa sempre l'imperfettivo", "Perché è una forma di cortesia"],
        why: "«Говорящего интересует опыт, а не результат»: chi chiede vuole sapere se l'esperienza c'è stata, non parla di un libro finito in un momento preciso.",
      }),
      L.q("t4", "inference", {
        q: "Che cosa consiglia, in pratica, il docente agli studenti italiani?",
        options: ["Di non tradurre meccanicamente passato prossimo e imperfetto, ma chiedersi che cosa conta nell'azione", "Di usare l'imperfettivo quando in italiano c'è l'imperfetto", "Di usare il perfettivo quando in italiano c'è il passato prossimo", "Di evitare i verbi al passato"],
        why: "«Не стоит искать… точный перевод итальянских времён», perché la corrispondenza è «лишь частичное». La regola pratica è la domanda finale: risultato, processo o ripetizione?",
      }),
      L.words("t5", {
        options: ["результат", "процесс", "повторение", "опыт", "письмо", "падеж", "словарь", "ударение", "суффикс"],
        heard: [0, 1, 2, 3, 4],
        why: "Si sentono результат, процесс, повторение, опыт e письмо. In una lezione di grammatica ci si aspetterebbero anche «падеж», «ударение» o «суффикс», ma non vengono detti.",
      }),
      L.dict("t6", 2, "Совершенный вид представляет действие как целое, с результатом: я написал письмо, и письмо готово.", "«Представлять что как что» = presentare qualcosa come qualcosa. «Написал» è il passato perfettivo di «написать»; «готово» è un aggettivo breve neutro, concordato con «письмо»."),
    ],
  },
  {
    id: "dama-s-sobachkoy",
    cefr: "C2",
    title: "Дама с собачкой",
    subtitle: T("Anton Čechov: l'inizio del racconto"),
    genre: "story",
    source: { kind: "public_domain", author: "Антон Чехов", work: "Дама с собачкой", year: 1899 },
    situation: T("Le prime righe del racconto di Čechov: a Jalta, località di villeggiatura sul Mar Nero, compare una signora sconosciuta."),
    objectives: {
      comprehension: [T("Seguire un testo letterario autentico ascoltato senza supporto scritto"), T("Cogliere il punto di vista e l'ironia del narratore")],
      language: [T("Participi e gerundi: проживший, привыкший, сидя"), T("Costruzioni impersonali: говорили, называли")],
    },
    speakers: [{ id: "narr", name: "Голос", voice: "ru-RU-denis" }],
    lines: [
      { speaker: "narr", text: "Говорили, что на набережной появилось новое лицо: дама с собачкой.", translation: T("Si diceva che sul lungomare fosse comparso un volto nuovo: una signora con un cagnolino.") },
      { speaker: "narr", text: "Дмитрий Дмитрич Гуров, проживший в Ялте уже две недели и привыкший тут, тоже стал интересоваться новыми лицами.", translation: T("Dmitrij Dmitrič Gurov, che viveva a Jalta già da due settimane e ci si era abituato, cominciò anche lui a interessarsi ai volti nuovi.") },
      { speaker: "narr", text: "Сидя в павильоне у Верне, он видел, как по набережной прошла молодая дама, невысокого роста блондинка, в берете; за нею бежал белый шпиц.", translation: T("Seduto nel padiglione di Vernet, vide passare sul lungomare una giovane signora, una bionda di statura non alta, con un basco; dietro di lei correva uno spitz bianco.") },
      { speaker: "narr", text: "И потом он встречал её в городском саду и на сквере, по нескольку раз в день.", translation: T("E poi la incontrava nel giardino pubblico e nella piazzetta, più volte al giorno.") },
      { speaker: "narr", text: "Она гуляла одна, всё в том же берете, с белым шпицем; никто не знал, кто она, и называли её просто так: дама с собачкой.", translation: T("Passeggiava da sola, sempre con lo stesso basco, con lo spitz bianco; nessuno sapeva chi fosse, e la chiamavano semplicemente così: la signora con il cagnolino.") },
      { speaker: "narr", text: "«Если она здесь без мужа и без знакомых, — соображал Гуров, — то было бы не лишнее познакомиться с ней».", translation: T("«Se è qui senza marito e senza conoscenti», rifletteva Gurov, «non sarebbe male fare la sua conoscenza».") },
    ],
    glossary: [
      gloss(vocab("shpits", "шпиц", "noun", "spitz (razza di cane)", { reading: "шпиц", gender: "m", ex: "За нею бежал белый шпиц." })),
      gloss(vocab("soobrazhat", "соображать", "verb", "riflettere, ragionare tra sé", { reading: "сообража́ть", ex: "— Если она здесь одна, — соображал он…", register: "literary" }), "соображал"),
      gloss(vocab("ne-lishnee", "не лишнее", "phrase", "non sarebbe male, non guasterebbe", { reading: "не ли́шнее", ex: "Было бы не лишнее познакомиться.", register: "literary" })),
    ],
    tasks: [
      L.q("t1", "gist", {
        q: "Che cosa racconta l'inizio del racconto?",
        options: ["L'arrivo di una signora sconosciuta a Jalta e l'interesse che suscita in Gurov", "Il matrimonio di Gurov", "La vita di una signora che alleva cani", "La partenza di Gurov da Jalta"],
        why: "Si comincia con le voci («Говорили…») e si finisce con il proposito di Gurov («познакомиться с ней»): in poche righe c'è l'innesco di tutta la storia.",
      }),
      L.q("t2", "detail", {
        q: "Come viene descritta la signora?",
        options: ["Giovane, bionda, non alta, con un basco e uno spitz bianco", "Anziana, con un cappello e un cane nero", "Alta e bruna, sempre in compagnia del marito", "Giovane, con un ombrello e un gatto"],
        why: "«Молодая дама, невысокого роста блондинка, в берете; за нею бежал белый шпиц.» «Невысокого роста» (genitivo di qualità) = di statura non alta.",
      }),
      L.q("t3", "detail", {
        q: "Dove e quanto spesso Gurov la incontra?",
        options: ["Nel giardino pubblico e nella piazzetta, più volte al giorno", "Al ristorante, ogni sera", "In spiaggia, una volta alla settimana", "A teatro, una sola volta"],
        why: "«Он встречал её в городском саду и на сквере, по нескольку раз в день.» L'imperfettivo «встречал» indica incontri ripetuti.",
      }),
      L.q("t4", "inference", {
        q: "Che cosa rivela il pensiero finale di Gurov?",
        options: ["Un calcolo da seduttore: la signora è sola, quindi avvicinarla potrebbe essere facile", "Una sincera preoccupazione per la signora", "Il timore di essere visto con lei", "La volontà di aiutarla a trovare il marito"],
        why: "«Если она здесь без мужа и без знакомых… то было бы не лишнее познакомиться»: l'ipotesi (è sola) e la conseguenza (avvicinarla) sono formulate con distacco, quasi da conto economico. «Не лишнее» è un'attenuazione ironica.",
      }),
      L.q("t5", "inference", {
        q: "Che cosa suggeriscono le forme impersonali «Говорили…» e «называли её…»?",
        options: ["Un ambiente di villeggiatura annoiato, dove tutti osservano e commentano i nuovi arrivati", "Che la signora è famosa", "Che il narratore non conosce i personaggi", "Che la storia è un fatto di cronaca"],
        why: "Nessun soggetto: «говорили», «называли» = la gente diceva, la chiamavano. È la voce collettiva della località di villeggiatura, dove una signora con un cane basta a fare notizia.",
      }),
      L.words("t6", {
        options: ["набережной", "собачкой", "берете", "шпиц", "мужа", "шляпе", "кошкой", "пляже", "морем"],
        heard: [0, 1, 2, 3, 4],
        why: "Si sentono набережной, собачкой, берете, шпиц e мужа. La signora porta un basco, non un cappello (шляпа); il mare non viene nominato: la scena è tutta sul lungomare e nei giardini.",
      }),
      L.dict("t7", 0, "Говорили, что на набережной появилось новое лицо: дама с собачкой.", "Il verbo «появилось» è neutro perché concorda con «лицо». «С собачкой»: с + strumentale; «собачка» è il diminutivo affettuoso di «собака»."),
    ],
  },
];
