/**
 * Reading Studio — English library, second set: dialogue, blog, biography, argumentative,
 * science and philosophy, from A1 to C2. Originals written for the course, except the C2 text:
 * a passage from chapter II of John Stuart Mill's "On Liberty" (1859, public domain).
 */
import type { ReadingDef } from "../../types";
import { T, gloss, rq, vocab } from "../../dsl";

const G = "en.lettura.globale";
const D = "en.lettura.dettagli";
const I = "en.lettura.inferenza";
const L = "en.lettura.lessico";

export const enLibrary: ReadingDef[] = [
  {
    id: "excuse-me",
    cefr: "A1",
    title: "Excuse me, where's the station?",
    subtitle: T("Chiedere e dare indicazioni stradali in una città britannica."),
    genre: "dialogue",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Imperativo per le indicazioni: «go straight on», «turn left»"), T("«There is / there are» e preposizioni di luogo: opposite, next to, on the corner"), T("Domande cortesi con «Excuse me» e «Is it far?»")],
      comprehension: [T("Seguire un percorso descritto a voce"), T("Riconoscere distanze e punti di riferimento")],
    },
    paragraphs: [
      {
        text: "Marco: Excuse me, can you help me? Where's the train station?\nWoman: The station? Yes, of course. Go straight on to the traffic lights, then turn left into King Street.",
        translation: T("Marco: Mi scusi, può aiutarmi? Dov'è la stazione dei treni?\nDonna: La stazione? Sì, certo. Vada sempre dritto fino al semaforo, poi giri a sinistra in King Street."),
      },
      {
        text: "Marco: Left into King Street. Is it far?\nWoman: No, it's about ten minutes on foot. Walk past the church. The station is on the right, opposite a big supermarket. There's a bus stop next to it, too.",
        translation: T("Marco: A sinistra in King Street. È lontano?\nDonna: No, sono circa dieci minuti a piedi. Passi davanti alla chiesa. La stazione è sulla destra, di fronte a un grande supermercato. Lì accanto c'è anche una fermata dell'autobus."),
      },
      {
        text: "Marco: Thanks a lot! Is there a cash machine near the station?\nWoman: Yes, there's one on the corner, outside the bank.\nMarco: Great. Have a nice day!\nWoman: You too. Good luck!",
        translation: T("Marco: Grazie mille! C'è un bancomat vicino alla stazione?\nDonna: Sì, ce n'è uno all'angolo, fuori dalla banca.\nMarco: Perfetto. Buona giornata!\nDonna: Anche a lei. Buona fortuna!"),
      },
    ],
    glossary: [
      gloss(vocab("excuse-me", "excuse me", "phrase", "mi scusi (per attirare l'attenzione)", { ipa: "/ɪkˈskjuːz miː/", notes: "Si usa prima di chiedere qualcosa. «Sorry» si usa invece per scusarsi di un errore." }), "Excuse me"),
      gloss(vocab("straight-on", "go straight on", "phrase", "andare sempre dritto", { notes: "Britannico; in americano si sente più spesso «go straight ahead»." }), "Go straight on"),
      gloss(vocab("traffic-lights", "traffic lights", "noun", "il semaforo", { ipa: "/ˈtræfɪk laɪts/", notes: "In inglese britannico si usa di solito al plurale." })),
      gloss(vocab("turn-left", "turn left", "phrase", "girare a sinistra", { ant: ["turn right"] })),
      gloss(vocab("on-foot", "on foot", "phrase", "a piedi", { syn: ["walking"] })),
      gloss(vocab("walk-past", "walk past", "phrase", "passare davanti a", { notes: "«past» indica il movimento oltre un punto di riferimento." }), "Walk past"),
      gloss(vocab("opposite", "opposite", "preposition", "di fronte a", { ipa: "/ˈɒpəzɪt/", syn: ["across from"] })),
      gloss(vocab("cash-machine", "cash machine", "noun", "il bancomat (sportello automatico)", { syn: ["cashpoint", "ATM"], notes: "«ATM» è più comune negli Stati Uniti." })),
    ],
    notes: [
      { anchor: "Go straight on to the traffic lights, then turn left", kind: "grammar", note: T("Le indicazioni si danno con l'imperativo: il verbo all'infinito senza «to» e senza soggetto. Non è scortese: è la forma normale per le istruzioni.") },
      { anchor: "The station is on the right, opposite a big supermarket.", kind: "grammar", note: T("«on the right / on the left» = sulla destra / sulla sinistra; «opposite» = di fronte a, senza «to».") },
      { anchor: "Have a nice day!", kind: "culture", note: T("Saluto molto comune tra sconosciuti. La risposta naturale è «You too!» (anche a lei/te).") },
    ],
    questions: [
      rq("q1", [G], { q: "Che cosa cerca Marco?", native: true, options: ["La stazione dei treni", "Una chiesa", "Un supermercato"], why: "«Where's the train station?»" }),
      rq("q2", [D], { q: "Dove si trova la stazione?", native: true, options: ["Sulla destra, di fronte a un supermercato", "Accanto alla chiesa, sulla sinistra", "All'angolo, fuori dalla banca"], why: "«The station is on the right, opposite a big supermarket.»" }),
      rq("q3", [I], { q: "Come andrà Marco alla stazione, probabilmente?", native: true, options: ["A piedi", "In autobus", "In taxi"], why: "La stazione è a dieci minuti «on foot» e la donna gli descrive il percorso a piedi." }),
      rq("q4", [L], { q: "«cash machine» significa…", native: true, options: ["bancomat", "cassa del supermercato", "macchina fotografica"], why: "È lo sportello automatico per prelevare contanti, fuori dalla banca." }),
    ],
  },
  {
    id: "rainy-edinburgh",
    cefr: "A2",
    title: "A rainy weekend in Edinburgh",
    subtitle: T("Il post di un blog di viaggio: raccontare un fine settimana al passato."),
    genre: "blog",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Past simple regolare e irregolare (took, went, saw, bought)"), T("Connettivi del racconto: first, then, after that, in the end"), T("Comparativi e superlativi (the best, warmer than)")],
      comprehension: [T("Ricostruire la sequenza di un racconto"), T("Capire l'opinione dell'autrice")],
    },
    paragraphs: [
      {
        text: "Last Friday my sister and I took the train from London to Edinburgh. The journey was long – about four and a half hours – but the views of the coast were beautiful. When we arrived, it was raining, of course. Nobody goes to Scotland for the weather!",
        translation: T("Venerdì scorso io e mia sorella abbiamo preso il treno da Londra a Edimburgo. Il viaggio è stato lungo, circa quattro ore e mezza, ma i panorami della costa erano bellissimi. Quando siamo arrivate pioveva, naturalmente. Nessuno va in Scozia per il tempo!"),
      },
      {
        text: "On Saturday morning we walked up to the castle. It was crowded, but the view over the old town was amazing. After that we went down the Royal Mile and stopped in a tiny café for hot chocolate. In the afternoon it rained even harder, so we visited the National Museum. It's free, and it's warmer than the street!",
        translation: T("Sabato mattina siamo salite a piedi fino al castello. C'era molta gente, ma la vista sulla città vecchia era straordinaria. Dopo siamo scese lungo il Royal Mile e ci siamo fermate in un piccolissimo caffè per una cioccolata calda. Nel pomeriggio pioveva ancora più forte, così abbiamo visitato il Museo Nazionale. È gratuito, ed è più caldo della strada!"),
      },
      {
        text: "On Sunday the sun came out for an hour, and we climbed Arthur's Seat, a hill in the middle of the city. My legs hurt, but it was the best moment of the trip. In the end we bought some shortbread for our parents and caught the evening train home. My advice? Bring an umbrella – and good shoes.",
        translation: T("Domenica il sole è uscito per un'ora e siamo salite su Arthur's Seat, una collina in mezzo alla città. Mi facevano male le gambe, ma è stato il momento più bello del viaggio. Alla fine abbiamo comprato dei biscotti shortbread per i nostri genitori e abbiamo preso il treno della sera per tornare a casa. Il mio consiglio? Portate un ombrello e delle buone scarpe."),
      },
    ],
    glossary: [
      gloss(vocab("journey", "journey", "noun", "viaggio (il tragitto)", { ipa: "/ˈdʒɜːni/", notes: "«journey» è il tragitto da un luogo a un altro; «trip» è il viaggio nel suo insieme (andata, soggiorno, ritorno)." })),
      gloss(vocab("coast", "coast", "noun", "la costa", { ipa: "/kəʊst/" })),
      gloss(vocab("crowded", "crowded", "adjective", "affollato", { ipa: "/ˈkraʊdɪd/", ant: ["empty", "quiet"] })),
      gloss(vocab("amazing", "amazing", "adjective", "straordinario, incredibile", { ipa: "/əˈmeɪzɪŋ/", syn: ["wonderful", "stunning"] })),
      gloss(vocab("tiny", "tiny", "adjective", "piccolissimo", { ipa: "/ˈtaɪni/", syn: ["very small"] })),
      gloss(vocab("climb", "climb", "verb", "salire, scalare", { ipa: "/klaɪm/", notes: "La «b» finale non si pronuncia.", forms: [["passato", "climbed"]] }), "climbed"),
      gloss(vocab("hurt", "hurt", "verb", "far male", { ipa: "/hɜːt/", forms: [["passato", "hurt"], ["participio", "hurt"]], notes: "«My legs hurt» = mi facevano male le gambe: il soggetto è la parte del corpo." })),
      gloss(vocab("trip", "trip", "noun", "il viaggio, la gita", { ipa: "/trɪp/", coll: ["a day trip", "a business trip"] })),
      gloss(vocab("advice", "advice", "noun", "consiglio, consigli", { ipa: "/ədˈvaɪs/", notes: "Non numerabile: «some advice», «a piece of advice», mai «an advice»." })),
    ],
    notes: [
      { anchor: "Last Friday my sister and I took the train", kind: "grammar", note: T("Con un momento del passato concluso («last Friday», «on Saturday») si usa il past simple. «took» è il passato irregolare di «take».") },
      { anchor: "Nobody goes to Scotland for the weather!", kind: "style", note: T("Ironia tipica dei blog di viaggio: il tempo in Scozia è famoso per la pioggia, e l'autrice ci scherza sopra.") },
      { anchor: "it's warmer than the street", kind: "grammar", note: T("Comparativo degli aggettivi brevi: -er + than (warm → warmer than). Il superlativo è «the best moment», da «good».") },
      { anchor: "we bought some shortbread", kind: "culture", note: T("Lo shortbread è un biscotto scozzese di burro, zucchero e farina, un souvenir classico.") },
    ],
    questions: [
      rq("q1", [G], { q: "Qual è il tono generale del post?", native: true, options: ["Positivo e ironico, nonostante la pioggia", "Molto deluso: il viaggio è stato un errore", "Neutro, come una guida turistica"], why: "L'autrice scherza sul tempo e chiama la salita su Arthur's Seat «the best moment of the trip»." }),
      rq("q2", [D], { q: "Perché hanno visitato il National Museum?", native: true, options: ["Perché pioveva ancora più forte", "Perché il castello era chiuso", "Perché era l'ultimo giorno"], why: "«In the afternoon it rained even harder, so we visited the National Museum.»" }),
      rq("q3", [D], { q: "Che cosa hanno fatto domenica?", native: true, options: ["Sono salite su una collina e poi sono tornate a Londra", "Sono andate al castello", "Sono rimaste tutto il giorno in un caffè"], why: "Hanno scalato Arthur's Seat, comprato lo shortbread e preso «the evening train home»." }),
      rq("q4", [L], { q: "Nella frase «My advice? Bring an umbrella», «advice» significa…", native: true, options: ["consiglio", "avviso", "pubblicità"], why: "«advice» = consiglio; è un falso amico di «avviso» (notice, warning)." }),
    ],
  },
  {
    id: "ada-lovelace",
    cefr: "B1",
    title: "Ada Lovelace, the first programmer",
    subtitle: T("Biografia di una matematica dell'Ottocento: passivo, past perfect e relative."),
    genre: "biography",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Passivo al passato: «was born», «was not built», «was named»"), T("Past perfect per eventi anteriori: «had designed»"), T("Relative con who / which / whose")],
      comprehension: [T("Capire il ruolo storico di una persona"), T("Distinguere fatti e interpretazioni")],
    },
    paragraphs: [
      {
        text: "Ada Lovelace was born in London in 1815. She was the only legitimate child of the famous poet Lord Byron, but she never knew her father, who left England when she was a baby. Her mother, who was passionate about mathematics, made sure that Ada studied science and logic from an early age – partly, it is said, to keep her away from her father's romantic temperament.",
        translation: T("Ada Lovelace nacque a Londra nel 1815. Era l'unica figlia legittima del celebre poeta Lord Byron, ma non conobbe mai il padre, che lasciò l'Inghilterra quando lei era neonata. Sua madre, appassionata di matematica, fece in modo che Ada studiasse scienze e logica fin da piccola, in parte, si dice, per tenerla lontana dal temperamento romantico del padre."),
      },
      {
        text: "At seventeen she met Charles Babbage, an inventor who had designed a mechanical calculator. Babbage was working on an even more ambitious project: the Analytical Engine, a machine which could, in theory, carry out any calculation. It was never built, because it was too expensive and too complex for the technology of the time.",
        translation: T("A diciassette anni conobbe Charles Babbage, un inventore che aveva progettato una calcolatrice meccanica. Babbage stava lavorando a un progetto ancora più ambizioso: la macchina analitica, una macchina che poteva, in teoria, eseguire qualsiasi calcolo. Non fu mai costruita, perché era troppo costosa e troppo complessa per la tecnologia dell'epoca."),
      },
      {
        text: "In 1843 Ada translated an article about the machine from French and added her own notes, which ended up three times longer than the original. In them she described a step-by-step method for calculating a series of numbers – a method that many people consider the first computer program. She also imagined that such a machine might one day compose music, not just do sums.",
        translation: T("Nel 1843 Ada tradusse dal francese un articolo sulla macchina e vi aggiunse delle note proprie, che finirono per essere tre volte più lunghe dell'originale. In esse descrisse un procedimento passo per passo per calcolare una serie di numeri: un metodo che molti considerano il primo programma per computer. Immaginò anche che una macchina simile potesse un giorno comporre musica, e non solo fare calcoli."),
      },
      {
        text: "Ada died in 1852, at only thirty-six. For a long time her work was almost forgotten. Today, however, she is a symbol of women in science, and a programming language was named after her. Historians still debate how much of the work was hers and how much was Babbage's, but nobody doubts her vision.",
        translation: T("Ada morì nel 1852, a soli trentasei anni. Per molto tempo il suo lavoro fu quasi dimenticato. Oggi, però, è un simbolo delle donne nella scienza, e un linguaggio di programmazione porta il suo nome. Gli storici discutono ancora su quanto del lavoro fosse suo e quanto di Babbage, ma nessuno mette in dubbio la sua capacità di visione."),
      },
    ],
    glossary: [
      gloss(vocab("legitimate", "legitimate", "adjective", "legittimo", { ipa: "/lɪˈdʒɪtɪmət/" })),
      gloss(vocab("make-sure", "make sure", "phrase", "assicurarsi, fare in modo che", { forms: [["passato", "made sure"]], coll: ["make sure that…"] }), "made sure"),
      gloss(vocab("from-an-early-age", "from an early age", "phrase", "fin da piccolo")),
      gloss(vocab("carry-out", "carry out", "verb", "eseguire, svolgere", { notes: "Phrasal verb: «carry out a calculation / a plan / an experiment».", syn: ["perform"] })),
      gloss(vocab("end-up", "end up", "verb", "finire per, ritrovarsi", { forms: [["passato", "ended up"]], notes: "Phrasal verb: indica il risultato finale, spesso inatteso." }), "ended up"),
      gloss(vocab("step-by-step", "step-by-step", "adjective", "passo per passo", { notes: "Con i trattini quando precede il nome: «a step-by-step method»." })),
      gloss(vocab("do-sums", "do sums", "phrase", "fare calcoli, fare i conti", { notes: "Britannico, informale." }), "do sums"),
      gloss(vocab("name-after", "name after", "verb", "dare il nome di qualcuno a", { notes: "«named after her» = chiamato così in suo onore. In americano anche «named for»." }), "named after"),
      gloss(vocab("debate", "debate", "verb", "discutere, dibattere", { ipa: "/dɪˈbeɪt/" })),
    ],
    notes: [
      { anchor: "Ada Lovelace was born in London in 1815.", kind: "grammar", note: T("«to be born» è sempre passivo in inglese: «I was born in 2001». Mai «I am born».") },
      { anchor: "an inventor who had designed a mechanical calculator", kind: "grammar", note: T("Past perfect (had + participio): la calcolatrice era stata progettata prima dell'incontro con Ada.") },
      { anchor: "It was never built", kind: "grammar", note: T("Passivo al past simple: conta la macchina, non chi avrebbe dovuto costruirla.") },
      { anchor: "a method that many people consider the first computer program", kind: "style", note: T("L'autore non afferma direttamente un fatto: attribuisce il giudizio a «many people». Nell'ultimo paragrafo segnala anche il dibattito tra gli storici.") },
    ],
    questions: [
      rq("q1", [G], { q: "Why is Ada Lovelace remembered today?", options: ["She described what many consider the first computer program.", "She built the first computer.", "She was a famous poet like her father."], why: "Le sue note contengono «a method that many people consider the first computer program»." }),
      rq("q2", [D], { q: "Why was the Analytical Engine never built?", options: ["It was too expensive and too complex for the technology of the time.", "Babbage lost interest in it.", "Ada thought it was a bad idea."], why: "«It was never built, because it was too expensive and too complex…»" }),
      rq("q3", [I], { q: "What does the last paragraph suggest about Ada's role?", options: ["Her exact contribution is discussed, but her ideas were clearly original.", "Historians agree she did all the work alone.", "Historians think Babbage invented everything and Ada only translated."], why: "«Historians still debate how much of the work was hers… but nobody doubts her vision.»" }),
      rq("q4", [L], { q: "Her notes \"ended up three times longer than the original\". \"ended up\" means:", options: ["finally became", "were finished", "started to be"], why: "«end up» indica il risultato finale, spesso non previsto." }),
    ],
  },
  {
    id: "homework-debate",
    cefr: "B2",
    title: "Is homework worth it?",
    subtitle: T("Un testo argomentativo: tesi, concessioni e conclusione."),
    genre: "argumentative",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Connettivi concessivi e avversativi: while, admittedly, nevertheless, on the other hand"), T("Strutture enfatiche: «What matters is…»"), T("Modali di deduzione e raccomandazione: should, might, may well")],
      comprehension: [T("Individuare tesi e controargomenti"), T("Valutare la forza delle prove citate")],
    },
    paragraphs: [
      {
        text: "Few school traditions provoke as many arguments at the kitchen table as homework. Parents complain that it eats into family time; teachers insist that it reinforces what is taught in class; and pupils, unsurprisingly, would rather be doing almost anything else. So is homework actually worth it?",
        translation: T("Poche tradizioni scolastiche provocano tante discussioni a tavola quanto i compiti a casa. I genitori si lamentano che sottraggono tempo alla famiglia; gli insegnanti insistono che consolidano ciò che si insegna in classe; e gli alunni, non a caso, preferirebbero fare quasi qualsiasi altra cosa. Allora, i compiti valgono davvero la pena?"),
      },
      {
        text: "The research gives a less simple answer than either side would like. For secondary school students, a moderate amount of homework is generally linked to better results, especially when it involves practice that is checked and discussed afterwards. For younger children, however, the benefits appear to be small, and long assignments may well do more harm than good by turning learning into a chore.",
        translation: T("La ricerca dà una risposta meno semplice di quanto ciascuna delle due parti vorrebbe. Per gli studenti della scuola secondaria, una quantità moderata di compiti è in genere associata a risultati migliori, soprattutto quando si tratta di esercizi che vengono poi corretti e discussi. Per i bambini più piccoli, invece, i benefici sembrano scarsi, e compiti lunghi potrebbero benissimo fare più male che bene, trasformando l'apprendimento in un peso."),
      },
      {
        text: "Admittedly, homework teaches more than content. Planning your time, working without help and sticking at a difficult task are skills that matter long after school. On the other hand, homework also widens the gap between children whose parents can help them and those who have no quiet place to work.",
        translation: T("Certo, i compiti insegnano più dei contenuti. Pianificare il proprio tempo, lavorare senza aiuto e perseverare in un compito difficile sono capacità che contano ben oltre la scuola. D'altra parte, i compiti allargano anche il divario tra i bambini i cui genitori possono aiutarli e quelli che non hanno un posto tranquillo dove lavorare."),
      },
      {
        text: "What matters, then, is not whether homework is set, but what kind and how much. Short, purposeful tasks that pupils can complete on their own are defensible; hours of repetitive worksheets are not. Rather than abolishing homework, schools should redesign it.",
        translation: T("Quello che conta, quindi, non è se si assegnano compiti, ma di che tipo e quanti. Compiti brevi e mirati, che gli alunni possono svolgere da soli, sono difendibili; ore di schede ripetitive no. Invece di abolire i compiti, le scuole dovrebbero ripensarli."),
      },
    ],
    glossary: [
      gloss(vocab("eat-into", "eat into", "verb", "erodere, sottrarre (tempo, risparmi)", { notes: "Phrasal verb figurato: «it eats into my free time»." }), "eats into"),
      gloss(vocab("reinforce", "reinforce", "verb", "rafforzare, consolidare", { ipa: "/ˌriːɪnˈfɔːs/" }), "reinforces"),
      gloss(vocab("would-rather", "would rather", "phrase", "preferire (fare)", { notes: "Seguito dall'infinito senza «to»: «I'd rather stay at home»." })),
      gloss(vocab("assignment", "assignment", "noun", "compito assegnato", { ipa: "/əˈsaɪnmənt/" }), "assignments"),
      gloss(vocab("do-more-harm-than-good", "do more harm than good", "phrase", "fare più male che bene")),
      gloss(vocab("chore", "chore", "noun", "faccenda noiosa, lavoro ingrato", { ipa: "/tʃɔː/", coll: ["household chores"] })),
      gloss(vocab("admittedly", "admittedly", "adverb", "certo, bisogna ammettere che", { ipa: "/ədˈmɪtɪdli/", notes: "Introduce una concessione all'opinione contraria." })),
      gloss(vocab("stick-at", "stick at", "verb", "perseverare in", { notes: "Phrasal verb britannico: «stick at it» = non mollare." }), "sticking at"),
      gloss(vocab("widen", "widen", "verb", "allargare", { family: ["wide", "width"] }), "widens"),
      gloss(vocab("purposeful", "purposeful", "adjective", "mirato, con uno scopo preciso", { ipa: "/ˈpɜːpəsfl/" })),
      gloss(vocab("defensible", "defensible", "adjective", "difendibile, giustificabile", { ant: ["indefensible"] })),
    ],
    notes: [
      { anchor: "Few school traditions provoke as many arguments at the kitchen table as homework.", kind: "style", note: T("Apertura tipica di un testo argomentativo: un'immagine quotidiana (la cucina) presenta il conflitto, e una domanda chiude il paragrafo annunciando la tesi da discutere.") },
      { anchor: "long assignments may well do more harm than good", kind: "grammar", note: T("«may well» + infinito = è molto probabile che. È più forte di «may» da solo, ma resta una valutazione prudente.") },
      { anchor: "Admittedly, homework teaches more than content.", kind: "style", note: T("Concessione: l'autore riconosce un argomento dell'altra parte prima di ridimensionarlo con «On the other hand». Rende l'argomentazione più credibile.") },
      { anchor: "What matters, then, is not whether homework is set", kind: "grammar", note: T("Frase scissa con «What…»: mette in evidenza l'elemento principale della conclusione.") },
    ],
    questions: [
      rq("q1", [G], { q: "What is the author's main conclusion?", options: ["Homework should be redesigned, not abolished.", "Homework should be banned for all students.", "Students need more homework to get better results."], why: "«Rather than abolishing homework, schools should redesign it.»" }),
      rq("q2", [D], { q: "According to the research described, who benefits most from homework?", options: ["Secondary school students, with a moderate amount", "Very young children, with long assignments", "Parents who help their children"], why: "«For secondary school students, a moderate amount of homework is generally linked to better results.»" }),
      rq("q3", [I], { q: "Why does the author mention children with no quiet place to work?", options: ["To show that homework can increase inequality", "To argue that homework should be done at school", "To criticise parents who do not help"], why: "«homework also widens the gap between children…»: è un argomento sulle disuguaglianze." }),
      rq("q4", [L], { q: "In \"it eats into family time\", \"eats into\" means:", options: ["gradually takes away", "is part of", "improves"], why: "«eat into» = erodere, consumare poco a poco." }),
    ],
  },
  {
    id: "habit-loop",
    cefr: "C1",
    title: "Why habits are so hard to break",
    subtitle: T("Divulgazione scientifica: come il cervello automatizza i comportamenti."),
    genre: "science",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Nominalizzazioni e lessico accademico (automation, cue, reward)"), T("Strutture causali: «which is why», «so that», «hence»"), T("Inversione dopo avverbi negativi: «Only when… does…»")],
      comprehension: [T("Seguire una spiegazione scientifica in più passaggi"), T("Trarre conseguenze pratiche da un modello teorico")],
    },
    paragraphs: [
      {
        text: "A surprising share of what we do each day is not decided at all; it simply happens. Studies that ask people to record their behaviour hour by hour suggest that roughly forty per cent of daily actions are repeated in the same context, often while the mind is elsewhere. Far from being a flaw, this automation is what frees our attention for the problems that genuinely require it.",
        translation: T("Una quota sorprendente di ciò che facciamo ogni giorno non viene affatto decisa: semplicemente accade. Gli studi che chiedono alle persone di annotare il proprio comportamento ora per ora suggeriscono che circa il quaranta per cento delle azioni quotidiane si ripete nello stesso contesto, spesso mentre la mente è altrove. Lungi dall'essere un difetto, questa automatizzazione è ciò che libera la nostra attenzione per i problemi che la richiedono davvero."),
      },
      {
        text: "Neuroscientists describe a habit as a loop with three parts: a cue that triggers the behaviour, the routine itself, and a reward that makes the brain more likely to repeat it. With repetition, control gradually shifts from regions involved in deliberate planning to deeper structures in the basal ganglia. The behaviour becomes faster and cheaper to perform – but also less sensitive to whether the reward is still worth having.",
        translation: T("I neuroscienziati descrivono un'abitudine come un circuito in tre parti: un segnale che innesca il comportamento, la routine stessa e una ricompensa che rende il cervello più propenso a ripeterla. Con la ripetizione, il controllo si sposta gradualmente dalle regioni coinvolte nella pianificazione deliberata a strutture più profonde dei gangli della base. Il comportamento diventa più rapido e meno dispendioso da eseguire, ma anche meno sensibile al fatto che la ricompensa valga ancora la pena."),
      },
      {
        text: "This is precisely why good intentions so often fail. A smoker who resolves to quit is fighting not a lack of willpower but a well-worn neural pathway, reactivated every time the familiar cue appears: the coffee, the break, the friend with a lighter. Only when the cue is removed or the routine deliberately replaced does the old loop begin to weaken.",
        translation: T("È proprio per questo che le buone intenzioni falliscono così spesso. Un fumatore che decide di smettere non combatte una mancanza di forza di volontà, ma un percorso neurale ben consolidato, riattivato ogni volta che compare il segnale familiare: il caffè, la pausa, l'amico con l'accendino. Solo quando il segnale viene eliminato o la routine viene deliberatamente sostituita il vecchio circuito comincia a indebolirsi."),
      },
      {
        text: "The practical lesson is counter-intuitive: rather than relying on motivation, we should redesign our environment. Keeping the phone in another room, laying out running shoes the night before, or attaching a new behaviour to an existing one all exploit the same machinery that keeps bad habits alive. Habits, in other words, are not a battle we win once, but a landscape we shape over time.",
        translation: T("La lezione pratica è controintuitiva: invece di contare sulla motivazione, dovremmo riprogettare il nostro ambiente. Tenere il telefono in un'altra stanza, preparare le scarpe da corsa la sera prima o agganciare un nuovo comportamento a uno già esistente sfruttano tutti lo stesso meccanismo che tiene in vita le cattive abitudini. Le abitudini, in altre parole, non sono una battaglia che si vince una volta per tutte, ma un paesaggio che si modella nel tempo."),
      },
    ],
    glossary: [
      gloss(vocab("share", "share", "noun", "quota, parte", { coll: ["a large share of", "market share"] })),
      gloss(vocab("far-from", "far from", "phrase", "lungi da, tutt'altro che", { register: "formal", notes: "Seguito da -ing o da un aggettivo: «far from being perfect»." }), "Far from"),
      gloss(vocab("cue", "cue", "noun", "segnale, stimolo", { ipa: "/kjuː/" })),
      gloss(vocab("trigger", "trigger", "verb", "innescare, scatenare", { ipa: "/ˈtrɪɡə/", syn: ["set off", "spark"] }), "triggers"),
      gloss(vocab("reward", "reward", "noun", "ricompensa", { ipa: "/rɪˈwɔːd/" })),
      gloss(vocab("shift", "shift", "verb", "spostarsi, trasferirsi", { coll: ["shift from… to…"] }), "shifts"),
      gloss(vocab("resolve", "resolve", "verb", "decidere fermamente, proporsi", { register: "formal", notes: "«resolve to do something»; il sostantivo «resolution» è il proposito (New Year's resolution)." }), "resolves"),
      gloss(vocab("willpower", "willpower", "noun", "forza di volontà", { ipa: "/ˈwɪlpaʊə/" })),
      gloss(vocab("well-worn", "well-worn", "adjective", "consumato dall'uso, ben consolidato", { notes: "Letteralmente di un sentiero molto battuto; in senso figurato anche «trito» (a well-worn phrase)." })),
      gloss(vocab("counter-intuitive", "counter-intuitive", "adjective", "controintuitivo")),
      gloss(vocab("lay-out", "lay out", "verb", "disporre, preparare (in ordine)", { notes: "Phrasal verb: «lay out your clothes for tomorrow»." }), "laying out"),
      gloss(vocab("exploit", "exploit", "verb", "sfruttare", { ipa: "/ɪkˈsplɔɪt/", notes: "Neutro qui (sfruttare un meccanismo); con le persone è negativo." })),
    ],
    notes: [
      { anchor: "Far from being a flaw, this automation is what frees our attention", kind: "style", note: T("«Far from being…» rovescia un'aspettativa del lettore: ciò che sembra un difetto viene presentato come un vantaggio. È una mossa argomentativa frequente nella saggistica.") },
      { anchor: "a cue that triggers the behaviour, the routine itself, and a reward", kind: "vocabulary", note: T("Cue, routine, reward: è il modello a tre elementi diffuso nella divulgazione sulle abitudini. In psicologia si parla anche di stimolo, risposta e rinforzo.") },
      { anchor: "Only when the cue is removed or the routine deliberately replaced does the old loop begin to weaken.", kind: "grammar", note: T("Inversione dopo «Only when…»: l'ausiliare precede il soggetto nella principale («does the old loop begin»). È un registro formale ed enfatico.") },
      { anchor: "not a battle we win once, but a landscape we shape over time", kind: "style", note: T("La conclusione sostituisce una metafora (la battaglia) con un'altra (il paesaggio) per riassumere il cambio di prospettiva proposto dal testo.") },
    ],
    questions: [
      rq("q1", [G], { q: "What is the main argument of the text?", options: ["Habits are automatic loops, so changing them depends more on context than on willpower.", "People with strong willpower have no bad habits.", "Habits are a defect of the brain that science will soon correct."], why: "Il testo spiega il circuito cue–routine–reward e conclude: «rather than relying on motivation, we should redesign our environment»." }),
      rq("q2", [D], { q: "What happens in the brain as a behaviour becomes a habit?", options: ["Control moves from planning regions to deeper structures in the basal ganglia.", "The reward becomes more important each time.", "The behaviour becomes slower but more accurate."], why: "«control gradually shifts from regions involved in deliberate planning to deeper structures in the basal ganglia»." }),
      rq("q3", [I], { q: "Why might a smoker light a cigarette even after deciding to quit?", options: ["A familiar cue reactivates an automatic routine.", "They secretly do not want to stop.", "Cigarettes give a stronger reward than before."], why: "Il fumatore combatte «a well-worn neural pathway, reactivated every time the familiar cue appears»." }),
      rq("q4", [L], { q: "In this text, \"counter-intuitive\" means that the lesson…", options: ["goes against what most people would expect", "is impossible to apply", "has been proved wrong"], why: "Ci si aspetterebbe di contare sulla motivazione; il testo suggerisce invece di cambiare l'ambiente." }),
    ],
  },
  {
    id: "on-liberty",
    cefr: "C2",
    title: "On Liberty: the silencing of an opinion",
    subtitle: T("Un passo del capitolo II di John Stuart Mill sulla libertà di pensiero e di discussione."),
    genre: "philosophy",
    source: { kind: "public_domain", author: "John Stuart Mill", work: "On Liberty", year: 1859 },
    objectives: {
      grammar: [T("Periodo ipotetico di secondo tipo e inversione condizionale: «Were an opinion…»"), T("Parallelismi e strutture ellittiche: «If the opinion is right… if wrong…»"), T("Sintassi ottocentesca: punteggiatura, subordinate incassate")],
      comprehension: [T("Ricostruire un argomento filosofico in due rami"), T("Cogliere la distinzione tra danno privato e danno all'umanità")],
    },
    paragraphs: [
      {
        text: "If all mankind minus one, were of one opinion, and only one person were of the contrary opinion, mankind would be no more justified in silencing that one person, than he, if he had the power, would be justified in silencing mankind. Were an opinion a personal possession of no value except to the owner; if to be obstructed in the enjoyment of it were simply a private injury, it would make some difference whether the injury was inflicted only on a few persons or on many.",
        translation: T("Se tutta l'umanità tranne uno fosse di una stessa opinione, e una sola persona fosse dell'opinione contraria, l'umanità non sarebbe più giustificata nel ridurre al silenzio quella persona di quanto lei, se ne avesse il potere, sarebbe giustificata nel ridurre al silenzio l'umanità. Se un'opinione fosse un bene personale privo di valore per chiunque tranne il suo possessore; se l'essere ostacolati nel goderne fosse semplicemente un torto privato, farebbe una certa differenza che il torto fosse inflitto solo a poche persone o a molte."),
      },
      {
        text: "But the peculiar evil of silencing the expression of an opinion is, that it is robbing the human race; posterity as well as the existing generation; those who dissent from the opinion, still more than those who hold it. If the opinion is right, they are deprived of the opportunity of exchanging error for truth: if wrong, they lose, what is almost as great a benefit, the clearer perception and livelier impression of truth, produced by its collision with error.",
        translation: T("Ma il male specifico del soffocare l'espressione di un'opinione è che si deruba il genere umano: i posteri come la generazione presente; coloro che dissentono da quell'opinione ancor più di coloro che la sostengono. Se l'opinione è giusta, essi sono privati dell'occasione di scambiare l'errore con la verità; se è sbagliata, perdono ciò che è un beneficio quasi altrettanto grande: la percezione più chiara e l'impressione più viva della verità, prodotte dal suo scontro con l'errore."),
      },
    ],
    glossary: [
      gloss(vocab("mankind", "mankind", "noun", "l'umanità, il genere umano", { notes: "Oggi si preferisce spesso «humankind» o «humanity»." })),
      gloss(vocab("silence", "silence", "verb", "ridurre al silenzio, zittire", { notes: "Qui verbo: «silencing that one person»." }), "silencing"),
      gloss(vocab("obstruct", "obstruct", "verb", "ostacolare, impedire", { register: "formal" }), "obstructed"),
      gloss(vocab("injury", "injury", "noun", "torto, offesa; (oggi soprattutto) ferita", { notes: "Nel lessico giuridico e ottocentesco «injury» è il danno o torto subito, non solo la lesione fisica." })),
      gloss(vocab("inflict", "inflict", "verb", "infliggere", { coll: ["inflict damage / pain on someone"] }), "inflicted"),
      gloss(vocab("peculiar", "peculiar", "adjective", "specifico, proprio di; (oggi anche) strano", { notes: "Falso amico parziale: qui significa «caratteristico», come l'italiano «peculiare»; nell'uso moderno più comune vuol dire «strano»." })),
      gloss(vocab("posterity", "posterity", "noun", "i posteri", { register: "formal" })),
      gloss(vocab("dissent", "dissent from", "verb", "dissentire da", { register: "formal" }), "dissent from"),
      gloss(vocab("deprive", "deprive of", "verb", "privare di", { notes: "Spesso al passivo: «be deprived of»." }), "deprived of"),
      gloss(vocab("collision", "collision", "noun", "scontro, collisione")),
    ],
    notes: [
      { anchor: "If all mankind minus one, were of one opinion", kind: "style", note: T("La virgola prima di «were» separa soggetto e verbo: oggi è considerata un errore, ma nella punteggiatura ottocentesca segnava una pausa retorica. L'esempio estremo (tutti contro uno) rende l'argomento il più forte possibile.") },
      { anchor: "Were an opinion a personal possession of no value except to the owner", kind: "grammar", note: T("Inversione condizionale: «Were an opinion…» = «If an opinion were…». È formale e letteraria; la stessa struttura si usa ancora con «had» e «should».") },
      { anchor: "it is robbing the human race", kind: "style", note: T("Mill sposta la questione dal diritto individuale al danno collettivo: zittire un'opinione non danneggia solo chi parla, ma tutti, compresi i posteri.") },
      { anchor: "If the opinion is right, they are deprived of the opportunity of exchanging error for truth: if wrong", kind: "grammar", note: T("Argomento a due rami con ellissi: «if wrong» = «if the opinion is wrong». Qualunque sia il caso, il silenzio produce una perdita.") },
    ],
    questions: [
      rq("q1", [G], { q: "What is Mill's central claim in this passage?", options: ["Silencing any opinion harms humanity as a whole, whether the opinion is true or false.", "Only true opinions deserve to be protected.", "The majority has the right to silence a single dissenting person."], why: "«the peculiar evil of silencing… is, that it is robbing the human race», in entrambi i casi (giusta o sbagliata)." }),
      rq("q2", [D], { q: "According to Mill, what is lost if a silenced opinion is wrong?", options: ["A clearer and livelier understanding of the truth, gained through its collision with error", "Nothing, because the error disappears", "The opportunity to exchange error for truth"], why: "«if wrong, they lose… the clearer perception and livelier impression of truth, produced by its collision with error»." }),
      rq("q3", [I], { q: "Why does Mill consider the hypothesis that an opinion is \"a personal possession of no value except to the owner\"?", options: ["To reject it: an opinion is not merely private property, so the number of people affected is not the main issue.", "To argue that opinions really are private property.", "To show that the majority's view is always more valuable."], why: "Formula l'ipotesi al congiuntivo («Were an opinion…») e la supera subito con «But the peculiar evil…»." }),
      rq("q4", [L], { q: "Here \"peculiar\" is closest in meaning to:", options: ["specific, characteristic", "strange, odd", "small, minor"], why: "«the peculiar evil» = il male specifico di quell'azione; il senso di «strano» è l'uso moderno più comune." }),
    ],
  },
];
