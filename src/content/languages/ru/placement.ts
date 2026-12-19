/** Russian placement item bank (A1–C2). */
import type { PlacementItemDef } from "../../types";
import { choice, p } from "../../dsl";

const L = "Ascolta e rispondi.";
const R = "Leggi e rispondi.";

export const ruPlacement: PlacementItemDef[] = [
  /* A1 */
  p("A1", choice("a1-zovut", "grammar", ["ru.znakomstvo.menya-zovut"], { q: "Меня ___ Анна.", options: ["зовут", "зову", "звать"], why: "Espressione fissa: «Меня́ зову́т…»." })),
  p("A1", choice("a1-spasibo", "vocabulary", ["ru.privetstviya.vezhlivost"], { q: "«Спасибо» significa:", native: true, options: ["grazie", "prego", "scusa"], why: "спаси́бо = grazie." })),
  p("A1", choice("a1-ivan", "reading", ["ru.znakomstvo"], { q: "Che cosa fa Ivan?", native: true, instr: R, passage: "Привет! Меня зовут Иван. Я студент. Я живу в Новосибирске.", options: ["È studente", "È medico", "È insegnante"], why: "«Я студе́нт»." })),
  p("A1", choice("a1-listen-vas", "listening", ["ru.znakomstvo.ty-vy"], { q: "🔊 Che cosa chiede la persona?", native: true, instr: L, audio: "Как вас зовут?", options: ["Come si chiama (Lei)?", "Di dov'è?", "Quanti anni ha?"], why: "«Как вас зову́т?» = Come si chiama?" })),
  p("A1", choice("a1-moya", "grammar", ["ru.rod.soglasovanie"], { q: "Это моя ___.", options: ["книга", "дом", "окно"], why: "«моя́» è femminile: concorda con «кни́га» (-а)." })),
  /* A2 */
  p("A2", choice("a2-past", "grammar", ["ru.glagol.proshedshee"], { q: "Вчера Анна ___ в кино.", options: ["ходила", "ходил", "ходит"], why: "Passato, soggetto femminile: «ходи́ла» (-ла)." })),
  p("A2", choice("a2-predlozhnyy", "grammar", ["ru.padezhi.predlozhnyy"], { q: "Я живу в ___.", options: ["Москве", "Москва", "Москву"], why: "Stato in luogo (в + prepositivo): «в Москве́»." })),
  p("A2", choice("a2-golod", "vocabulary", ["ru.vyrazheniya"], { q: "«Я хочу есть» significa:", native: true, options: ["Ho fame (voglio mangiare)", "Ho sete", "Voglio dormire"], why: "есть = mangiare (qui non «essere»)." })),
  p("A2", choice("a2-pismo", "reading", ["ru.glagol.proshedshee"], { q: "Dove sono stati ieri?", native: true, instr: R, passage: "Дорогая мама! Мы уже три дня в Петербурге. Погода плохая, но город очень красивый. Вчера мы были в Эрмитаже. Завтра едем в Москву. Целую, Маша.", options: ["All'Ermitage", "A Mosca", "A casa"], why: "«Вчера́ мы бы́ли в Эрмита́же»." })),
  p("A2", choice("a2-poezd", "listening", ["ru.vremya"], { q: "🔊 A che ora parte il treno?", native: true, instr: L, audio: "Поезд в Казань отправляется в девять пятнадцать с третьего пути.", options: ["Alle 9:15", "Alle 3:15", "Alle 9:50"], why: "«в де́вять пятна́дцать» = alle 9:15." })),
  /* B1 */
  p("B1", choice("b1-vid", "grammar", ["ru.glagol.vid"], { q: "Каждое утро я ___ кофе.", options: ["пью", "выпью", "выпил"], why: "Azione abituale → aspetto imperfettivo: «пью»." })),
  p("B1", choice("b1-dvizhenie", "grammar", ["ru.glagol.dvizhenie"], { q: "Завтра мы ___ в Москву на поезде.", options: ["поедем", "пойдём", "ездили"], why: "Con un mezzo di trasporto: «е́хать / пое́хать». «пойти́» indica andare a piedi." })),
  p("B1", choice("b1-skuchat", "vocabulary", ["ru.glagol.upravlenie"], { q: "«Я скучаю по тебе» significa:", native: true, options: ["Mi manchi", "Mi annoio con te", "Ti aspetto"], why: "скуча́ть по кому́-то = sentire la mancanza di qualcuno." })),
  p("B1", choice("b1-udalenka", "reading", ["ru.mnenie"], { q: "Quale svantaggio viene citato?", native: true, instr: R, passage: "Всё больше людей работает из дома. Одни экономят время, потому что им не нужно ездить в офис. Другим, наоборот, не хватает живого общения с коллегами.", options: ["La mancanza di contatto con i colleghi", "Il tempo perso negli spostamenti", "Lo stipendio più basso"], why: "«не хвата́ет живо́го обще́ния с колле́гами»." })),
  p("B1", choice("b1-okno", "listening", ["ru.prosby"], { q: "🔊 Che cosa chiede la persona?", native: true, instr: L, audio: "Извините, вы не могли бы закрыть окно? Здесь немного холодно.", options: ["Di chiudere la finestra", "Di aprire la finestra", "Di accendere il riscaldamento"], why: "«закры́ть окно́» = chiudere la finestra." })),
  /* B2 */
  p("B2", choice("b2-prichastie", "grammar", ["ru.prichastiya"], { q: "Книга, ___ в прошлом году, стала бестселлером.", options: ["изданная", "издавшая", "издающая"], why: "Il libro «è stato pubblicato»: participio passivo passato «и́зданная»." })),
  p("B2", choice("b2-nesmotrya", "grammar", ["ru.predlogi"], { q: "Несмотря ___ плохую погоду, концерт состоялся.", options: ["на", "в", "о"], why: "«несмотря́ на» + accusativo = nonostante." })),
  p("B2", choice("b2-znachenie", "vocabulary", ["ru.vyrazheniya"], { q: "«Это не имеет значения» significa:", native: true, options: ["Non ha importanza", "Non ha senso", "Non è chiaro"], why: "име́ть значе́ние = avere importanza." })),
  p("B2", choice("b2-doklad", "reading", ["ru.teksty.nauchno-populyarnye"], { q: "Che cosa accadrà, secondo il rapporto?", native: true, instr: R, passage: "В докладе говорится, что если нынешняя тенденция сохранится, то в ближайшие десятилетия спрос на воду в регионе превысит предложение.", options: ["La domanda d'acqua supererà la disponibilità", "L'acqua costerà meno", "Pioverà di più"], why: "«спрос … превы́сит предложе́ние»." })),
  p("B2", choice("b2-soveshchanie", "listening", ["ru.rabota"], { q: "🔊 Perché la riunione è stata spostata?", native: true, instr: L, audio: "Хотела вас предупредить, что совещание перенесли с четверга на понедельник: директор заболела.", options: ["La direttrice si è ammalata", "La sala non è libera", "Lunedì è festivo"], why: "«дире́ктор заболе́ла» = la direttrice si è ammalata." })),
  /* C1 */
  p("C1", choice("c1-deeprichastie", "grammar", ["ru.deeprichastiya"], { q: "___ домой, он встретил старого друга.", options: ["Возвращаясь", "Возвращающийся", "Возвращаться"], why: "Gerundio imperfettivo (деепричастие): azione contemporanea con lo stesso soggetto." })),
  p("C1", choice("c1-chem-tem", "grammar", ["ru.sintaksis.sravnenie"], { q: "Чем больше я читаю, ___ больше понимаю.", options: ["тем", "чем", "как"], why: "Correlazione «чем…, тем…» = quanto più…, tanto più…" })),
  p("C1", choice("c1-lapsha", "vocabulary", ["ru.idiomy"], { q: "«Вешать лапшу на уши» significa:", native: true, options: ["raccontare frottole", "fare complimenti", "parlare troppo in fretta"], why: "Idioma colloquiale: ingannare qualcuno con chiacchiere." })),
  p("C1", choice("c1-diskussiya", "reading", ["ru.teksty.publicistika"], { q: "Che cosa è successo alla discussione?", native: true, instr: R, passage: "Дискуссия не только не утихла, но и разгорелась с новой силой после заявления министра, которое лишь подлило масла в огонь.", options: ["Si è inasprita", "Si è calmata", "È stata chiusa"], why: "«разгоре́лась с но́вой си́лой»; «подли́ть ма́сла в ого́нь» = gettare benzina sul fuoco." })),
  p("C1", choice("c1-nuance", "listening", ["ru.nyuansy"], { q: "🔊 Che giudizio dà chi parla?", native: true, instr: L, audio: "Назвать вечер полным успехом было бы, пожалуй, преувеличением, но и катастрофой, которую кое-кто предсказывал, он точно не стал.", options: ["Né un successo pieno né un disastro", "Un successo totale", "Un disastro"], why: "«бы́ло бы преувеличе́нием» + «катастро́фой … не стал»." })),
  /* C2 */
  p("C2", choice("c2-zhe", "grammar", ["ru.chastitsy"], { q: "Ты ___ сам говорил, что это невозможно!", options: ["же", "ли", "бы"], why: "«же» enfatizza ciò che l'interlocutore dovrebbe sapere: «ma l'hai detto tu stesso!»." })),
  p("C2", choice("c2-ryba", "vocabulary", ["ru.idiomy"], { q: "«Ни рыба ни мясо» significa:", native: true, options: ["né carne né pesce: insignificante, senza carattere", "molto affamato", "vegetariano"], why: "Idioma presente anche in italiano: qualcosa o qualcuno privo di carattere." })),
  p("C2", choice("c2-tolstoy", "reading", ["ru.literatura.klassika"], { q: "Che cosa afferma la frase (Tolstoj, «Anna Karenina», 1877)?", native: true, instr: R, passage: "Все счастливые семьи похожи друг на друга, каждая несчастливая семья несчастлива по-своему.", options: ["Le famiglie felici si somigliano; ciascuna famiglia infelice lo è a modo suo", "Tutte le famiglie sono infelici allo stesso modo", "Le famiglie felici sono rare"], why: "«похо́жи друг на дру́га» = si somigliano; «по-сво́ему» = a modo suo." })),
  p("C2", choice("c2-vid-zapret", "grammar", ["ru.glagol.vid.imperativ"], { q: "Не ___ ему эту книгу — он её уже читал.", options: ["давай", "дай", "дать"], why: "Nel divieto (non fare qualcosa) si usa di norma l'imperativo imperfettivo: «не дава́й»." })),
  p("C2", choice("c2-ironiya", "listening", ["ru.pragmatika.ironiya"], { q: "🔊 Con che tono parla la persona?", native: true, instr: L, audio: "Ну конечно, опоздать на час — это именно то, чего нам сегодня не хватало!", options: ["Ironico: in realtà si lamenta", "Sinceramente contento", "Indifferente"], why: "«ну коне́чно» + «и́менно то, чего́ нам не хвата́ло» = antifrasi ironica." })),
];
