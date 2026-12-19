/**
 * Reading Studio — English graded texts.
 * Originals are written for the course; the C1 text is the opening of a public-domain novel.
 * Italian translations are the course's own.
 */
import type { ReadingDef } from "../../types";
import { T, gloss, rq, vocab } from "../../dsl";

const G = "en.lettura.globale";
const D = "en.lettura.dettagli";
const I = "en.lettura.inferenza";
const L = "en.lettura.lessico";

export const enReadings: ReadingDef[] = [
  {
    id: "anna-email",
    cefr: "A1",
    title: "A message from Anna",
    subtitle: T("Un'email a un'amica: casa nuova, lavoro e un invito."),
    genre: "email",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Presente di «to be» e presente semplice (I work, I start)"), T("«There is» e «can» per proporre qualcosa"), T("Aggettivi possessivi (my)")],
      comprehension: [T("Capire lo scopo di un messaggio informale"), T("Trovare informazioni precise: luoghi, orari, persone")],
    },
    paragraphs: [
      {
        text: "Hi Laura,\nHow are you? I am in my new flat in Manchester now. It is small, but it is very nice. It has a big window and a lot of light. My neighbours are friendly.",
        translation: T("Ciao Laura,\ncome stai? Adesso sono nel mio nuovo appartamento a Manchester. È piccolo, ma è molto carino. Ha una grande finestra e tanta luce. I miei vicini sono simpatici."),
      },
      {
        text: "I work in a bookshop near the station. I start at nine and I finish at five. I walk to work every day. On Saturdays I don't work.",
        translation: T("Lavoro in una libreria vicino alla stazione. Comincio alle nove e finisco alle cinque. Vado al lavoro a piedi ogni giorno. Il sabato non lavoro."),
      },
      {
        text: "Can you visit me in June? There is a small bed for you in the living room. We can go to a concert together.\nWrite soon!\nLove,\nAnna",
        translation: T("Puoi venire a trovarmi a giugno? C'è un lettino per te in soggiorno. Possiamo andare a un concerto insieme.\nScrivimi presto!\nUn abbraccio,\nAnna"),
      },
    ],
    glossary: [
      gloss(vocab("flat", "flat", "noun", "appartamento", { ipa: "/flæt/", notes: "Inglese britannico; negli Stati Uniti si dice «apartment».", syn: ["apartment"] })),
      gloss(vocab("neighbour", "neighbour", "noun", "vicino di casa", { ipa: "/ˈneɪbə/", notes: "Grafia britannica; americano: «neighbor».", forms: [["plurale", "neighbours"]] }), "neighbours"),
      gloss(vocab("friendly", "friendly", "adjective", "cordiale, simpatico", { ipa: "/ˈfrendli/", notes: "Nonostante la desinenza in -ly è un aggettivo, non un avverbio." })),
      gloss(vocab("bookshop", "bookshop", "noun", "libreria (negozio)", { ipa: "/ˈbʊkʃɒp/", notes: "Falso amico: «library» è la biblioteca." })),
      gloss(vocab("walk-to", "walk to work", "phrase", "andare al lavoro a piedi", { notes: "«walk» = camminare, andare a piedi." }), "walk to work"),
      gloss(vocab("living-room", "living room", "noun", "soggiorno", { ipa: "/ˈlɪvɪŋ ruːm/" })),
      gloss(vocab("together", "together", "adverb", "insieme", { ipa: "/təˈɡeðə/" })),
      gloss(vocab("soon", "soon", "adverb", "presto (tra poco)", { ipa: "/suːn/", notes: "«Presto» nel senso di «di buon'ora» si dice «early»." })),
    ],
    notes: [
      { anchor: "It has a big window", kind: "grammar", note: T("«have» alla terza persona singolare diventa «has»: I have, she has, it has.") },
      { anchor: "On Saturdays I don't work.", kind: "grammar", note: T("Negazione al presente semplice: «don't» (do not) + verbo base. I giorni della settimana vogliono la maiuscola e la preposizione «on».") },
      { anchor: "Love,", kind: "culture", note: T("Formula di chiusura affettuosa tra amici e familiari, come il nostro «un abbraccio».") },
    ],
    questions: [
      rq("q1", [G], { q: "Perché Anna scrive a Laura?", native: true, options: ["Per raccontarle la sua nuova vita e invitarla", "Per chiederle un lavoro in libreria", "Per dirle che torna a casa a giugno"], why: "Descrive casa e lavoro, poi chiede «Can you visit me in June?»: l'invito è lo scopo principale." }),
      rq("q2", [D], { q: "Com'è l'appartamento di Anna?", native: true, options: ["Piccolo ma luminoso", "Grande e buio", "Grande e vicino alla stazione"], why: "«It is small, but it is very nice… a big window and a lot of light»: piccolo, con molta luce. Vicino alla stazione c'è la libreria, non la casa." }),
      rq("q3", [D], { q: "Quando non lavora Anna?", native: true, options: ["Il sabato", "La domenica", "Il lunedì"], why: "«On Saturdays I don't work»: il sabato non lavora." }),
      rq("q4", [L], { q: "Nel testo «bookshop» significa…", native: true, options: ["libreria, il negozio dove si comprano libri", "biblioteca", "cartoleria"], why: "«Bookshop» è il negozio; la biblioteca è «library», un classico falso amico." }),
    ],
  },
  {
    id: "last-train",
    cefr: "A2",
    title: "The last train",
    subtitle: T("Un racconto breve al passato: una sera sfortunata e un incontro inatteso."),
    genre: "narrative",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Past simple regolare e irregolare (worked, left, ran)"), T("Past continuous per lo sfondo (it was raining)"), T("Connettivi narrativi (when, then, so, but)")],
      comprehension: [T("Seguire l'ordine degli eventi in un racconto"), T("Dedurre lo stato d'animo del protagonista")],
    },
    paragraphs: [
      {
        text: "Last Friday I worked late. When I left the office, it was dark and it was raining. I ran to the station, but I was too late: the last train left at 11:15, and it was 11:20.",
        translation: T("Venerdì scorso ho lavorato fino a tardi. Quando sono uscito dall'ufficio era buio e pioveva. Sono corso alla stazione, ma era troppo tardi: l'ultimo treno partiva alle 23:15, ed erano le 23:20."),
      },
      {
        text: "I didn't have much money and my phone battery was almost dead. I sat on a bench and thought about my options. A taxi was too expensive. My sister lives in the city, but she was on holiday in Spain.",
        translation: T("Non avevo molti soldi e la batteria del telefono era quasi scarica. Mi sono seduto su una panchina e ho pensato a cosa potevo fare. Un taxi costava troppo. Mia sorella vive in città, ma era in vacanza in Spagna."),
      },
      {
        text: "Then an old man sat next to me. He was a driver for the railway company. \"Are you going north?\" he asked. \"There is a train for workers at midnight. It isn't on the timetable, but you can come with me.\"",
        translation: T("Poi un signore anziano si è seduto accanto a me. Era un macchinista della compagnia ferroviaria. «Va verso nord?» mi ha chiesto. «C'è un treno per i lavoratori a mezzanotte. Non è sull'orario, ma può venire con me.»"),
      },
      {
        text: "So I travelled home in an empty train, and we talked about trains, music and our families all the way. I got home at one o'clock, tired but happy. Sometimes a bad evening becomes a good story.",
        translation: T("Così sono tornato a casa su un treno vuoto, e abbiamo parlato di treni, musica e delle nostre famiglie per tutto il viaggio. Sono arrivato a casa all'una, stanco ma contento. A volte una brutta serata diventa una bella storia."),
      },
    ],
    glossary: [
      gloss(vocab("leave", "leave", "verb", "partire, uscire da; lasciare", { forms: [["passato", "left"], ["participio", "left"]], notes: "Verbo irregolare: leave, left, left." }), "left"),
      gloss(vocab("run", "run", "verb", "correre", { forms: [["passato", "ran"], ["participio", "run"]] }), "ran"),
      gloss(vocab("dead-battery", "dead", "adjective", "morto; (di batteria) scarico", { ipa: "/ded/", coll: ["a dead battery", "my phone is dead"] })),
      gloss(vocab("bench", "bench", "noun", "panchina", { ipa: "/bentʃ/" })),
      gloss(vocab("think-about", "think about", "phrase", "pensare a, riflettere su", { forms: [["passato", "thought about"]] }), "thought about"),
      gloss(vocab("expensive", "expensive", "adjective", "caro, costoso", { ipa: "/ɪkˈspensɪv/", ant: ["cheap"] })),
      gloss(vocab("timetable", "timetable", "noun", "orario (dei mezzi); orario delle lezioni", { ipa: "/ˈtaɪmteɪbl/", notes: "Americano: «schedule»." })),
      gloss(vocab("get-home", "get home", "phrase", "arrivare a casa", { forms: [["passato", "got home"]], notes: "Con «home» non si usa «to»: get home, go home." }), "got home"),
      gloss(vocab("all-the-way", "all the way", "phrase", "per tutto il tragitto")),
    ],
    notes: [
      { anchor: "When I left the office, it was dark and it was raining.", kind: "grammar", note: T("Past simple («left») per l'azione puntuale, past continuous («was raining») per la situazione di sfondo: come passato prossimo e imperfetto in italiano.") },
      { anchor: "I didn't have much money", kind: "grammar", note: T("Negazione al past simple: «didn't» + verbo base («have», non «had»). «Much» si usa con i nomi non numerabili come «money».") },
      { anchor: "Are you going north?", kind: "grammar", note: T("Presente progressivo con valore di futuro o di direzione in corso. «North» senza preposizione: go north, go home.") },
    ],
    questions: [
      rq("q1", [G], { q: "Qual è il tema principale del racconto?", native: true, options: ["Una serata andata male che finisce bene grazie a un incontro", "Un viaggio di lavoro in Spagna", "Un litigio con un tassista"], why: "Il narratore perde l'ultimo treno ma un macchinista lo porta a casa: «a bad evening becomes a good story»." }),
      rq("q2", [D], { q: "Perché il narratore non prende un taxi?", native: true, options: ["Costa troppo", "Non ci sono taxi alla stazione", "Il telefono non funziona"], why: "«A taxi was too expensive» e lui «didn't have much money»." }),
      rq("q3", [I], { q: "Perché il narratore non può andare dalla sorella?", native: true, options: ["Lei non è in città", "Lei abita al nord", "Non conosce l'indirizzo"], why: "La sorella vive in città, ma «was on holiday in Spain»: non è a casa." }),
      rq("q4", [L], { q: "«It isn't on the timetable» significa che il treno…", native: true, options: ["non compare nell'orario ufficiale", "è in ritardo", "non ferma alla stazione"], why: "«Timetable» è l'orario dei mezzi: il treno per i lavoratori non è pubblicato." }),
    ],
  },
  {
    id: "why-we-forget",
    cefr: "B2",
    title: "Why we forget — and how to remember",
    subtitle: T("Articolo divulgativo sulla curva dell'oblio e sulla ripetizione dilazionata."),
    genre: "article",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Past perfect (had learned) e passivo (is now known as)"), T("Terzo condizionale con inversione (Had Ebbinghaus been able…)"), T("Gerundio come soggetto (Reviewing works best…)")],
      comprehension: [T("Distinguere tesi, dati ed esempi in un articolo divulgativo"), T("Spiegare un concetto con parole proprie")],
    },
    paragraphs: [
      {
        text: "In the 1880s, the German psychologist Hermann Ebbinghaus spent years memorising lists of nonsense syllables and testing himself at different intervals. His results were striking: most of what he had learned disappeared within a day unless he reviewed it. The shape of that decline is now known as the forgetting curve.",
        translation: T("Negli anni Ottanta dell'Ottocento lo psicologo tedesco Hermann Ebbinghaus passò anni a memorizzare liste di sillabe senza senso e a mettersi alla prova a intervalli diversi. I risultati furono sorprendenti: gran parte di ciò che aveva imparato spariva nel giro di un giorno, a meno che non lo ripassasse. L'andamento di quel calo è oggi noto come curva dell'oblio."),
      },
      {
        text: "Forgetting, however, is not simply a failure of memory. Researchers increasingly see it as a filter: the brain keeps what it is repeatedly asked to retrieve and lets the rest fade. Each time we successfully recall a fact, the memory becomes more stable, and it takes longer to fade the next time.",
        translation: T("Dimenticare, però, non è semplicemente un difetto della memoria. I ricercatori lo considerano sempre più un filtro: il cervello conserva ciò che gli viene chiesto ripetutamente di recuperare e lascia svanire il resto. Ogni volta che ricordiamo con successo un'informazione, il ricordo diventa più stabile e la volta successiva impiega più tempo a sbiadire."),
      },
      {
        text: "This is the principle behind spaced repetition. Rather than rereading the same material the night before an exam, learners review it just before they are likely to forget it, and the gaps between reviews grow longer each time. Had Ebbinghaus been able to use a smartphone, he would probably have welcomed the idea: modern apps calculate those intervals for every single word.",
        translation: T("È il principio alla base della ripetizione dilazionata. Invece di rileggere lo stesso materiale la sera prima di un esame, chi studia lo ripassa poco prima del momento in cui probabilmente lo dimenticherebbe, e gli intervalli tra un ripasso e l'altro si allungano ogni volta. Se Ebbinghaus avesse potuto usare uno smartphone, probabilmente avrebbe accolto l'idea con favore: le app moderne calcolano quegli intervalli per ogni singola parola."),
      },
      {
        text: "There is a catch, though. Reviewing works best when it is effortful. Recognising a word on a card feels productive, but forcing yourself to produce it, in a sentence of your own, is what really makes it stick.",
        translation: T("C'è però un tranello. Il ripasso funziona meglio quando costa fatica. Riconoscere una parola su una scheda dà la sensazione di essere produttivi, ma sforzarsi di produrla, in una frase tutta propria, è ciò che la fa davvero restare in mente."),
      },
    ],
    glossary: [
      gloss(vocab("striking", "striking", "adjective", "sorprendente, impressionante", { ipa: "/ˈstraɪkɪŋ/", coll: ["a striking result", "a striking contrast"] })),
      gloss(vocab("unless", "unless", "conjunction", "a meno che (non)", { ipa: "/ənˈles/", notes: "Equivale a «if… not»: unless he reviewed it = if he didn't review it." })),
      gloss(vocab("decline", "decline", "noun", "calo, declino", { ipa: "/dɪˈklaɪn/", coll: ["a sharp decline", "in decline"] })),
      gloss(vocab("retrieve", "retrieve", "verb", "recuperare (un'informazione)", { ipa: "/rɪˈtriːv/", register: "formal", family: ["retrieval"] })),
      gloss(vocab("fade", "fade", "verb", "sbiadire, svanire", { ipa: "/feɪd/", coll: ["fade away", "memories fade"] })),
      gloss(vocab("recall", "recall", "verb", "ricordare, richiamare alla memoria", { ipa: "/rɪˈkɔːl/", syn: ["remember"], register: "formal" })),
      gloss(vocab("gap", "gap", "noun", "intervallo, vuoto, divario", { ipa: "/ɡæp/", forms: [["plurale", "gaps"]], coll: ["a gap between", "the gender gap"] }), "gaps"),
      gloss(vocab("welcome-v", "welcome", "verb", "accogliere (con favore)", { ipa: "/ˈwelkəm/", coll: ["welcome an idea", "welcome a decision"] }), "welcomed"),
      gloss(vocab("catch-n", "catch", "noun", "tranello, fregatura (informale)", { ipa: "/kætʃ/", coll: ["there's a catch", "what's the catch?"], register: "informal" })),
      gloss(vocab("effortful", "effortful", "adjective", "che richiede sforzo", { ipa: "/ˈefətfʊl/", register: "technical", family: ["effort", "effortless"] })),
      gloss(vocab("stick", "stick", "verb", "attaccarsi; (di un ricordo) restare impresso", { ipa: "/stɪk/", forms: [["passato", "stuck"]], notes: "«make it stick» = farlo restare in mente." })),
    ],
    notes: [
      { anchor: "most of what he had learned disappeared", kind: "grammar", note: T("Past perfect («had learned»): l'apprendimento è anteriore alla scomparsa, che è già al passato. Corrisponde al trapassato prossimo.") },
      { anchor: "Had Ebbinghaus been able to use a smartphone, he would probably have welcomed the idea", kind: "grammar", note: T("Third conditional con inversione: «Had he been able…» = «If he had been able…». È più formale e tipico dello scritto. Il periodo ipotetico dell'irrealtà nel passato vuole «would have» + participio.") },
      { anchor: "Rather than rereading", kind: "style", note: T("«Rather than» + forma in -ing = invece di. Più elegante di «instead of» in un testo argomentativo.") },
      { anchor: "There is a catch, though.", kind: "style", note: T("«Though» a fine frase equivale a «however» ma è più colloquiale: segnala il passaggio a un'obiezione.") },
    ],
    questions: [
      rq("q1", [G], { q: "What is the main point of the article?", options: ["Forgetting can be managed by reviewing at increasing intervals and by actively producing what we learn.", "Ebbinghaus proved that memory cannot be improved.", "Smartphones have made memorising unnecessary."], why: "L'articolo parte dalla curva dell'oblio e arriva a due strategie: intervalli crescenti e ripasso «effortful»." }),
      rq("q2", [D], { q: "According to the text, what happens each time we successfully recall something?", options: ["The memory becomes more stable and fades more slowly.", "We forget the other things we know.", "The memory stops fading completely."], why: "«The memory becomes more stable, and it takes longer to fade the next time»: rallenta, non si ferma." }),
      rq("q3", [I], { q: "Why does the author call recognising a word on a card something that only “feels productive”?", options: ["Because recognition is easier than production and builds a weaker memory.", "Because cards are an old-fashioned method.", "Because recognising words takes too much time."], why: "Il contrasto con «what really makes it stick» implica che il riconoscimento dà un'impressione di progresso maggiore di quello reale." }),
      rq("q4", [L], { q: "In “unless he reviewed it”, unless means…", options: ["if he did not", "because he did", "after he had"], why: "«Unless» introduce una condizione negativa: a meno che non." }),
    ],
  },
  {
    id: "pride-and-prejudice",
    cefr: "C1",
    title: "Pride and Prejudice — Chapter 1",
    subtitle: T("L'incipit del romanzo di Jane Austen: ironia, società e matrimonio."),
    genre: "literary",
    source: { kind: "public_domain", author: "Jane Austen", work: "Pride and Prejudice", year: 1813 },
    objectives: {
      grammar: [T("Sintassi della prosa ottocentesca: incisi e subordinate"), T("Present perfect nel dialogo (have you heard, has just been)"), T("Registro formale e ironia verbale")],
      comprehension: [T("Cogliere l'ironia della frase d'apertura"), T("Inferire rapporti e caratteri dai dialoghi")],
    },
    paragraphs: [
      {
        text: "It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.",
        translation: T("È una verità universalmente riconosciuta che uno scapolo in possesso di un considerevole patrimonio debba essere in cerca di una moglie."),
      },
      {
        text: "However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters.",
        translation: T("Per quanto poco si conoscano i sentimenti o le opinioni di un tale uomo quando arriva per la prima volta in un vicinato, questa verità è così radicata nella mente delle famiglie dei dintorni che egli viene considerato legittima proprietà dell'una o dell'altra delle loro figlie."),
      },
      {
        text: "\"My dear Mr. Bennet,\" said his lady to him one day, \"have you heard that Netherfield Park is let at last?\"",
        translation: T("«Mio caro signor Bennet», gli disse un giorno la moglie, «avete sentito che Netherfield Park è stata finalmente affittata?»"),
      },
      { text: "Mr. Bennet replied that he had not.", translation: T("Il signor Bennet rispose di no.") },
      {
        text: "\"But it is,\" returned she; \"for Mrs. Long has just been here, and she told me all about it.\"",
        translation: T("«Eppure è così», replicò lei; «perché la signora Long è appena stata qui e mi ha raccontato tutto.»"),
      },
      { text: "Mr. Bennet made no answer.", translation: T("Il signor Bennet non rispose.") },
    ],
    glossary: [
      gloss(vocab("acknowledged", "acknowledged", "adjective", "riconosciuto, ammesso", { ipa: "/əkˈnɒlɪdʒd/", family: ["acknowledge", "acknowledgement"], register: "formal" })),
      gloss(vocab("single-man", "single", "adjective", "single, non sposato", { notes: "Qui «a single man» = uno scapolo." })),
      gloss(vocab("fortune", "fortune", "noun", "patrimonio; fortuna", { ipa: "/ˈfɔːtʃuːn/", coll: ["a good fortune", "make a fortune"], notes: "«A good fortune» qui è il patrimonio, non la buona sorte." })),
      gloss(vocab("in-want-of", "in want of", "phrase", "bisognoso di, in cerca di", { register: "literary", notes: "Arcaico: oggi «in need of». Austen gioca sull'ambiguità tra «avere bisogno» e «essere desiderato»." })),
      gloss(vocab("however-little", "however little", "phrase", "per quanto poco", { notes: "«However» + aggettivo/avverbio = per quanto: however hard you try." })),
      gloss(vocab("neighbourhood", "neighbourhood", "noun", "vicinato, quartiere", { ipa: "/ˈneɪbəhʊd/", notes: "Americano: «neighborhood»." })),
      gloss(vocab("rightful", "rightful", "adjective", "legittimo", { ipa: "/ˈraɪtfl/", coll: ["the rightful owner", "rightful heir"] })),
      gloss(vocab("let-v", "let", "verb", "affittare, dare in affitto (britannico)", { forms: [["passato", "let"], ["participio", "let"]], notes: "Oltre a «permettere», in inglese britannico «let» significa dare in affitto: «to let» = affittasi." })),
      gloss(vocab("return-say", "return", "verb", "ribattere, replicare (letterario)", { register: "literary", notes: "Nel dialogo letterario «returned she» = replicò lei (con inversione)." }), "returned"),
    ],
    notes: [
      { anchor: "It is a truth universally acknowledged", kind: "style", note: T("Uno degli incipit più celebri della letteratura inglese. Il tono solenne, da massima filosofica, è ironico: la «verità universale» è in realtà il desiderio delle famiglie di trovare un marito ricco alle figlie.") },
      { anchor: "must be in want of a wife", kind: "style", note: T("Rovesciamento ironico: non è l'uomo ricco a cercare moglie, ma il vicinato a considerarlo destinato a una delle proprie figlie, come chiarisce il paragrafo successivo.") },
      { anchor: "on his first entering a neighbourhood", kind: "grammar", note: T("Gerundio con aggettivo possessivo («his entering»): costruzione formale, oggi spesso sostituita da «when he first enters».") },
      { anchor: "returned she", kind: "grammar", note: T("Inversione soggetto-verbo dopo il discorso diretto, frequente nella narrativa ottocentesca: oggi si direbbe «she replied».") },
      { anchor: "Mr. Bennet made no answer.", kind: "style", note: T("Le risposte laconiche del signor Bennet contrastano con l'eccitazione della moglie: il ritratto della coppia nasce dal dialogo, non da una descrizione.") },
    ],
    questions: [
      rq("q1", [I], { q: "What is the tone of the famous first sentence?", options: ["Ironic: it presents the neighbours' wishful thinking as a universal truth.", "Sincere: the narrator believes all rich men want to marry.", "Tragic: it announces an unhappy marriage."], why: "Il secondo paragrafo rivela che la «verità» è fissata «in the minds of the surrounding families»: è il loro punto di vista, presentato con ironia." }),
      rq("q2", [D], { q: "According to the second paragraph, how do local families see a rich newcomer?", options: ["As a future husband for one of their daughters, whatever his own feelings.", "As a threat to their property.", "As a stranger to be avoided."], why: "«He is considered as the rightful property of some one or other of their daughters», per quanto poco si sappia dei suoi sentimenti." }),
      rq("q3", [L], { q: "“Netherfield Park is let at last” means that the house…", options: ["has finally been rented to someone", "has finally been sold", "has finally been allowed to open"], why: "In inglese britannico «let» = dare in affitto. «At last» = finalmente." }),
      rq("q4", [I], { q: "What does the short exchange suggest about Mr. Bennet?", options: ["He is unenthusiastic, perhaps deliberately, about his wife's news.", "He is deaf and cannot hear his wife.", "He already knows Mrs. Long very well."], why: "Risponde solo che non ne ha sentito parlare, poi «made no answer»: il contrasto con l'entusiasmo della moglie suggerisce indifferenza, forse ironica." }),
    ],
  },
];
