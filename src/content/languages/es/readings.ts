/**
 * Reading Studio — Spanish graded texts.
 * Originals are written for the course; the C1 text is the opening of Don Quijote
 * (public domain, modernised spelling; omissions marked with […]).
 */
import type { ReadingDef } from "../../types";
import { T, gloss, rq, vocab } from "../../dsl";

const G = "es.lettura.globale";
const D = "es.lettura.dettagli";
const I = "es.lettura.inferenza";
const L = "es.lettura.lessico";

export const esReadings: ReadingDef[] = [
  {
    id: "mi-barrio",
    cefr: "A1",
    title: "Mi barrio",
    subtitle: T("Lucía descrive il suo quartiere di Valencia e le sue abitudini."),
    genre: "narrative",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Ser, estar e hay"), T("Presente dei verbi regolari e riflessivi"), T("Preposizioni di luogo")],
      comprehension: [T("Capire la descrizione di un luogo"), T("Riconoscere abitudini e preferenze")],
    },
    paragraphs: [
      {
        text: "Me llamo Lucía y vivo en Ruzafa, un barrio de Valencia. Mi piso está en una calle tranquila, cerca del mercado. Es pequeño, pero tiene un balcón con muchas plantas.",
        translation: T("Mi chiamo Lucía e vivo a Ruzafa, un quartiere di Valencia. Il mio appartamento è in una strada tranquilla, vicino al mercato. È piccolo, ma ha un balcone con tante piante."),
      },
      {
        text: "Por la mañana desayuno en una cafetería de la esquina. Siempre pido un café con leche y una tostada con tomate. El camarero se llama Andrés y es muy simpático.",
        translation: T("La mattina faccio colazione in un bar all'angolo. Ordino sempre un caffellatte e una fetta di pane tostato con pomodoro. Il cameriere si chiama Andrés ed è molto simpatico."),
      },
      {
        text: "Los sábados voy al mercado con mi hermano. Compramos fruta, verdura y pescado. Por la tarde, el barrio está lleno de gente: hay música, terrazas y niños en la plaza. ¡Me encanta mi barrio!",
        translation: T("Il sabato vado al mercato con mio fratello. Compriamo frutta, verdura e pesce. Il pomeriggio il quartiere è pieno di gente: c'è musica, ci sono tavolini all'aperto e bambini in piazza. Adoro il mio quartiere!"),
      },
    ],
    glossary: [
      gloss(vocab("barrio", "el barrio", "noun", "il quartiere", { gender: "m", ipa: "/ˈbarjo/" }), "barrio"),
      gloss(vocab("piso", "el piso", "noun", "l'appartamento (Spagna); il piano", { gender: "m", notes: "In America Latina si dice più spesso «departamento» o «apartamento»." }), "piso"),
      gloss(vocab("esquina", "la esquina", "noun", "l'angolo (della strada)", { gender: "f", ipa: "/esˈkina/" }), "esquina"),
      gloss(vocab("pedir", "pedir", "verb", "chiedere, ordinare (al bar)", { forms: [["yo", "pido"], ["tú", "pides"], ["él/ella", "pide"]], notes: "Verbo con cambio vocalico e → i: pido, pides, pide." }), "pido"),
      gloss(vocab("tostada", "la tostada", "noun", "la fetta di pane tostato", { gender: "f" }), "tostada"),
      gloss(vocab("camarero", "el camarero", "noun", "il cameriere", { gender: "m", forms: [["femminile", "la camarera"]], notes: "In Messico «mesero», in Argentina «mozo»." }), "camarero"),
      gloss(vocab("terraza", "la terraza", "noun", "i tavolini all'aperto di un bar; la terrazza", { gender: "f", forms: [["plurale", "las terrazas"]] }), "terrazas"),
      gloss(vocab("encantar", "encantar", "verb", "piacere moltissimo", { notes: "Si costruisce come «gustar»: me encanta (una cosa), me encantan (più cose)." }), "encanta"),
    ],
    notes: [
      { anchor: "Mi piso está en una calle tranquila", kind: "grammar", note: T("«Estar» per la posizione: dove si trova qualcosa si dice con estar, non con ser.") },
      { anchor: "Es pequeño", kind: "grammar", note: T("«Ser» per le caratteristiche: com'è l'appartamento.") },
      { anchor: "Los sábados voy al mercado", kind: "grammar", note: T("Articolo plurale + giorno della settimana = abitudine: «los sábados» = il sabato, ogni sabato. «Al» = a + el.") },
      { anchor: "una tostada con tomate", kind: "culture", note: T("Colazione tipica in molte zone della Spagna: pane tostato con pomodoro grattugiato e olio d'oliva.") },
    ],
    questions: [
      rq("q1", [G], { q: "Di che cosa parla soprattutto il testo?", native: true, options: ["Della vita quotidiana di Lucía nel suo quartiere", "Del lavoro di Lucía in un bar", "Di un viaggio di Lucía a Valencia"], why: "Lucía descrive casa, colazione, mercato e piazza: la vita nel suo quartiere. Il cameriere è Andrés, non lei." }),
      rq("q2", [D], { q: "Con chi va al mercato Lucía?", native: true, options: ["Con suo fratello", "Con Andrés", "Da sola"], why: "«Los sábados voy al mercado con mi hermano»." }),
      rq("q3", [D], { q: "Che cosa ordina sempre a colazione?", native: true, options: ["Caffellatte e pane tostato con pomodoro", "Caffè e frutta", "Pesce e verdura"], why: "«Siempre pido un café con leche y una tostada con tomate»." }),
      rq("q4", [L], { q: "«Me encanta mi barrio» significa…", native: true, options: ["Il mio quartiere mi piace moltissimo", "Il mio quartiere mi incanta, cioè mi confonde", "Cerco un quartiere nuovo"], why: "«Encantar» = piacere moltissimo, con la stessa costruzione di «gustar»." }),
    ],
  },
  {
    id: "fin-de-semana-sevilla",
    cefr: "A2",
    title: "Un fin de semana en Sevilla",
    subtitle: T("Un post di viaggio al passato: indefinido e imperfetto a confronto."),
    genre: "blog",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Pretérito indefinido e imperfecto a confronto"), T("Marcatori temporali del passato (el mes pasado, por la tarde, mientras)"), T("Perifrasi «tener que» ed «empezar a»")],
      comprehension: [T("Ricostruire la sequenza di un viaggio"), T("Distinguere fatti e impressioni personali")],
    },
    paragraphs: [
      {
        text: "El mes pasado mi novio y yo pasamos un fin de semana en Sevilla. Llegamos el viernes por la noche en tren. Hacía calor, aunque era octubre, y las calles del centro estaban llenas de gente.",
        translation: T("Il mese scorso io e il mio ragazzo abbiamo passato un fine settimana a Siviglia. Siamo arrivati venerdì sera in treno. Faceva caldo, anche se era ottobre, e le strade del centro erano piene di gente."),
      },
      {
        text: "El sábado por la mañana visitamos el Real Alcázar. Tuvimos que esperar casi una hora para entrar, pero valió la pena: los jardines eran preciosos. Después comimos en un bar de tapas en el barrio de Triana.",
        translation: T("Sabato mattina abbiamo visitato il Real Alcázar. Abbiamo dovuto aspettare quasi un'ora per entrare, ma ne è valsa la pena: i giardini erano bellissimi. Poi abbiamo mangiato in un bar di tapas nel quartiere di Triana."),
      },
      {
        text: "Por la tarde empezó a llover, así que nos quedamos en una librería antigua durante horas. Mientras mi novio leía, yo hablé con la dueña, una señora mayor que nos recomendó un restaurante familiar.",
        translation: T("Il pomeriggio ha cominciato a piovere, così siamo rimasti per ore in una libreria antica. Mentre il mio ragazzo leggeva, io ho parlato con la proprietaria, una signora anziana che ci ha consigliato un ristorante a conduzione familiare."),
      },
      {
        text: "Esa cena fue lo mejor del viaje. El domingo volvimos a casa cansados, pero ya estamos pensando en la próxima escapada.",
        translation: T("Quella cena è stata la cosa migliore del viaggio. Domenica siamo tornati a casa stanchi, ma stiamo già pensando alla prossima fuga."),
      },
    ],
    glossary: [
      gloss(vocab("novio", "el novio", "noun", "il fidanzato, il ragazzo", { gender: "m", forms: [["femminile", "la novia"]], notes: "Il giorno del matrimonio «los novios» sono gli sposi." }), "novio"),
      gloss(vocab("hacer-calor", "hacer calor", "phrase", "fare caldo", { notes: "Il tempo atmosferico si esprime con «hacer»: hace frío, hace sol." }), "hacía calor"),
      gloss(vocab("tener-que", "tener que", "phrase", "dovere (obbligo)", { forms: [["indefinido, nosotros", "tuvimos que"]] }), "tuvimos que"),
      gloss(vocab("valer-la-pena", "valer la pena", "phrase", "valere la pena", { forms: [["indefinido", "valió la pena"]] }), "valió la pena"),
      gloss(vocab("quedarse", "quedarse", "verb", "rimanere, restare", { forms: [["indefinido, nosotros", "nos quedamos"]] }), "nos quedamos"),
      gloss(vocab("libreria", "la librería", "noun", "la libreria (negozio)", { gender: "f", notes: "La biblioteca è «la biblioteca»." }), "librería"),
      gloss(vocab("duena", "la dueña", "noun", "la proprietaria", { gender: "f", forms: [["maschile", "el dueño"]] }), "dueña"),
      gloss(vocab("recomendar", "recomendar", "verb", "consigliare, raccomandare", { forms: [["presente, yo", "recomiendo"], ["indefinido, él/ella", "recomendó"]] }), "recomendó"),
      gloss(vocab("escapada", "la escapada", "noun", "la breve vacanza, la fuga", { gender: "f", register: "informal" }), "escapada"),
    ],
    notes: [
      { anchor: "Llegamos el viernes por la noche", kind: "grammar", note: T("Pretérito indefinido: azione conclusa in un momento preciso del passato. L'italiano usa spesso il passato prossimo, lo spagnolo l'indefinido quando il periodo è chiuso («el mes pasado»).") },
      { anchor: "Hacía calor, aunque era octubre", kind: "grammar", note: T("Imperfetto per lo sfondo e le descrizioni: com'era il tempo, che mese era.") },
      { anchor: "Mientras mi novio leía, yo hablé con la dueña", kind: "grammar", note: T("Imperfetto («leía») per l'azione in corso, indefinido («hablé») per l'azione puntuale che si svolge nel frattempo. Come in italiano: leggeva / ho parlato.") },
      { anchor: "lo mejor del viaje", kind: "grammar", note: T("«Lo» + aggettivo = la cosa + aggettivo: lo mejor = la cosa migliore, lo importante = la cosa importante.") },
    ],
    questions: [
      rq("q1", [G], { q: "Qual è la cosa che l'autrice ha apprezzato di più?", native: true, options: ["La cena nel ristorante consigliato", "La visita al Real Alcázar", "Il viaggio in treno"], why: "«Esa cena fue lo mejor del viaje»: la cena nel ristorante familiare." }),
      rq("q2", [D], { q: "Perché sono entrati nella libreria?", native: true, options: ["Perché ha cominciato a piovere", "Perché la proprietaria li ha invitati", "Per comprare una guida di Siviglia"], why: "«Empezó a llover, así que nos quedamos en una librería»: «así que» introduce la conseguenza." }),
      rq("q3", [I], { q: "Che cosa sorprende del tempo a Siviglia?", native: true, options: ["Faceva caldo nonostante fosse ottobre", "Ha piovuto per tutto il fine settimana", "Faceva freddo come in inverno"], why: "«Hacía calor, aunque era octubre»: «aunque» = anche se, segnala il contrasto." }),
      rq("q4", [L], { q: "«Valió la pena» vuol dire che…", native: true, options: ["l'attesa è stata ripagata", "l'ingresso costava troppo", "hanno provato dispiacere"], why: "«Valer la pena» = valere la pena: un'ora di fila, ma i giardini erano bellissimi." }),
    ],
  },
  {
    id: "teletrabajo",
    cefr: "B1",
    title: "Teletrabajo: ¿libertad o aislamiento?",
    subtitle: T("Articolo d'opinione sul lavoro da casa, con il congiuntivo in contesto."),
    genre: "article",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Congiuntivo dopo consiglio, valutazione e opinione negata (recomiendan que, es importante que, no creo que)"), T("«Como si» + congiuntivo trapassato"), T("Connettivi argomentativi (sin embargo, también, tampoco)")],
      comprehension: [T("Individuare la tesi e gli argomenti a favore e contro"), T("Riconoscere il punto di vista dell'autore")],
    },
    paragraphs: [
      {
        text: "Desde 2020, millones de personas trabajan desde casa al menos un día a la semana. Para muchos, el cambio ha sido positivo: ya no pierden dos horas diarias en el transporte y pueden organizar su tiempo con más libertad.",
        translation: T("Dal 2020 milioni di persone lavorano da casa almeno un giorno alla settimana. Per molti il cambiamento è stato positivo: non perdono più due ore al giorno nei trasporti e possono organizzare il proprio tempo con più libertà."),
      },
      {
        text: "Sin embargo, no todo son ventajas. Algunos trabajadores dicen que se sienten solos y que les cuesta separar la vida profesional de la personal. «Antes, cuando salía de la oficina, desconectaba. Ahora el ordenador está siempre ahí», explica Marta, diseñadora gráfica en Madrid.",
        translation: T("Tuttavia non sono tutti vantaggi. Alcuni lavoratori dicono di sentirsi soli e di fare fatica a separare la vita professionale da quella privata. «Prima, quando uscivo dall'ufficio, staccavo. Adesso il computer è sempre lì», spiega Marta, grafica a Madrid."),
      },
      {
        text: "Los expertos recomiendan que las empresas establezcan horarios claros y que respeten el derecho a la desconexión digital. También es importante que los equipos se reúnan en persona de vez en cuando, porque la confianza se construye mejor cara a cara.",
        translation: T("Gli esperti raccomandano che le aziende stabiliscano orari chiari e rispettino il diritto alla disconnessione digitale. È anche importante che i gruppi di lavoro si riuniscano di persona di tanto in tanto, perché la fiducia si costruisce meglio faccia a faccia."),
      },
      {
        text: "En mi opinión, el modelo ideal es el híbrido. No creo que la oficina vaya a desaparecer, pero tampoco tiene sentido volver a la rutina de antes como si nada hubiera cambiado.",
        translation: T("Secondo me il modello ideale è quello ibrido. Non credo che l'ufficio sparirà, ma non ha nemmeno senso tornare alla routine di prima come se nulla fosse cambiato."),
      },
    ],
    glossary: [
      gloss(vocab("teletrabajo", "el teletrabajo", "noun", "il lavoro da remoto, lo smart working", { gender: "m", family: ["teletrabajar", "teletrabajador"] }), "teletrabajo"),
      gloss(vocab("ventaja", "la ventaja", "noun", "il vantaggio", { gender: "f", ant: ["la desventaja", "el inconveniente"] }), "ventajas"),
      gloss(vocab("costar", "costar", "verb", "costare; (con pronome) costare fatica", { notes: "«Me cuesta + infinito» = faccio fatica a: les cuesta separar = fanno fatica a separare." }), "cuesta"),
      gloss(vocab("desconectar", "desconectar", "verb", "staccare, disconnettersi", { family: ["la desconexión"] }), "desconectaba"),
      gloss(vocab("ordenador", "el ordenador", "noun", "il computer (Spagna)", { gender: "m", notes: "In America Latina: «la computadora» o «el computador»." }), "ordenador"),
      gloss(vocab("establecer", "establecer", "verb", "stabilire", { forms: [["presente, yo", "establezco"], ["congiuntivo, ellos", "establezcan"]] }), "establezcan"),
      gloss(vocab("reunirse", "reunirse", "verb", "riunirsi", { forms: [["congiuntivo, ellos", "se reúnan"]] }), "reúnan"),
      gloss(vocab("confianza", "la confianza", "noun", "la fiducia", { gender: "f" }), "confianza"),
      gloss(vocab("cara-a-cara", "cara a cara", "phrase", "faccia a faccia")),
      gloss(vocab("tener-sentido", "tener sentido", "phrase", "avere senso", { notes: "Si dice «tener sentido», non *hacer sentido (calco dall'inglese)." }), "tiene sentido"),
    ],
    notes: [
      { anchor: "Los expertos recomiendan que las empresas establezcan", kind: "grammar", note: T("Verbi di consiglio, richiesta o volontà + «que» vogliono il congiuntivo quando il soggetto cambia: recomiendan que establezcan.") },
      { anchor: "es importante que los equipos se reúnan", kind: "grammar", note: T("Le espressioni impersonali di valutazione («es importante que», «es necesario que») reggono il congiuntivo.") },
      { anchor: "No creo que la oficina vaya a desaparecer", kind: "grammar", note: T("«Creo que» + indicativo, ma «no creo que» + congiuntivo: negare un'opinione introduce dubbio. Attenzione: in italiano si usa il congiuntivo in entrambi i casi.") },
      { anchor: "como si nada hubiera cambiado", kind: "grammar", note: T("«Como si» vuole sempre il congiuntivo imperfetto o trapassato, mai il presente: come se nulla fosse cambiato.") },
      { anchor: "Sin embargo", kind: "style", note: T("Connettivo avversativo tipico dell'argomentazione: tuttavia. Sinonimi: no obstante (più formale), aun así.") },
    ],
    questions: [
      rq("q1", [G], { q: "¿Cuál es la posición del autor sobre el teletrabajo?", options: ["Defiende un modelo que combine casa y oficina.", "Cree que la oficina va a desaparecer.", "Piensa que hay que volver a trabajar como antes."], why: "«El modelo ideal es el híbrido»: né sparizione dell'ufficio né ritorno al passato." }),
      rq("q2", [D], { q: "Según el texto, ¿qué problema tiene Marta?", options: ["Le cuesta separar el trabajo de su vida personal.", "Tarda dos horas en llegar a la oficina.", "Su empresa no le deja trabajar desde casa."], why: "Prima staccava uscendo dall'ufficio; ora «el ordenador está siempre ahí»." }),
      rq("q3", [I], { q: "¿Por qué recomiendan los expertos reuniones en persona?", options: ["Porque las relaciones de confianza se crean mejor cara a cara.", "Porque el teletrabajo es ilegal en España.", "Porque las videollamadas son caras."], why: "«La confianza se construye mejor cara a cara»." }),
      rq("q4", [L], { q: "En el texto, «desconectar» significa…", options: ["dejar de pensar en el trabajo", "apagar la conexión a internet", "terminar una relación"], why: "Nel contesto di Marta «desconectaba» vuol dire staccare mentalmente dal lavoro; il «derecho a la desconexión digital» è il diritto a non essere reperibili." }),
    ],
  },
  {
    id: "quijote-cap1",
    cefr: "C1",
    title: "Don Quijote de la Mancha — Capítulo I",
    subtitle: T("L'incipit di Cervantes: il ritratto dell'hidalgo prima della follia."),
    genre: "literary",
    source: { kind: "public_domain", author: "Miguel de Cervantes", work: "El ingenioso hidalgo don Quijote de la Mancha", year: 1605 },
    objectives: {
      grammar: [T("Lessico e ortografia del Siglo de Oro"), T("Periodi lunghi con subordinate in cascata"), T("Ironia e tono parodico")],
      comprehension: [T("Ricostruire il ritratto del protagonista"), T("Cogliere la parodia dei romanzi cavallereschi")],
    },
    paragraphs: [
      {
        text: "En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo de los de lanza en astillero, adarga antigua, rocín flaco y galgo corredor. Una olla de algo más vaca que carnero, salpicón las más noches, duelos y quebrantos los sábados, lentejas los viernes, algún palomino de añadidura los domingos, consumían las tres partes de su hacienda. […]",
        translation: T("In un paese della Mancia, di cui non voglio ricordare il nome, non molto tempo fa viveva un hidalgo di quelli con la lancia nella rastrelliera, lo scudo antico, il ronzino magro e il levriero da caccia. Un bollito con più manzo che montone, carne fredda in insalata quasi tutte le sere, uova e pancetta il sabato, lenticchie il venerdì e qualche piccione in più la domenica si mangiavano tre quarti delle sue rendite. […]"),
      },
      {
        text: "Tenía en su casa una ama que pasaba de los cuarenta, y una sobrina que no llegaba a los veinte, y un mozo de campo y plaza, que así ensillaba el rocín como tomaba la podadera.",
        translation: T("Aveva in casa una governante che passava la quarantina, una nipote che non arrivava ai venti e un garzone per i campi e per il mercato, che sellava il ronzino con la stessa disinvoltura con cui impugnava la roncola."),
      },
      {
        text: "Frisaba la edad de nuestro hidalgo con los cincuenta años; era de complexión recia, seco de carnes, enjuto de rostro, gran madrugador y amigo de la caza.",
        translation: T("L'età del nostro hidalgo sfiorava i cinquant'anni; era di costituzione robusta, asciutto di corpo, magro di viso, gran mattiniero e amante della caccia."),
      },
    ],
    glossary: [
      gloss(vocab("hidalgo", "el hidalgo", "noun", "l'hidalgo, nobile di rango inferiore", { gender: "m", notes: "Da «hijo de algo»: nobile senza titolo, spesso povero, che non poteva lavorare con le mani senza perdere il rango." }), "hidalgo"),
      gloss(vocab("acordarse", "acordarse de", "verb", "ricordarsi di", { forms: [["infinito con enclitico", "acordarme"]], notes: "Pronominale come in italiano: me acuerdo de…" }), "acordarme"),
      gloss(vocab("rocin", "el rocín", "noun", "il ronzino, cavallo da poco", { gender: "m", register: "literary", family: ["Rocinante"], notes: "Da qui il nome del cavallo, Rocinante: «rocín antes»." }), "rocín"),
      gloss(vocab("flaco", "flaco", "adjective", "magro, smunto", { syn: ["delgado"], forms: [["femminile", "flaca"]] })),
      gloss(vocab("galgo", "el galgo", "noun", "il levriero", { gender: "m" }), "galgo"),
      gloss(vocab("hacienda", "la hacienda", "noun", "il patrimonio; la tenuta", { gender: "f", notes: "Qui: i beni, le rendite. Oggi anche «Hacienda» = il fisco." }), "hacienda"),
      gloss(vocab("ama", "el ama", "noun", "la governante (di casa)", { gender: "f", notes: "Femminile che prende «el» al singolare per la «a» tonica iniziale, come «el agua». Il testo antico usa «una ama»; oggi si preferisce «un ama»." }), "ama"),
      gloss(vocab("sobrina", "la sobrina", "noun", "la nipote (figlia di fratello o sorella)", { gender: "f", notes: "La nipote figlia dei figli è «la nieta»." }), "sobrina"),
      gloss(vocab("frisar", "frisar con", "verb", "sfiorare, avvicinarsi a (un'età)", { register: "literary" }), "frisaba"),
      gloss(vocab("madrugador", "madrugador", "adjective", "mattiniero", { family: ["madrugar", "la madrugada"] })),
    ],
    notes: [
      { anchor: "de cuyo nombre no quiero acordarme", kind: "style", note: T("Forse la frase più celebre della letteratura spagnola. Il narratore rifiuta di dare il nome del luogo: finge la precisione di una cronaca e, insieme, se ne prende gioco.") },
      { anchor: "de cuyo nombre", kind: "grammar", note: T("«Cuyo» è il relativo possessivo (il cui) e concorda con la cosa posseduta: cuyo nombre, cuya casa, cuyos libros.") },
      { anchor: "no ha mucho tiempo que vivía", kind: "grammar", note: T("Uso antico di «haber» con valore temporale: oggi si direbbe «no hace mucho tiempo».") },
      { anchor: "duelos y quebrantos", kind: "culture", note: T("Piatto di uova strapazzate con pancetta o frattaglie, permesso il sabato secondo le regole di astinenza dell'epoca. Il nome («lutti e afflizioni») è oggetto di molte interpretazioni.") },
      { anchor: "consumían las tres partes de su hacienda", kind: "culture", note: T("«Las tres partes» = tre quarti. Il menu modesto e ripetitivo rivela la povertà dell'hidalgo: quasi tutte le sue rendite se ne vanno nel cibo.") },
    ],
    questions: [
      rq("q1", [I], { q: "¿Qué nos dice la lista de comidas sobre el hidalgo?", options: ["Que es pobre: la mayor parte de su dinero se va en una comida modesta.", "Que es muy rico y come carne todos los días.", "Que es un gran cocinero."], why: "Pasti semplici e ripetitivi che consumano «las tres partes de su hacienda»: un nobile dalle risorse limitate." }),
      rq("q2", [D], { q: "¿Quiénes viven con el hidalgo?", options: ["Una ama, una sobrina y un mozo.", "Su mujer y sus hijos.", "Un escudero y un caballo."], why: "«Tenía en su casa una ama…, y una sobrina… y un mozo de campo y plaza»." }),
      rq("q3", [L], { q: "«Frisaba la edad de nuestro hidalgo con los cincuenta años» significa que…", options: ["tenía casi cincuenta años", "tenía más de cincuenta años", "murió a los cincuenta años"], why: "«Frisar con» = avvicinarsi, sfiorare." }),
      rq("q4", [I], { q: "¿Qué efecto tiene «de cuyo nombre no quiero acordarme»?", options: ["El narrador se presenta como un cronista caprichoso, con un tono irónico.", "Indica que el narrador ha olvidado el nombre por la edad.", "Revela que el pueblo no existe."], why: "«No quiero» indica una scelta, non una dimenticanza: un narratore che gioca con le convenzioni del racconto storico." }),
    ],
  },
];
