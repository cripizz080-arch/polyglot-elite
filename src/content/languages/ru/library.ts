/**
 * Reading Studio — Russian library, second set: dialogue, letter, biography, science, history
 * and literature, from A1 to C2. Originals written for the course, except the C2 text: the
 * opening of Dostoevsky's "Записки из подполья" (1864, public domain), printed with «ё» as
 * learners' editions do.
 */
import type { ReadingDef } from "../../types";
import { T, gloss, rq, vocab } from "../../dsl";

const G = "ru.lettura.globale";
const D = "ru.lettura.dettagli";
const I = "ru.lettura.inferenza";
const L = "ru.lettura.lessico";

export const ruLibrary: ReadingDef[] = [
  {
    id: "v-magazine",
    cefr: "A1",
    title: "В магазине",
    subtitle: T("Fare la spesa in un piccolo negozio: chiedere, pagare, capire i prezzi."),
    genre: "dialogue",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Imperativo di cortesia: «Дайте, пожалуйста…»"), T("Accusativo femminile in -у: бутылку, маленькую"), T("Domande sul prezzo: «Сколько стоит…?», «Сколько с меня?»")],
      comprehension: [T("Seguire un breve dialogo d'acquisto"), T("Ricavare prezzi e prodotti")],
    },
    paragraphs: [
      {
        text: "Продавщица: Добрый день! Что вы хотите?\nМарко: Здравствуйте. Дайте, пожалуйста, хлеб и бутылку воды.\nПродавщица: Вам большую или маленькую?\nМарко: Маленькую. И ещё сыр. Сколько стоит этот сыр?\nПродавщица: Триста рублей.",
        translation: T("Commessa: Buongiorno! Che cosa desidera?\nMarco: Buongiorno. Mi dia, per favore, del pane e una bottiglia d'acqua.\nCommessa: La vuole grande o piccola?\nMarco: Piccola. E anche del formaggio. Quanto costa questo formaggio?\nCommessa: Trecento rubli."),
      },
      {
        text: "Марко: Хорошо. А молоко у вас есть?\nПродавщица: Есть. Вот, пожалуйста. Это всё?\nМарко: Да, всё. Сколько с меня?\nПродавщица: Пятьсот двадцать рублей. Пакет нужен?\nМарко: Нет, спасибо. Можно картой?\nПродавщица: Конечно. Спасибо за покупку!",
        translation: T("Marco: Va bene. E il latte ce l'avete?\nCommessa: Sì. Ecco a lei. È tutto?\nMarco: Sì, è tutto. Quanto le devo?\nCommessa: Cinquecentoventi rubli. Le serve un sacchetto?\nMarco: No, grazie. Posso pagare con la carta?\nCommessa: Certo. Grazie per l'acquisto!"),
      },
    ],
    glossary: [
      gloss(vocab("prodavshchitsa", "продавщица", "noun", "commessa", { reading: "продавщи́ца", gender: "f", forms: [["maschile", "продаве́ц"]] }), "Продавщица"),
      gloss(vocab("dayte", "дайте", "verb", "date, mi dia (imperativo di cortesia di «дать»)", { reading: "да́йте", notes: "«Дайте, пожалуйста…» è la formula normale per chiedere qualcosa in un negozio. Informale: «дай»." })),
      gloss(vocab("butylka", "бутылка", "noun", "bottiglia", { reading: "буты́лка", gender: "f", forms: [["accusativo", "буты́лку"], ["genitivo plurale", "буты́лок"]] }), "бутылку"),
      gloss(vocab("syr", "сыр", "noun", "formaggio", { reading: "сыр", gender: "m" })),
      gloss(vocab("skolko-stoit", "сколько стоит", "phrase", "quanto costa", { reading: "ско́лько сто́ит", notes: "Al plurale: «Ско́лько сто́ят помидо́ры?»" }), "Сколько стоит"),
      gloss(vocab("skolko-s-menya", "сколько с меня", "phrase", "quanto le devo", { reading: "ско́лько с меня́", register: "colloquial" }), "Сколько с меня"),
      gloss(vocab("paket", "пакет", "noun", "sacchetto (di plastica)", { reading: "паке́т", gender: "m" }), "Пакет"),
      gloss(vocab("nuzhen", "нужен", "adjective", "necessario (serve)", { reading: "ну́жен", forms: [["femminile", "нужна́"], ["neutro", "нужно́"], ["plurale", "нужны́"]], notes: "Concorda con la cosa che serve: «Паке́т ну́жен?», «Буты́лка нужна́?»" })),
      gloss(vocab("kartoy", "картой", "phrase", "con la carta (strumentale di «ка́рта»)", { reading: "ка́ртой", notes: "Lo strumentale senza preposizione indica il mezzo: «плати́ть ка́ртой», «плати́ть нали́чными» (in contanti)." })),
      gloss(vocab("pokupka", "покупка", "noun", "acquisto", { reading: "поку́пка", gender: "f", family: ["покупа́ть", "купи́ть"] }), "покупку"),
    ],
    notes: [
      { anchor: "Дайте, пожалуйста, хлеб и бутылку воды.", kind: "grammar", note: T("Dopo «дайте» l'oggetto va all'accusativo: «хлеб» resta uguale (maschile inanimato), «буты́лка» diventa «буты́лку». «буты́лку воды́» = una bottiglia d'acqua (genitivo).") },
      { anchor: "А молоко у вас есть?", kind: "grammar", note: T("«У вас есть…?» (avete…?) è il modo più comune per chiedere se un prodotto c'è. La risposta breve è «Есть» (sì, c'è) oppure «Нет».") },
      { anchor: "Спасибо за покупку!", kind: "culture", note: T("Frase che si sente spesso alla cassa nei negozi russi. La risposta naturale è un semplice «Спаси́бо» o «До свида́ния».") },
    ],
    questions: [
      rq("q1", [G], { q: "Dove si svolge il dialogo?", native: true, options: ["In un negozio di alimentari", "In un ristorante", "In un mercato all'aperto"], why: "Marco compra pane, acqua, formaggio e latte da una commessa (продавщи́ца)." }),
      rq("q2", [D], { q: "Quanto costa il formaggio?", native: true, options: ["300 rubli", "520 rubli", "200 rubli"], why: "«Сколько стоит этот сыр? — Триста рублей.»" }),
      rq("q3", [D], { q: "Come paga Marco?", native: true, options: ["Con la carta", "In contanti", "Non paga, il negozio è chiuso"], why: "«Можно картой? — Конечно.»" }),
      rq("q4", [L], { q: "«Пакет нужен?» significa…", native: true, options: ["Le serve un sacchetto?", "Ha un sacchetto?", "Quanto costa il sacchetto?"], why: "«ну́жен» = serve, è necessario; concorda con «паке́т» (maschile)." }),
    ],
  },
  {
    id: "pismo-iz-peterburga",
    cefr: "A2",
    title: "Письмо из Петербурга",
    subtitle: T("Una lettera a un'amica durante le notti bianche: il passato e il genere del verbo."),
    genre: "letter",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Passato con accordo di genere: была, провела, гуляла"), T("Verbi «понравиться» e «нравиться» con il dativo"), T("Prepositivo per lo stato in luogo: в Эрмитаже, на берегу")],
      comprehension: [T("Capire una lettera personale"), T("Ricostruire che cosa ha fatto e che cosa ha provato l'autrice")],
    },
    paragraphs: [
      {
        text: "Дорогая Аня!\nПривет из Петербурга! Я здесь уже неделю и очень счастлива. Сейчас июнь, и здесь белые ночи: в полночь на улице светло, как вечером. Люди гуляют по набережным до утра.",
        translation: T("Cara Anja!\nCiao da Pietroburgo! Sono qui già da una settimana e sono molto felice. Adesso è giugno, e qui ci sono le notti bianche: a mezzanotte fuori c'è luce come di sera. La gente passeggia lungo i lungofiume fino al mattino."),
      },
      {
        text: "Вчера я была в Эрмитаже. Музей огромный: я провела там пять часов, но увидела только маленькую часть. Больше всего мне понравились картины Рембрандта. Потом я долго гуляла по Невскому проспекту и пила кофе в маленьком кафе.",
        translation: T("Ieri sono stata all'Ermitage. Il museo è enorme: ci ho passato cinque ore, ma ne ho visto solo una piccola parte. Più di tutto mi sono piaciuti i quadri di Rembrandt. Poi ho passeggiato a lungo per la Prospettiva Nevskij e ho bevuto un caffè in un piccolo bar."),
      },
      {
        text: "Ночью мы с друзьями смотрели, как разводят мосты. Это было очень красиво! Но нужно быть внимательным: если ты на другом берегу, вернуться домой можно только утром.\nСкоро я приеду в Москву и всё тебе расскажу. Пиши!\nОбнимаю,\nКатя",
        translation: T("Di notte io e i miei amici abbiamo guardato aprire i ponti. È stato bellissimo! Ma bisogna fare attenzione: se sei sull'altra riva, puoi tornare a casa solo la mattina.\nPresto tornerò a Mosca e ti racconterò tutto. Scrivimi!\nUn abbraccio,\nKatja"),
      },
    ],
    glossary: [
      gloss(vocab("dorogoy", "дорогой", "adjective", "caro (nelle lettere); costoso", { reading: "дорого́й", forms: [["femminile", "дорога́я"]], notes: "All'inizio di una lettera: «Дорого́й Ива́н!», «Дорога́я А́ня!»." }), "Дорогая"),
      gloss(vocab("schastliv", "счастлив", "adjective", "felice (forma breve)", { reading: "сча́стлив", forms: [["femminile", "сча́стлива"], ["plurale", "сча́стливы"]], notes: "Nella pronuncia il gruppo «сч» si legge come «щ»: [ʃʲːæsʲlʲɪf]." }), "счастлива"),
      gloss(vocab("belye-nochi", "белые ночи", "phrase", "le notti bianche", { reading: "бе́лые но́чи", notes: "Da fine maggio a metà luglio a San Pietroburgo il sole tramonta per poco tempo e il cielo non diventa mai buio." })),
      gloss(vocab("polnoch", "полночь", "noun", "mezzanotte", { reading: "по́лночь", gender: "f", forms: [["accusativo", "в по́лночь"]] })),
      gloss(vocab("svetlo", "светло", "adverb", "c'è luce, è chiaro", { reading: "светло́", ant: ["темно́"] })),
      gloss(vocab("naberezhnaya", "набережная", "noun", "lungofiume, lungomare", { reading: "на́бережная", gender: "f", forms: [["dativo plurale", "по на́бережным"]], notes: "Declinata come un aggettivo femminile." }), "набережным"),
      gloss(vocab("ogromnyy", "огромный", "adjective", "enorme", { reading: "огро́мный", syn: ["большо́й"] })),
      gloss(vocab("ponravitsya", "понравиться", "verb", "piacere (perfettivo)", { reading: "понра́виться", forms: [["passato plurale", "понра́вились"]], notes: "Chi prova il piacere va al dativo («мне»), la cosa che piace è il soggetto: «мне понра́вились карти́ны»." }), "понравились"),
      gloss(vocab("razvodit-mosty", "разводить мосты", "phrase", "aprire i ponti (sollevarli per far passare le navi)", { reading: "разводи́ть мосты́", notes: "«разво́дят мосты́» è una frase impersonale alla 3ª persona plurale: «si aprono i ponti»." }), "разводят мосты"),
      gloss(vocab("bereg", "берег", "noun", "riva, sponda", { reading: "бе́рег", gender: "m", forms: [["prepositivo", "на берегу́"], ["plurale", "берега́"]], notes: "Prepositivo locativo con desinenza accentata -у́: на берегу́." }), "берегу"),
      gloss(vocab("obnimat", "обнимать", "verb", "abbracciare", { reading: "обнима́ть", notes: "«Обнима́ю» (ti abbraccio) è una chiusura affettuosa di lettere e messaggi." }), "Обнимаю"),
    ],
    notes: [
      { anchor: "Я здесь уже неделю", kind: "grammar", note: T("La durata si esprime con l'accusativo senza preposizione: «неде́лю» (da una settimana), «час», «ме́сяц».") },
      { anchor: "Вчера я была в Эрмитаже.", kind: "grammar", note: T("Al passato il verbo concorda con il genere del soggetto: Катя scrive «была́», «провела́», «гуля́ла». Un uomo scriverebbe «был», «провёл», «гуля́л».") },
      { anchor: "Больше всего мне понравились картины Рембрандта.", kind: "grammar", note: T("Come l'italiano «piacere»: la persona va al dativo («мне»), la cosa che piace è il soggetto e il verbo concorda con essa («карти́ны понра́вились»).") },
      { anchor: "смотрели, как разводят мосты", kind: "culture", note: T("D'estate i ponti sulla Neva vengono sollevati di notte per far passare le navi. È uno spettacolo famoso, ma chi resta sulla riva sbagliata deve aspettare che i ponti si richiudano.") },
    ],
    questions: [
      rq("q1", [G], { q: "Qual è lo scopo della lettera?", native: true, options: ["Raccontare a un'amica il viaggio a San Pietroburgo", "Invitare Anja a San Pietroburgo", "Chiedere informazioni sui musei"], why: "Katja racconta che cosa ha visto e fatto e promette di raccontare tutto al suo ritorno." }),
      rq("q2", [D], { q: "Quanto tempo ha passato Katja all'Ermitage?", native: true, options: ["Cinque ore", "Una settimana", "Tutta la notte"], why: "«я провела там пять часов»." }),
      rq("q3", [I], { q: "Perché bisogna «fare attenzione» quando si aprono i ponti?", native: true, options: ["Perché chi è sull'altra riva non può tornare a casa fino al mattino", "Perché i ponti sono pericolosi", "Perché di notte i musei sono chiusi"], why: "«если ты на другом берегу, вернуться домой можно только утром»." }),
      rq("q4", [L], { q: "«в полночь на улице светло» significa che a mezzanotte…", native: true, options: ["fuori c'è luce", "fuori fa caldo", "le strade sono piene"], why: "«светло́» = c'è luce; il contrario è «темно́»." }),
    ],
  },
  {
    id: "gagarin",
    cefr: "B1",
    title: "Юрий Гагарин: «Поехали!»",
    subtitle: T("Biografia del primo uomo nello spazio: aspetto perfettivo e imperfettivo nel racconto."),
    genre: "biography",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Aspetto nel passato: azioni concluse (окончил, полетел) e processi (учился, работал)"), T("Strumentale con «стать» e «работать»: стал лётчиком"), T("Date: двенадцатого апреля тысяча девятьсот шестьдесят первого года")],
      comprehension: [T("Ricostruire la sequenza di una biografia"), T("Capire il significato storico di un evento")],
    },
    paragraphs: [
      {
        text: "Юрий Гагарин родился в 1934 году в маленькой деревне Клушино под Смоленском. Его родители были простыми колхозниками. Во время войны семья жила в очень трудных условиях, но после войны Юрий смог продолжить учёбу.",
        translation: T("Jurij Gagarin nacque nel 1934 nel piccolo villaggio di Klušino, vicino a Smolensk. I suoi genitori erano semplici lavoratori di un kolchoz. Durante la guerra la famiglia visse in condizioni molto difficili, ma dopo la guerra Jurij poté continuare gli studi."),
      },
      {
        text: "Сначала он учился на литейщика и работал на заводе, а потом поступил в индустриальный техникум в Саратове. Там он начал заниматься в аэроклубе и впервые поднялся в небо. Это решило его судьбу: он окончил военное лётное училище и стал лётчиком.",
        translation: T("Prima studiò per diventare fonditore e lavorò in fabbrica, poi entrò in un istituto tecnico industriale a Saratov. Lì cominciò a frequentare un aeroclub e per la prima volta si alzò in volo. Questo decise il suo destino: si diplomò alla scuola militare di volo e diventò pilota."),
      },
      {
        text: "Двенадцатого апреля 1961 года корабль «Восток» с Гагариным на борту стартовал с космодрома Байконур. В момент старта космонавт сказал знаменитое слово: «Поехали!» Полёт продолжался сто восемь минут: за это время корабль облетел Землю один раз. Гагарин приземлился на парашюте недалеко от Саратова, и первыми его встретили удивлённые местные жители.",
        translation: T("Il 12 aprile 1961 la navicella «Vostok» con Gagarin a bordo decollò dal cosmodromo di Bajkonur. Al momento del decollo il cosmonauta disse la famosa parola: «Poechali!» («Andiamo!»). Il volo durò centootto minuti: in questo tempo la navicella fece un giro completo intorno alla Terra. Gagarin atterrò con il paracadute non lontano da Saratov, e i primi a incontrarlo furono degli abitanti del posto, sbalorditi."),
      },
      {
        text: "После полёта Гагарин стал самым известным человеком на планете. Он побывал во многих странах, но мечтал снова полететь в космос. Этой мечте не суждено было сбыться: в 1968 году он погиб во время тренировочного полёта. С тех пор двенадцатое апреля в России — День космонавтики.",
        translation: T("Dopo il volo Gagarin diventò l'uomo più famoso del pianeta. Visitò molti paesi, ma sognava di tornare nello spazio. Questo sogno non era destinato ad avverarsi: nel 1968 morì durante un volo di addestramento. Da allora in Russia il 12 aprile è la Giornata della cosmonautica."),
      },
    ],
    glossary: [
      gloss(vocab("rodilsya", "родиться", "verb", "nascere", { reading: "роди́ться", forms: [["passato maschile", "роди́лся"], ["passato femminile", "родила́сь"]] }), "родился"),
      gloss(vocab("kolkhoznik", "колхозник", "noun", "lavoratore di un kolchoz (fattoria collettiva)", { reading: "колхо́зник", gender: "m", forms: [["strumentale plurale", "колхо́зниками"]] }), "колхозниками"),
      gloss(vocab("postupit", "поступить", "verb", "entrare, iscriversi (a una scuola, un'università)", { reading: "поступи́ть", forms: [["passato", "поступи́л"]], coll: ["поступи́ть в университе́т"] }), "поступил"),
      gloss(vocab("zanimatsya", "заниматься", "verb", "occuparsi di, praticare (+ strumentale); frequentare", { reading: "занима́ться", coll: ["занима́ться спо́ртом"] })),
      gloss(vocab("okonchit", "окончить", "verb", "terminare, diplomarsi in", { reading: "око́нчить", forms: [["passato", "око́нчил"]], notes: "Perfettivo; si usa con scuole e università: «око́нчить шко́лу»." }), "окончил"),
      gloss(vocab("lyotchik", "лётчик", "noun", "pilota (di aereo)", { reading: "лётчик", gender: "m", forms: [["strumentale", "лётчиком"]] }), "лётчиком"),
      gloss(vocab("korabl", "корабль", "noun", "nave; navicella (spaziale)", { reading: "кора́бль", gender: "m" })),
      gloss(vocab("poekhali", "поехали", "interjection", "andiamo!, partiamo!", { reading: "пое́хали", notes: "Formalmente è il passato plurale di «пое́хать», ma si usa come invito a partire." }), "Поехали"),
      gloss(vocab("prizemlitsya", "приземлиться", "verb", "atterrare", { reading: "приземли́ться", forms: [["passato", "приземли́лся"]], family: ["земля́"] }), "приземлился"),
      gloss(vocab("pogibnut", "погибнуть", "verb", "morire (in modo violento: incidente, guerra)", { reading: "поги́бнуть", forms: [["passato", "поги́б"]], notes: "Si distingue da «умере́ть» (morire in generale)." }), "погиб"),
      gloss(vocab("ne-suzhdeno", "не суждено", "phrase", "non è destinato", { reading: "не суждено́", register: "literary", notes: "Costruzione impersonale con il dativo: «Э́той мечте́ не суждено́ бы́ло сбы́ться» = questo sogno non era destinato ad avverarsi." }), "не суждено"),
    ],
    notes: [
      { anchor: "Сначала он учился на литейщика и работал на заводе", kind: "grammar", note: T("Imperfettivo («учи́лся», «рабо́тал»): attività che duravano nel tempo, senza un risultato puntuale. «учи́ться на + accusativo» = studiare per diventare.") },
      { anchor: "он окончил военное лётное училище и стал лётчиком", kind: "grammar", note: T("Perfettivo («око́нчил», «стал»): risultati raggiunti. «стать» regge lo strumentale: стал лётчиком (diventò pilota).") },
      { anchor: "Двенадцатого апреля 1961 года", kind: "grammar", note: T("Nelle date il giorno e l'anno vanno al genitivo: «двена́дцатого апре́ля ты́сяча девятьсо́т шестьдеся́т пе́рвого го́да».") },
      { anchor: "«Поехали!»", kind: "culture", note: T("La parola pronunciata da Gagarin al decollo è diventata un simbolo; oggi si usa scherzosamente per dire «diamoci da fare» o «partiamo».") },
    ],
    questions: [
      rq("q1", [G], { q: "О чём этот текст?", options: ["О жизни первого человека, который полетел в космос", "Об истории космодрома Байконур", "О жизни в деревне во время войны"], why: "Il testo racconta la vita di Gagarin dalla nascita al volo e alla morte." }),
      rq("q2", [D], { q: "Где Гагарин впервые поднялся в небо?", options: ["В аэроклубе в Саратове", "На космодроме Байконур", "В военном училище"], why: "«Там он начал заниматься в аэроклубе и впервые поднялся в небо» (там = a Saratov)." }),
      rq("q3", [D], { q: "Сколько продолжался полёт «Востока»?", options: ["Сто восемь минут", "Один день", "Двенадцать часов"], why: "«Полёт продолжался сто восемь минут»." }),
      rq("q4", [I], { q: "Почему местные жители были удивлены?", options: ["Они неожиданно увидели космонавта, который спустился с неба на парашюте.", "Они не знали, кто такой Гагарин.", "Гагарин приземлился в их деревне Клушино."], why: "Gagarin atterrò con il paracadute vicino a Saratov e incontrò per primi degli abitanti del posto." }),
    ],
  },
  {
    id: "baykal",
    cefr: "B2",
    title: "Байкал — озеро-рекордсмен",
    subtitle: T("Testo scientifico-divulgativo sul lago Bajkal: numeri, superlativi, participi."),
    genre: "science",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Superlativo con «самый» e forme in -ейший"), T("Participi attivi e passivi: впадающих, называемая"), T("Numerali e casi: более трёхсот рек, около двадцати процентов")],
      comprehension: [T("Estrarre dati da un testo divulgativo"), T("Capire i rischi ambientali descritti")],
    },
    paragraphs: [
      {
        text: "Байкал, расположенный на юге Восточной Сибири, — самое глубокое озеро на Земле: его глубина достигает 1642 метров. Это также одно из древнейших озёр планеты: учёные считают, что ему около двадцати пяти миллионов лет. Большинство озёр живёт всего несколько десятков тысяч лет, а затем постепенно заполняется осадками и исчезает.",
        translation: T("Il Bajkal, situato nel sud della Siberia orientale, è il lago più profondo della Terra: la sua profondità raggiunge i 1642 metri. È anche uno dei laghi più antichi del pianeta: gli scienziati ritengono che abbia circa venticinque milioni di anni. La maggior parte dei laghi vive appena qualche decina di migliaia di anni, poi si riempie gradualmente di sedimenti e scompare."),
      },
      {
        text: "В Байкале находится около двадцати процентов всей пресной воды, хранящейся в озёрах и реках мира. В него впадает более трёхсот рек, а вытекает только одна — Ангара. Вода в озере удивительно прозрачна: в некоторых местах дно видно на глубине сорока метров.",
        translation: T("Nel Bajkal si trova circa il venti per cento di tutta l'acqua dolce contenuta nei laghi e nei fiumi del mondo. Vi sfociano più di trecento fiumi, mentre ne esce uno solo: l'Angara. L'acqua del lago è sorprendentemente trasparente: in alcuni punti il fondo è visibile a quaranta metri di profondità."),
      },
      {
        text: "Изоляция и возраст озера объясняют его уникальную природу. Большая часть видов, живущих в Байкале, больше нигде не встречается. Самый известный из них — байкальская нерпа, единственный тюлень, обитающий только в пресной воде. Как она попала в озеро, расположенное в тысячах километров от океана, до сих пор точно не известно.",
        translation: T("L'isolamento e l'età del lago spiegano la sua natura unica. La maggior parte delle specie che vivono nel Bajkal non si trova in nessun altro luogo. La più famosa è la nerpa del Bajkal, l'unica foca che vive esclusivamente in acqua dolce. Come sia arrivata in un lago situato a migliaia di chilometri dall'oceano non è ancora noto con certezza."),
      },
      {
        text: "С 1996 года Байкал входит в список Всемирного наследия ЮНЕСКО. Однако экосистема озера уязвима: загрязнение, неконтролируемый туризм и изменение климата уже приводят к заметным изменениям. Сохранить Байкал — задача не только для России, но и для всего человечества.",
        translation: T("Dal 1996 il Bajkal fa parte della lista del Patrimonio mondiale dell'UNESCO. Tuttavia l'ecosistema del lago è vulnerabile: l'inquinamento, il turismo incontrollato e il cambiamento climatico stanno già provocando mutamenti evidenti. Salvare il Bajkal è un compito non solo per la Russia, ma per l'intera umanità."),
      },
    ],
    glossary: [
      gloss(vocab("raspolozhennyy", "расположенный", "adjective", "situato (participio passato passivo)", { reading: "располо́женный", forms: [["accusativo neutro", "располо́женное"]], family: ["расположи́ть"] }), "расположенный", "расположенное"),
      gloss(vocab("glubina", "глубина", "noun", "profondità", { reading: "глубина́", gender: "f", family: ["глубо́кий"], coll: ["на глубине́"] }), "глубина", "глубине"),
      gloss(vocab("dostigat", "достигать", "verb", "raggiungere (+ genitivo)", { reading: "достига́ть", forms: [["он", "достига́ет"]], notes: "Regge il genitivo: «достига́ет 1642 ме́тров»." }), "достигает"),
      gloss(vocab("drevneyshiy", "древнейший", "adjective", "antichissimo, il più antico", { reading: "древне́йший", notes: "Superlativo sintetico in -ейший, tipico dello stile scritto: древне́йший = са́мый дре́вний." }), "древнейших"),
      gloss(vocab("osadki", "осадки", "noun", "sedimenti; precipitazioni", { reading: "оса́дки", forms: [["strumentale", "оса́дками"]], notes: "Plurale; in meteorologia significa «precipitazioni»." }), "осадками"),
      gloss(vocab("presnyy", "пресный", "adjective", "dolce (di acqua), non salato", { reading: "пре́сный", ant: ["солёный"] }), "пресной"),
      gloss(vocab("vpadat", "впадать", "verb", "sfociare, affluire (di un fiume)", { reading: "впада́ть", ant: ["вытека́ть"] }), "впадает"),
      gloss(vocab("vytekat", "вытекать", "verb", "uscire, defluire", { reading: "вытека́ть" }), "вытекает"),
      gloss(vocab("prozrachnyy", "прозрачный", "adjective", "trasparente", { reading: "прозра́чный", forms: [["forma breve femminile", "прозра́чна"]] }), "прозрачна"),
      gloss(vocab("nerpa", "нерпа", "noun", "nerpa (foca del Bajkal)", { reading: "не́рпа", gender: "f" }), "нерпа"),
      gloss(vocab("obitat", "обитать", "verb", "abitare, vivere (di animali)", { reading: "обита́ть", register: "technical", syn: ["жить"] }), "обитающий"),
      gloss(vocab("uyazvimyy", "уязвимый", "adjective", "vulnerabile", { reading: "уязви́мый", forms: [["forma breve femminile", "уязви́ма"]] }), "уязвима"),
      gloss(vocab("zagryaznenie", "загрязнение", "noun", "inquinamento", { reading: "загрязне́ние", gender: "n", family: ["гря́зный", "загрязня́ть"] }), "загрязнение"),
    ],
    notes: [
      { anchor: "Байкал, расположенный на юге Восточной Сибири, — самое глубокое озеро на Земле", kind: "grammar", note: T("Il participio passato passivo «располо́женный» con i suoi complementi forma un inciso tra virgole: è l'equivalente di una relativa («che è situato»), tipico dello stile scritto.") },
      { anchor: "В него впадает более трёхсот рек", kind: "grammar", note: T("Dopo «бо́лее» (più di) il numerale va al genitivo («трёхсо́т») e il soggetto quantificato prende spesso il verbo al singolare («впада́ет»).") },
      { anchor: "единственный тюлень, обитающий только в пресной воде", kind: "grammar", note: T("Participio presente attivo «обита́ющий» (che abita): si forma dalla 3ª persona plurale «обита́ют» → обита́ющий.") },
      { anchor: "до сих пор точно не известно", kind: "style", note: T("Tipica cautela del testo divulgativo: il testo distingue i fatti accertati dalle questioni ancora aperte.") },
    ],
    questions: [
      rq("q1", [G], { q: "Какова основная тема текста?", options: ["Уникальные особенности Байкала и угрозы для него", "История туризма в Сибири", "Жизнь байкальской нерпы"], why: "Il testo presenta i «record» del lago, la sua natura unica e, alla fine, i rischi ambientali." }),
      rq("q2", [D], { q: "Сколько рек вытекает из Байкала?", options: ["Только одна — Ангара", "Более трёхсот", "Ни одной"], why: "«В него впадает более трёхсот рек, а вытекает только одна — Ангара.»" }),
      rq("q3", [I], { q: "Почему в Байкале так много видов, которых нет в других местах?", options: ["Потому что озеро очень старое и изолированное", "Потому что вода в нём очень холодная", "Потому что учёные завезли туда новых животных"], why: "«Изоляция и возраст озера объясняют его уникальную природу.»" }),
      rq("q4", [L], { q: "«Экосистема озера уязвима» означает, что она…", options: ["легко может пострадать", "очень богата", "хорошо защищена законом"], why: "«уязви́мый» = vulnerabile, facilmente danneggiabile." }),
    ],
  },
  {
    id: "kirillitsa",
    cefr: "C1",
    title: "Откуда взялась кириллица",
    subtitle: T("Testo storico sulla nascita dell'alfabeto cirillico e sulle sue riforme."),
    genre: "history",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Costruzioni passive: был создан, принято считать"), T("Participi e gerundi nello stile storico-scientifico"), T("Sintassi complessa con «хотя», «поскольку», «тем не менее»")],
      comprehension: [T("Distinguere le fonti certe dalle ipotesi storiografiche"), T("Seguire l'evoluzione di un sistema di scrittura")],
    },
    paragraphs: [
      {
        text: "Принято считать, что русский алфавит создали святые Кирилл и Мефодий. Это верно лишь отчасти. В 863 году братья из Солуни отправились в Великую Моравию, чтобы проповедовать на понятном местным жителям языке, и для перевода богослужебных книг Константин, получивший позднее монашеское имя Кирилл, создал особое письмо. Однако это была не кириллица, а глаголица — азбука со сложными, ни на что не похожими буквами.",
        translation: T("Si ritiene comunemente che l'alfabeto russo sia stato creato dai santi Cirillo e Metodio. Questo è vero solo in parte. Nell'863 i due fratelli di Tessalonica partirono per la Grande Moravia per predicare in una lingua comprensibile agli abitanti del luogo, e per tradurre i libri liturgici Costantino, che più tardi prese il nome monastico di Cirillo, creò una scrittura apposita. Non si trattava però del cirillico, ma del glagolitico: un alfabeto dalle lettere complesse, che non somigliavano a nessun'altra."),
      },
      {
        text: "Кириллица появилась несколько десятилетий спустя, по всей видимости, в Первом Болгарском царстве, где работали ученики братьев. В её основу легло греческое уставное письмо, хорошо знакомое книжникам того времени; к нему добавили буквы для звуков, которых в греческом языке не было, — например, «ж», «ш» и «ц». Новую азбуку назвали в честь учителя, хотя сам Кирилл, скорее всего, её не видел.",
        translation: T("Il cirillico comparve alcuni decenni più tardi, con ogni probabilità nel Primo Impero bulgaro, dove lavoravano i discepoli dei fratelli. Alla sua base fu posta la scrittura onciale greca, ben nota ai letterati dell'epoca; vi furono aggiunte lettere per i suoni che il greco non aveva, come «ж», «ш» e «ц». Il nuovo alfabeto fu chiamato in onore del maestro, sebbene Cirillo stesso, molto probabilmente, non l'abbia mai visto."),
      },
      {
        text: "С тех пор кириллица не раз менялась. Пётр I в начале XVIII века ввёл так называемый гражданский шрифт, приблизив начертание букв к латинскому, а реформа 1918 года упразднила несколько букв, давно утративших самостоятельное значение, в том числе «ять» и «фиту». Тем не менее устройство алфавита, сложившееся более тысячи лет назад, сохранилось практически без изменений, и сегодня кириллицей пользуются сотни миллионов людей — от Болгарии до Монголии.",
        translation: T("Da allora il cirillico è cambiato più volte. All'inizio del XVIII secolo Pietro I introdusse il cosiddetto carattere civile, avvicinando la forma delle lettere a quella latina, e la riforma del 1918 abolì alcune lettere che da tempo avevano perso un valore autonomo, tra cui «jat'» e «fita». Ciononostante la struttura dell'alfabeto, formatasi più di mille anni fa, si è conservata praticamente immutata, e oggi il cirillico è usato da centinaia di milioni di persone, dalla Bulgaria alla Mongolia."),
      },
    ],
    glossary: [
      gloss(vocab("prinyato-schitat", "принято считать", "phrase", "si ritiene comunemente", { reading: "при́нято счита́ть", register: "formal", notes: "Formula impersonale per presentare un'opinione diffusa, spesso da correggere subito dopo." }), "Принято считать"),
      gloss(vocab("otchasti", "отчасти", "adverb", "in parte", { reading: "отча́сти", register: "formal" })),
      gloss(vocab("propovedovat", "проповедовать", "verb", "predicare", { reading: "пропове́довать", family: ["про́поведь"] })),
      gloss(vocab("bogosluzhebnyy", "богослужебный", "adjective", "liturgico", { reading: "богослуже́бный", family: ["богослуже́ние"] }), "богослужебных"),
      gloss(vocab("glagolitsa", "глаголица", "noun", "l'alfabeto glagolitico", { reading: "глаго́лица", gender: "f", family: ["глаго́л (parola, in slavo antico)"] }), "глаголица"),
      gloss(vocab("po-vsey-vidimosti", "по всей видимости", "phrase", "con ogni probabilità", { reading: "по всей ви́димости", syn: ["вероя́тно", "скоре́е всего́"] })),
      gloss(vocab("lech-v-osnovu", "лечь в основу", "phrase", "costituire la base di", { reading: "лечь в осно́ву", forms: [["passato femminile", "легла́ в осно́ву"]], notes: "«В осно́ву X легло́ Y» = Y è alla base di X." }), "легло"),
      gloss(vocab("knizhnik", "книжник", "noun", "letterato, uomo di libri (nel Medioevo)", { reading: "кни́жник", gender: "m" }), "книжникам"),
      gloss(vocab("nachertanie", "начертание", "noun", "forma grafica, tracciato (delle lettere)", { reading: "начерта́ние", gender: "n", register: "technical" }), "начертание"),
      gloss(vocab("uprazdnit", "упразднить", "verb", "abolire, sopprimere", { reading: "упраздни́ть", register: "formal", forms: [["passato", "упраздни́ла"]] }), "упразднила"),
      gloss(vocab("utratit", "утратить", "verb", "perdere", { reading: "утра́тить", register: "formal", syn: ["потеря́ть"] }), "утративших"),
      gloss(vocab("slozhitsya", "сложиться", "verb", "formarsi, costituirsi", { reading: "сложи́ться" }), "сложившееся"),
    ],
    notes: [
      { anchor: "Принято считать, что русский алфавит создали святые Кирилл и Мефодий. Это верно лишь отчасти.", kind: "style", note: T("Apertura tipica di un testo storico divulgativo: si enuncia un'idea diffusa per poi correggerla. Il lettore è invitato a distinguere la tradizione dai dati storici.") },
      { anchor: "Константин, получивший позднее монашеское имя Кирилл", kind: "grammar", note: T("Participio attivo passato «получи́вший» (che ricevette): sostituisce una relativa ed è tipico dello stile scritto.") },
      { anchor: "по всей видимости, в Первом Болгарском царстве", kind: "style", note: T("«по всей ви́димости» e «скоре́е всего́» segnalano un'ipotesi accettata dagli studiosi, non un fatto documentato con certezza.") },
      { anchor: "реформа 1918 года упразднила несколько букв", kind: "culture", note: T("La riforma ortografica, preparata già prima della rivoluzione e introdotta dai bolscevichi, eliminò «ѣ» (jat'), «і», «ѳ» (fita) e il segno duro a fine parola. Ancora oggi le lettere antiche si vedono nelle insegne in stile retrò.") },
    ],
    questions: [
      rq("q1", [G], { q: "Какую распространённую идею уточняет текст?", options: ["Что кириллицу создал сам Кирилл", "Что русский алфавит пришёл из Греции без изменений", "Что глаголица появилась после кириллицы"], why: "«Принято считать, что русский алфавит создали святые Кирилл и Мефодий. Это верно лишь отчасти»: Кирилл создал глаголицу." }),
      rq("q2", [D], { q: "Что легло в основу кириллицы?", options: ["Греческое уставное письмо с добавлением новых букв", "Глаголица без изменений", "Латинский алфавит"], why: "«В её основу легло греческое уставное письмо… к нему добавили буквы для звуков, которых в греческом языке не было»." }),
      rq("q3", [I], { q: "Почему автор пишет «по всей видимости» и «скорее всего»?", options: ["Потому что эти факты не подтверждены документами полностью", "Потому что он не согласен с учёными", "Потому что эти события произошли недавно"], why: "Sono formule di cautela: indicano ipotesi probabili, non certezze." }),
      rq("q4", [L], { q: "«Реформа упразднила несколько букв» означает, что эти буквы…", options: ["перестали использоваться официально", "получили новое значение", "стали писаться по-другому"], why: "«упраздни́ть» = abolire." }),
    ],
  },
  {
    id: "zapiski-iz-podpolya",
    cefr: "C2",
    title: "Записки из подполья",
    subtitle: T("L'inizio del monologo dell'«uomo del sottosuolo» di Dostoevskij: ironia, contraddizione, registro parlato."),
    genre: "literary",
    source: { kind: "public_domain", author: "Фёдор Достоевский", work: "Записки из подполья", year: 1864 },
    objectives: {
      grammar: [T("Ordine delle parole marcato e inversione espressiva: «Непривлекательный я человек»"), T("Particella di cortesia ironica «-с» (нет-с, ну-с)"), T("Costruzioni concessive e causali del parlato: хоть, со злости, так это")],
      comprehension: [T("Cogliere la contraddizione come tratto del personaggio"), T("Riconoscere il dialogo implicito con il lettore")],
    },
    paragraphs: [
      {
        text: "Я человек больной... Я злой человек. Непривлекательный я человек. Я думаю, что у меня болит печень. Впрочем, я ни шиша не смыслю в моей болезни и не знаю наверно, что у меня болит. Я не лечусь и никогда не лечился, хоть медицину и докторов уважаю. К тому же я ещё и суеверен до крайности; ну, хоть настолько, чтоб уважать медицину. (Я достаточно образован, чтоб не быть суеверным, но я суеверен.) Нет-с, я не хочу лечиться со злости. Вот этого вы, наверно, не изволите понимать. Ну-с, а я понимаю.",
        translation: T("Sono un uomo malato… Sono un uomo cattivo. Un uomo sgradevole, ecco cosa sono. Credo di avere il fegato malato. Del resto non capisco un accidente della mia malattia e non so con certezza che cosa mi faccia male. Non mi curo e non mi sono mai curato, sebbene rispetti la medicina e i dottori. Per giunta sono anche superstizioso all'estremo; be', almeno abbastanza da rispettare la medicina. (Sono abbastanza istruito da non essere superstizioso, ma lo sono.) Nossignori, non voglio curarmi per cattiveria. Ecco, questo voi probabilmente non vi degnate di capirlo. Ebbene, io invece lo capisco."),
      },
      {
        text: "Я, конечно, не сумею вам объяснить, кому именно я насолю в этом случае моей злостью; я отлично хорошо знаю, что и докторам я никак не могу «нагадить» тем, что у них не лечусь; я лучше всех знаю, что всем этим я единственно только себе поврежу и никому больше. Но всё-таки, если я не лечусь, так это со злости. Печёнка болит, так вот пускай же её ещё крепче болит!",
        translation: T("Naturalmente non saprò spiegarvi a chi esattamente farò dispetto in questo caso con la mia cattiveria; so benissimo che neppure ai dottori posso in alcun modo «fare un torto» non facendomi curare da loro; so meglio di chiunque che con tutto ciò danneggerò unicamente me stesso e nessun altro. Eppure, se non mi curo, è per cattiveria. Il fegato fa male? E allora che faccia ancora più male!"),
      },
    ],
    glossary: [
      gloss(vocab("neprivlekatelnyy", "непривлекательный", "adjective", "sgradevole, poco attraente", { reading: "непривлека́тельный", ant: ["привлека́тельный"] }), "Непривлекательный"),
      gloss(vocab("pechen", "печень", "noun", "fegato", { reading: "пе́чень", gender: "f", notes: "Nel secondo paragrafo compare la forma colloquiale «печёнка»." }), "печень", "Печёнка"),
      gloss(vocab("ni-shisha", "ни шиша", "phrase", "un accidente, niente di niente", { reading: "ни шиша́", register: "colloquial", notes: "«ни шиша́ не смы́слить в…» = non capirci un'acca. Contrasta con il tono colto del resto della frase." }), "ни шиша"),
      gloss(vocab("smyslit", "смыслить", "verb", "capire, intendersene (+ в + prepositivo)", { reading: "смы́слить", register: "colloquial" }), "смыслю"),
      gloss(vocab("naverno", "наверно", "adverb", "con certezza (arcaico); probabilmente (oggi)", { reading: "наве́рно", notes: "Dostoevskij lo usa in entrambi i sensi: «не зна́ю наве́рно» = non so con certezza (oggi: наверняка́); «вы, наве́рно, не изво́лите» = probabilmente." })),
      gloss(vocab("lechitsya", "лечиться", "verb", "curarsi, farsi curare", { reading: "лечи́ться", forms: [["я", "лечу́сь"], ["passato", "лечи́лся"]] }), "лечусь", "лечился", "лечиться"),
      gloss(vocab("sueveren", "суеверен", "adjective", "superstizioso (forma breve)", { reading: "суеве́рен", forms: [["forma lunga", "суеве́рный"]] }), "суеверен", "суеверным"),
      gloss(vocab("so-zlosti", "со злости", "phrase", "per cattiveria, per rabbia", { reading: "со зло́сти", register: "colloquial", family: ["зло́сть"] }), "со злости"),
      gloss(vocab("izvolit", "изволить", "verb", "degnarsi di (ironico)", { reading: "изво́лить", register: "literary", notes: "Verbo di cortesia antiquata; qui l'uomo del sottosuolo lo usa con sarcasmo verso il lettore." }), "изволите"),
      gloss(vocab("nasolit", "насолить", "verb", "fare un dispetto a (+ dativo)", { reading: "насоли́ть", register: "colloquial" }), "насолю"),
      gloss(vocab("povredit", "повредить", "verb", "nuocere, danneggiare (+ dativo)", { reading: "повреди́ть", forms: [["я", "поврежу́"]] }), "поврежу"),
    ],
    notes: [
      { anchor: "Я человек больной... Я злой человек. Непривлекательный я человек.", kind: "style", note: T("Tre frasi brevi che si correggono a vicenda. L'inversione «Непривлека́тельный я челове́к» mette in rilievo l'aggettivo: il narratore si definisce provocatoriamente prima ancora di presentarsi.") },
      { anchor: "(Я достаточно образован, чтоб не быть суеверным, но я суеверен.)", kind: "style", note: T("La contraddizione aperta è il tratto distintivo del personaggio: sa ciò che sarebbe ragionevole e fa il contrario, quasi per dimostrare la propria libertà.") },
      { anchor: "Нет-с, я не хочу лечиться со злости.", kind: "grammar", note: T("La particella «-с» (abbreviazione di «су́дарь», signore) era una forma di cortesia ottocentesca. Qui, ripetuta («ну-с»), suona ironica e sprezzante.") },
      { anchor: "Вот этого вы, наверно, не изволите понимать.", kind: "style", note: T("Il narratore si rivolge a un «voi» immaginario, anticipandone le obiezioni: tutto il monologo è una polemica con un interlocutore invisibile, il lettore ragionevole.") },
      { anchor: "так вот пускай же её ещё крепче болит!", kind: "grammar", note: T("Costruzione colloquiale e irregolare: nella lingua standard si direbbe «пуска́й она́ боли́т ещё сильне́е». La sintassi «storta», insieme a «пуска́й же», trasmette l'irritazione del personaggio.") },
    ],
    questions: [
      rq("q1", [G], { q: "Как герой представляет себя в начале текста?", options: ["Как больного, злого и непривлекательного человека", "Как образованного и успешного человека", "Как врача, который не верит в медицину"], why: "«Я человек больной... Я злой человек. Непривлекательный я человек.»" }),
      rq("q2", [D], { q: "Почему герой не лечится?", options: ["Со злости, хотя понимает, что вредит только себе", "Потому что не уважает докторов", "Потому что у него нет денег"], why: "«если я не лечусь, так это со злости»; «я единственно только себе поврежу»." }),
      rq("q3", [I], { q: "Что показывает фраза «Я достаточно образован, чтоб не быть суеверным, но я суеверен»?", options: ["Противоречивость героя: он знает, как было бы разумно, но поступает иначе", "Что герой плохо образован", "Что суеверие помогает ему лечиться"], why: "È la contraddizione dichiarata, tratto centrale dell'«uomo del sottosuolo»." }),
      rq("q4", [I], { q: "К кому обращается герой, говоря «вы»?", options: ["К воображаемому читателю, с которым он спорит", "К своим докторам", "К своему другу, который сидит рядом"], why: "Il «voi» («вы… не изволите понимать») è un interlocutore immaginario a cui il narratore risponde in anticipo." }),
    ],
  },
];
