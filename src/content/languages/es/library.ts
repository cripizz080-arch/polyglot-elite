/**
 * Reading Studio — Spanish library, second set: dialogue, biography, informative, argumentative,
 * essay and literature, from A1 to C2. Originals written for the course, except the C2 text:
 * the opening of Miguel de Unamuno's novel "Niebla" (1914, public domain).
 */
import type { ReadingDef } from "../../types";
import { T, gloss, rq, vocab } from "../../dsl";

const G = "es.lettura.globale";
const D = "es.lettura.dettagli";
const I = "es.lettura.inferenza";
const L = "es.lettura.lessico";

export const esLibrary: ReadingDef[] = [
  {
    id: "en-el-mercado",
    cefr: "A1",
    title: "En el mercado",
    subtitle: T("Comprare frutta e verdura al mercato: quantità, prezzi e formule di cortesia."),
    genre: "dialogue",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Formule del negozio: «¿Qué le pongo?», «Póngame…», «¿Algo más?»"), T("Quantità: un kilo de, medio kilo de, una docena de"), T("«Usted» nel dialogo formale")],
      comprehension: [T("Seguire un dialogo di acquisto"), T("Ricavare quantità e prezzo totale")],
    },
    paragraphs: [
      {
        text: "Frutero: ¡Buenos días! ¿Qué le pongo?\nLucía: Buenos días. Póngame un kilo de tomates, por favor. Son para una ensalada.\nFrutero: Muy bien. ¿Estos? Están muy maduros.\nLucía: Perfecto. Y también medio kilo de fresas.",
        translation: T("Fruttivendolo: Buongiorno! Che cosa le do?\nLucía: Buongiorno. Mi dia un chilo di pomodori, per favore. Sono per un'insalata.\nFruttivendolo: Molto bene. Questi? Sono molto maturi.\nLucía: Perfetto. E anche mezzo chilo di fragole."),
      },
      {
        text: "Frutero: ¿Algo más?\nLucía: Sí, una docena de huevos. ¿Cuánto es todo?\nFrutero: Los tomates, dos euros; las fresas, tres euros, y los huevos, dos cincuenta. Son siete euros con cincuenta.\nLucía: Aquí tiene diez euros.",
        translation: T("Fruttivendolo: Altro?\nLucía: Sì, una dozzina di uova. Quant'è in tutto?\nFruttivendolo: I pomodori, due euro; le fragole, tre euro, e le uova, due e cinquanta. Sono sette euro e cinquanta.\nLucía: Ecco a lei dieci euro."),
      },
      {
        text: "Frutero: Y dos cincuenta de vuelta. ¿Quiere una bolsa?\nLucía: No, gracias, traigo la mía.\nFrutero: ¡Muy bien! Que tenga un buen día.\nLucía: Igualmente. ¡Hasta el sábado!",
        translation: T("Fruttivendolo: E due e cinquanta di resto. Vuole un sacchetto?\nLucía: No, grazie, ho il mio.\nFruttivendolo: Benissimo! Buona giornata.\nLucía: Altrettanto. A sabato!"),
      },
    ],
    glossary: [
      gloss(vocab("que-le-pongo", "¿Qué le pongo?", "phrase", "Che cosa le do? (nei negozi)", { notes: "Formula tipica di mercati, bar e negozi in Spagna. «Póngame…» = mi dia…" }), "Qué le pongo"),
      gloss(vocab("pongame", "póngame", "phrase", "mi dia (imperativo formale di «poner» + «me»)", { notes: "Con l'imperativo il pronome si attacca alla fine del verbo: pon-ga-me. Serve l'accento scritto per mantenere l'accento tonico." }), "Póngame"),
      gloss(vocab("el-tomate", "el tomate", "noun", "il pomodoro", { gender: "m", forms: [["plurale", "los tomates"]] }), "tomates"),
      gloss(vocab("maduro", "maduro", "adjective", "maturo", { forms: [["femminile", "madura"], ["plurale", "maduros"]], ant: ["verde"] }), "maduros"),
      gloss(vocab("la-fresa", "la fresa", "noun", "la fragola", { gender: "f", notes: "In alcuni paesi dell'America del Sud si dice «la frutilla»." }), "fresas"),
      gloss(vocab("la-docena", "la docena", "noun", "la dozzina", { gender: "f" }), "docena"),
      gloss(vocab("de-vuelta", "de vuelta", "phrase", "di resto", { syn: ["el cambio"] })),
      gloss(vocab("la-bolsa", "la bolsa", "noun", "il sacchetto, la borsa", { gender: "f" }), "bolsa"),
      gloss(vocab("igualmente", "igualmente", "adverb", "altrettanto", { notes: "Risposta a un augurio: «Que tenga un buen día» – «Igualmente»." })),
    ],
    notes: [
      { anchor: "Póngame un kilo de tomates", kind: "culture", note: T("In Spagna è normale ordinare con l'imperativo («Póngame…») o con «¿Me pone…?»: non suona scortese, soprattutto con un «por favor».") },
      { anchor: "Son siete euros con cincuenta.", kind: "grammar", note: T("I prezzi: «siete euros con cincuenta» oppure, più brevemente, «siete cincuenta». Per il totale si usa «son» al plurale.") },
      { anchor: "Que tenga un buen día.", kind: "grammar", note: T("«Que» + congiuntivo esprime un augurio: «que tenga» (che lei abbia). La stessa struttura si usa in «¡Que aproveche!» (buon appetito).") },
    ],
    questions: [
      rq("q1", [G], { q: "Che cosa compra Lucía?", native: true, options: ["Pomodori, fragole e uova", "Pomodori, formaggio e pane", "Solo frutta"], why: "Chiede un chilo di pomodori, mezzo chilo di fragole e una dozzina di uova." }),
      rq("q2", [D], { q: "Quanto riceve Lucía di resto?", native: true, options: ["2,50 euro", "7,50 euro", "3 euro"], why: "Paga con dieci euro un totale di 7,50: «dos cincuenta de vuelta»." }),
      rq("q3", [I], { q: "Perché Lucía non vuole il sacchetto?", native: true, options: ["Perché ne ha portato uno suo", "Perché costa troppo", "Perché compra poche cose"], why: "«No, gracias, traigo la mía» (la mía = la mia borsa)." }),
      rq("q4", [I], { q: "Che cosa fa pensare «¡Hasta el sábado!»?", native: true, options: ["Che Lucía va spesso a quel mercato", "Che il mercato è chiuso fino a sabato", "Che il fruttivendolo è un suo parente"], why: "Saluta dando appuntamento al sabato successivo: è una cliente abituale." }),
    ],
  },
  {
    id: "frida-kahlo",
    cefr: "A2",
    title: "Frida Kahlo",
    subtitle: T("La vita di una pittrice messicana raccontata al pretérito indefinido."),
    genre: "biography",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Pretérito indefinido regolare e irregolare (nació, tuvo, empezó, fue)"), T("Contrasto con l'imperfetto per descrivere (tenía, era)"), T("Marcatori temporali: a los seis años, después de, desde entonces")],
      comprehension: [T("Ricostruire le tappe di una biografia"), T("Collegare esperienze personali e opera artistica")],
    },
    paragraphs: [
      {
        text: "Frida Kahlo nació en 1907 en Coyoacán, un barrio de la Ciudad de México, en una casa pintada de azul. A los seis años tuvo poliomielitis y desde entonces su pierna derecha fue más delgada que la izquierda. Pero Frida era una niña fuerte y muy curiosa: quería estudiar medicina.",
        translation: T("Frida Kahlo nacque nel 1907 a Coyoacán, un quartiere di Città del Messico, in una casa dipinta di blu. A sei anni ebbe la poliomielite e da allora la sua gamba destra fu più sottile della sinistra. Ma Frida era una bambina forte e molto curiosa: voleva studiare medicina."),
      },
      {
        text: "En 1925, cuando tenía dieciocho años, sufrió un terrible accidente: el autobús en el que viajaba chocó con un tranvía. Pasó meses en la cama, con todo el cuerpo inmovilizado. Para no aburrirse, empezó a pintar. Su madre le puso un espejo encima de la cama, y así Frida pintó sus primeros autorretratos.",
        translation: T("Nel 1925, quando aveva diciotto anni, ebbe un terribile incidente: l'autobus su cui viaggiava si scontrò con un tram. Passò mesi a letto, con tutto il corpo immobilizzato. Per non annoiarsi, cominciò a dipingere. Sua madre le mise uno specchio sopra il letto, e così Frida dipinse i suoi primi autoritratti."),
      },
      {
        text: "En 1929 se casó con el famoso muralista Diego Rivera. Fue una relación difícil, con muchas peleas, pero también con un gran amor. Frida pintó su dolor, su cuerpo y la cultura mexicana con colores muy vivos. Murió en 1954, en la misma casa azul donde nació. Hoy esa casa es un museo que visitan miles de personas cada año.",
        translation: T("Nel 1929 sposò il famoso muralista Diego Rivera. Fu un rapporto difficile, con molti litigi, ma anche con un grande amore. Frida dipinse il suo dolore, il suo corpo e la cultura messicana con colori molto vivaci. Morì nel 1954, nella stessa casa blu dove era nata. Oggi quella casa è un museo che visitano migliaia di persone ogni anno."),
      },
    ],
    glossary: [
      gloss(vocab("delgado", "delgado", "adjective", "magro, sottile", { forms: [["femminile", "delgada"]], ant: ["gordo", "grueso"] }), "delgada"),
      gloss(vocab("sufrir", "sufrir", "verb", "subire, soffrire", { forms: [["pretérito", "sufrió"]], coll: ["sufrir un accidente"] }), "sufrió"),
      gloss(vocab("chocar", "chocar", "verb", "scontrarsi, urtare", { forms: [["pretérito", "chocó"]], coll: ["chocar con / contra"] }), "chocó"),
      gloss(vocab("el-tranvia", "el tranvía", "noun", "il tram", { gender: "m" }), "tranvía"),
      gloss(vocab("aburrirse", "aburrirse", "verb", "annoiarsi", { family: ["aburrido", "el aburrimiento"] })),
      gloss(vocab("el-espejo", "el espejo", "noun", "lo specchio", { gender: "m" }), "espejo"),
      gloss(vocab("el-autorretrato", "el autorretrato", "noun", "l'autoritratto", { gender: "m", forms: [["plurale", "los autorretratos"]] }), "autorretratos"),
      gloss(vocab("casarse", "casarse con", "verb", "sposarsi con", { forms: [["pretérito", "se casó"]], notes: "In spagnolo: «casarse con alguien» (con la preposizione «con»)." }), "se casó"),
      gloss(vocab("la-pelea", "la pelea", "noun", "il litigio, la lite", { gender: "f", family: ["pelear(se)"] }), "peleas"),
    ],
    notes: [
      { anchor: "A los seis años tuvo poliomielitis", kind: "grammar", note: T("«A los seis años» = all'età di sei anni. «tuvo» è il pretérito indefinido irregolare di «tener»: un evento concluso.") },
      { anchor: "cuando tenía dieciocho años, sufrió un terrible accidente", kind: "grammar", note: T("Imperfetto per lo sfondo («tenía», età e circostanze) e indefinido per l'evento puntuale («sufrió»). È il contrasto fondamentale dei tempi del passato in spagnolo.") },
      { anchor: "Su madre le puso un espejo encima de la cama", kind: "culture", note: T("Lo specchio montato sopra il letto a baldacchino permise a Frida di guardarsi e dipingersi: circa un terzo delle sue opere sono autoritratti.") },
      { anchor: "Hoy esa casa es un museo", kind: "culture", note: T("La «Casa Azul» di Coyoacán è oggi il Museo Frida Kahlo, uno dei musei più visitati di Città del Messico.") },
    ],
    questions: [
      rq("q1", [G], { q: "Di che cosa parla il testo?", native: true, options: ["Della vita di Frida Kahlo e di come diventò pittrice", "Della storia di Città del Messico", "Della pittura murale di Diego Rivera"], why: "Il testo segue la vita di Frida dalla nascita alla morte." }),
      rq("q2", [D], { q: "Come cominciò a dipingere Frida?", native: true, options: ["A letto dopo l'incidente, guardandosi in uno specchio", "A scuola, con un professore di pittura", "Dopo il matrimonio con Diego Rivera"], why: "«Para no aburrirse, empezó a pintar. Su madre le puso un espejo encima de la cama…»" }),
      rq("q3", [I], { q: "Perché nella pittura di Frida il dolore è un tema centrale?", native: true, options: ["Perché la malattia e l'incidente hanno segnato la sua vita", "Perché era un tema di moda all'epoca", "Perché Diego Rivera glielo chiedeva"], why: "Poliomielite e incidente: «Frida pintó su dolor, su cuerpo…»." }),
      rq("q4", [L], { q: "«El autobús chocó con un tranvía» significa che l'autobus…", native: true, options: ["si scontrò con un tram", "si fermò accanto a un tram", "partì dopo un tram"], why: "«chocar con» = scontrarsi con." }),
    ],
  },
  {
    id: "la-siesta",
    cefr: "B1",
    title: "La siesta: mito y realidad",
    subtitle: T("Testo informativo su un'abitudine spagnola e sui pregiudizi che la circondano."),
    genre: "informative",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Costruzioni impersonali con «se»: se dice, se piensa"), T("Comparativi: menos de lo que, más que"), T("Connettivi: sin embargo, en cambio, de hecho")],
      comprehension: [T("Distinguere stereotipi e dati"), T("Capire le cause di un fenomeno culturale")],
    },
    paragraphs: [
      {
        text: "Fuera de España se piensa a menudo que los españoles duermen la siesta todos los días. La realidad es muy distinta: según varias encuestas, menos de una quinta parte de los adultos la duerme de forma habitual. La mayoría trabaja con horarios parecidos a los del resto de Europa, aunque come bastante más tarde, entre las dos y las tres.",
        translation: T("Fuori dalla Spagna si pensa spesso che gli spagnoli facciano la siesta tutti i giorni. La realtà è molto diversa: secondo vari sondaggi, meno di un quinto degli adulti la fa abitualmente. La maggioranza lavora con orari simili a quelli del resto d'Europa, anche se pranza parecchio più tardi, tra le due e le tre."),
      },
      {
        text: "La palabra viene del latín «hora sexta», es decir, la sexta hora del día contando desde el amanecer: el mediodía. En el campo, durante siglos, tenía mucho sentido descansar en las horas de más calor y volver a trabajar por la tarde, cuando bajaba la temperatura.",
        translation: T("La parola viene dal latino «hora sexta», cioè la sesta ora del giorno contando dall'alba: mezzogiorno. In campagna, per secoli, aveva molto senso riposare nelle ore più calde e tornare a lavorare nel pomeriggio, quando la temperatura scendeva."),
      },
      {
        text: "Los horarios tardíos de España tienen también una causa curiosa. En 1940 el país adoptó la hora de Europa central, aunque geográficamente está a la altura del Reino Unido y Portugal. Por eso el sol sale y se pone más tarde que en otros países, y comidas, cenas y programas de televisión se han desplazado con él.",
        translation: T("Gli orari tardivi della Spagna hanno anche una causa curiosa. Nel 1940 il paese adottò l'ora dell'Europa centrale, sebbene geograficamente si trovi all'altezza del Regno Unito e del Portogallo. Per questo il sole sorge e tramonta più tardi che in altri paesi, e pranzi, cene e programmi televisivi si sono spostati con lui."),
      },
      {
        text: "Curiosamente, mientras en España la siesta pierde terreno, en otros lugares se valora cada vez más. Muchos estudios indican que una siesta corta, de veinte o treinta minutos, mejora la atención y la memoria. Eso sí: si dura demasiado, uno se despierta más cansado que antes.",
        translation: T("Curiosamente, mentre in Spagna la siesta perde terreno, altrove è sempre più apprezzata. Molti studi indicano che una siesta breve, di venti o trenta minuti, migliora l'attenzione e la memoria. Però attenzione: se dura troppo, ci si sveglia più stanchi di prima."),
      },
    ],
    glossary: [
      gloss(vocab("a-menudo", "a menudo", "adverb", "spesso", { syn: ["con frecuencia"] })),
      gloss(vocab("la-encuesta", "la encuesta", "noun", "il sondaggio, l'inchiesta", { gender: "f", forms: [["plurale", "las encuestas"]] }), "encuestas"),
      gloss(vocab("de-forma-habitual", "de forma habitual", "phrase", "abitualmente", { syn: ["habitualmente"] })),
      gloss(vocab("el-amanecer", "el amanecer", "noun", "l'alba", { gender: "m", ant: ["el atardecer"], family: ["amanecer (verbo)"] }), "amanecer"),
      gloss(vocab("tardio", "tardío", "adjective", "tardivo", { forms: [["plurale", "tardíos"]] }), "tardíos"),
      gloss(vocab("ponerse-el-sol", "ponerse (el sol)", "verb", "tramontare", { notes: "«El sol sale» = sorge; «el sol se pone» = tramonta." }), "se pone"),
      gloss(vocab("desplazarse", "desplazarse", "verb", "spostarsi", { forms: [["participio", "desplazado"]] }), "desplazado"),
      gloss(vocab("perder-terreno", "perder terreno", "phrase", "perdere terreno, diminuire", { ant: ["ganar terreno"] }), "pierde terreno"),
      gloss(vocab("eso-si", "eso sí", "phrase", "però, questo sì (introduce una precisazione)", { register: "colloquial" }), "Eso sí"),
    ],
    notes: [
      { anchor: "Fuera de España se piensa a menudo", kind: "grammar", note: T("«se piensa» è un impersonale: non c'è un soggetto preciso. Corrisponde all'italiano «si pensa».") },
      { anchor: "menos de una quinta parte de los adultos la duerme", kind: "vocabulary", note: T("«dormir la siesta» è la collocazione più comune; si dice anche «echarse una siesta» (familiare).") },
      { anchor: "En 1940 el país adoptó la hora de Europa central", kind: "culture", note: T("Durante la dittatura di Franco la Spagna spostò l'orario per allinearsi alla Germania. Da allora se ne discute periodicamente il ritorno al fuso di Greenwich, come il Portogallo e le Canarie.") },
      { anchor: "uno se despierta más cansado que antes", kind: "grammar", note: T("«uno» + verbo è un altro modo di esprimere l'impersonale, soprattutto con i verbi riflessivi, dove «se» non si può ripetere.") },
    ],
    questions: [
      rq("q1", [G], { q: "¿Cuál es la idea principal del texto?", options: ["La imagen de los españoles durmiendo la siesta cada día es en gran parte un mito.", "Los españoles duermen más que el resto de los europeos.", "La siesta está prohibida en muchas empresas españolas."], why: "«La realidad es muy distinta: … menos de una quinta parte de los adultos la duerme de forma habitual.»" }),
      rq("q2", [D], { q: "¿De dónde viene la palabra «siesta»?", options: ["Del latín «hora sexta», el mediodía", "De una palabra árabe que significa «descanso»", "Del nombre de un pueblo andaluz"], why: "«La palabra viene del latín “hora sexta”… el mediodía.»" }),
      rq("q3", [I], { q: "Según el texto, ¿por qué en España se cena tan tarde?", options: ["En parte porque el país usa un huso horario que no corresponde a su posición geográfica", "Porque todos duermen la siesta por la tarde", "Porque los programas de televisión empiezan tarde por ley"], why: "La hora de Europa central fa sorgere e tramontare il sole più tardi, e gli orari si sono spostati con esso." }),
      rq("q4", [L], { q: "«La siesta pierde terreno» significa que…", options: ["cada vez menos gente la practica", "se practica sobre todo en el campo", "ocupa demasiado tiempo"], why: "«perder terreno» = diminuire, perdere importanza." }),
    ],
  },
  {
    id: "turismo-masivo",
    cefr: "B2",
    title: "¿Hay demasiados turistas?",
    subtitle: T("Testo argomentativo sul turismo di massa: congiuntivo nelle valutazioni e nelle proposte."),
    genre: "argumentative",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Congiuntivo dopo espressioni di valutazione: es lógico que, no es justo que"), T("Congiuntivo nelle finali e concessive: para que, aunque + congiuntivo"), T("Organizzatori del discorso: por un lado, por otro, en definitiva")],
      comprehension: [T("Individuare la posizione dell'autore e i suoi argomenti"), T("Distinguere proposte e critiche")],
    },
    paragraphs: [
      {
        text: "Cada verano se repiten las mismas imágenes: calles del centro de Barcelona o de Venecia tan llenas que apenas se puede caminar, pintadas que piden a los turistas que vuelvan a casa y vecinos que protestan frente a los cruceros. ¿Se ha convertido el turismo en un problema?",
        translation: T("Ogni estate si ripetono le stesse immagini: strade del centro di Barcellona o di Venezia così piene che a stento si riesce a camminare, scritte sui muri che chiedono ai turisti di tornarsene a casa e abitanti che protestano davanti alle navi da crociera. Il turismo è diventato un problema?"),
      },
      {
        text: "Por un lado, es innegable que el turismo crea empleo y riqueza. En España representa más de una décima parte de la economía, y muchos pueblos sobreviven gracias a él. Por otro, es lógico que los vecinos de los barrios más visitados estén cansados: los alquileres suben porque muchos pisos se convierten en apartamentos turísticos, y las tiendas de toda la vida dejan paso a negocios pensados solo para visitantes.",
        translation: T("Da un lato, è innegabile che il turismo crei occupazione e ricchezza. In Spagna rappresenta più di un decimo dell'economia, e molti paesi sopravvivono grazie a esso. Dall'altro, è comprensibile che gli abitanti dei quartieri più visitati siano stanchi: gli affitti salgono perché molti appartamenti diventano alloggi turistici, e i negozi di sempre lasciano il posto ad attività pensate solo per i visitatori."),
      },
      {
        text: "No es justo que los beneficios se concentren en unos pocos mientras los costes los paga todo el barrio. Algunas ciudades ya han tomado medidas: limitar las licencias de pisos turísticos, cobrar una tasa por noche o, como Venecia, una entrada en los días de más afluencia. Aunque estas medidas sean impopulares entre algunos empresarios, van en la buena dirección.",
        translation: T("Non è giusto che i benefici si concentrino in pochi mentre i costi li paga tutto il quartiere. Alcune città hanno già preso provvedimenti: limitare le licenze degli appartamenti turistici, far pagare una tassa per notte o, come Venezia, un biglietto d'ingresso nei giorni di maggiore afflusso. Anche se queste misure possono essere impopolari tra alcuni imprenditori, vanno nella direzione giusta."),
      },
      {
        text: "En definitiva, el problema no es el turismo, sino su concentración en pocos lugares y pocas semanas. Hace falta repartirlo mejor para que las ciudades sigan siendo, ante todo, lugares donde se pueda vivir.",
        translation: T("In definitiva, il problema non è il turismo, ma la sua concentrazione in pochi luoghi e in poche settimane. Bisogna distribuirlo meglio perché le città continuino a essere, prima di tutto, luoghi in cui si possa vivere."),
      },
    ],
    glossary: [
      gloss(vocab("apenas", "apenas", "adverb", "a stento, appena", { notes: "«apenas se puede caminar» = si riesce a malapena a camminare." })),
      gloss(vocab("la-pintada", "la pintada", "noun", "la scritta sul muro, il graffito", { gender: "f", forms: [["plurale", "las pintadas"]] }), "pintadas"),
      gloss(vocab("el-crucero", "el crucero", "noun", "la nave da crociera; la crociera", { gender: "m", forms: [["plurale", "los cruceros"]] }), "cruceros"),
      gloss(vocab("innegable", "innegable", "adjective", "innegabile")),
      gloss(vocab("el-alquiler", "el alquiler", "noun", "l'affitto", { gender: "m", forms: [["plurale", "los alquileres"]], family: ["alquilar"] }), "alquileres"),
      gloss(vocab("de-toda-la-vida", "de toda la vida", "phrase", "di sempre, tradizionale", { register: "colloquial" })),
      gloss(vocab("dejar-paso", "dejar paso a", "phrase", "lasciare il posto a", { syn: ["ceder el paso"] }), "dejan paso a"),
      gloss(vocab("tomar-medidas", "tomar medidas", "phrase", "prendere provvedimenti", { coll: ["tomar medidas contra algo"] }), "tomado medidas"),
      gloss(vocab("la-afluencia", "la afluencia", "noun", "l'afflusso", { gender: "f" }), "afluencia"),
      gloss(vocab("repartir", "repartir", "verb", "distribuire, ripartire", { syn: ["distribuir"] }), "repartirlo"),
    ],
    notes: [
      { anchor: "es lógico que los vecinos de los barrios más visitados estén cansados", kind: "grammar", note: T("Dopo un'espressione di valutazione («es lógico que», «es normal que», «no es justo que») si usa il congiuntivo, anche quando il fatto è vero: si valuta, non si informa.") },
      { anchor: "es innegable que el turismo crea empleo y riqueza", kind: "grammar", note: T("Al contrario, «es innegable que», «es evidente que» affermano una verità e reggono l'indicativo («crea»). Confronta con «es lógico que… estén».") },
      { anchor: "Aunque estas medidas sean impopulares", kind: "grammar", note: T("«Aunque» + congiuntivo concede un'ipotesi o un fatto senza dargli peso («anche se possono essere»). Con l'indicativo («aunque son») si informerebbe di un fatto certo.") },
      { anchor: "para que las ciudades sigan siendo", kind: "grammar", note: T("«para que» (affinché) richiede sempre il congiuntivo. «seguir + gerundio» = continuare a.") },
    ],
    questions: [
      rq("q1", [G], { q: "¿Cuál es la postura del autor?", options: ["El turismo es útil, pero hay que gestionarlo y repartirlo mejor.", "El turismo debería prohibirse en los centros históricos.", "Las protestas de los vecinos son exageradas."], why: "«el problema no es el turismo, sino su concentración… Hace falta repartirlo mejor»." }),
      rq("q2", [D], { q: "¿Por qué suben los alquileres en los barrios turísticos?", options: ["Porque muchos pisos se convierten en apartamentos turísticos", "Porque los cruceros traen más trabajadores", "Porque las tiendas tradicionales cierran"], why: "«los alquileres suben porque muchos pisos se convierten en apartamentos turísticos»." }),
      rq("q3", [I], { q: "¿Qué opina el autor de las medidas como la tasa o la entrada a Venecia?", options: ["Que, aunque no gusten a todos, son positivas", "Que son injustas para los empresarios", "Que no sirven para nada"], why: "«Aunque estas medidas sean impopulares entre algunos empresarios, van en la buena dirección.»" }),
      rq("q4", [L], { q: "«Las tiendas de toda la vida» son…", options: ["los comercios tradicionales del barrio", "las tiendas abiertas todo el día", "las tiendas más caras"], why: "«de toda la vida» = di sempre, tradizionale." }),
    ],
  },
  {
    id: "un-idioma-muchas-voces",
    cefr: "C1",
    title: "Un idioma, muchas voces",
    subtitle: T("Saggio breve sulle varietà dello spagnolo: pronuncia, grammatica e lessico tra Spagna e America."),
    genre: "essay",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Voseo e uso di «ustedes» al posto di «vosotros»"), T("Pronomi atoni e leísmo"), T("Subordinate concessive e consecutive del registro saggistico")],
      comprehension: [T("Riconoscere le principali differenze tra varietà dello spagnolo"), T("Cogliere la tesi sulla norma policentrica")],
    },
    paragraphs: [
      {
        text: "Con cerca de quinientos millones de hablantes nativos, el español es una de las lenguas más extendidas del planeta, y sería ingenuo esperar que se hablara igual en Madrid que en Buenos Aires, Ciudad de México o Bogotá. Lo sorprendente, más bien, es lo poco que se han alejado unas variedades de otras: un uruguayo y un andaluz se entienden sin esfuerzo, aunque cada uno note enseguida que el otro «habla distinto».",
        translation: T("Con circa cinquecento milioni di parlanti nativi, lo spagnolo è una delle lingue più diffuse del pianeta, e sarebbe ingenuo aspettarsi che lo si parlasse allo stesso modo a Madrid, a Buenos Aires, a Città del Messico o a Bogotá. Ciò che sorprende, semmai, è quanto poco le varietà si siano allontanate l'una dall'altra: un uruguaiano e un andaluso si capiscono senza fatica, anche se ciascuno nota subito che l'altro «parla diverso»."),
      },
      {
        text: "Las diferencias más evidentes son fonéticas. En casi toda América, en Canarias y en buena parte de Andalucía se practica el seseo: «casa» y «caza» suenan igual. En el Río de la Plata, la «ll» y la «y» se pronuncian con un sonido parecido a la «sh» inglesa, de modo que «yo me llamo» resulta inconfundible.",
        translation: T("Le differenze più evidenti sono fonetiche. In quasi tutta l'America, nelle Canarie e in buona parte dell'Andalusia si pratica il seseo: «casa» e «caza» suonano uguali. Nel Río de la Plata, la «ll» e la «y» si pronunciano con un suono simile alla «sh» inglese, cosicché «yo me llamo» risulta inconfondibile."),
      },
      {
        text: "La gramática también varía. En América no se usa «vosotros»: «ustedes» sirve tanto para el trato formal como para el informal. En Argentina, Uruguay y buena parte de Centroamérica, además, el «tú» cede su lugar al «vos», con formas verbales propias: «vos tenés», «vos sabés». Y en el centro de España es frecuente el leísmo, que una parte de los hablantes americanos percibe como peninsular: «a Juan le vi ayer».",
        translation: T("Anche la grammatica varia. In America non si usa «vosotros»: «ustedes» serve sia per il trattamento formale sia per quello informale. In Argentina, in Uruguay e in buona parte dell'America centrale, inoltre, il «tú» lascia il posto al «vos», con forme verbali proprie: «vos tenés», «vos sabés». E nel centro della Spagna è frequente il leísmo, che una parte dei parlanti americani percepisce come peninsulare: «a Juan le vi ayer»."),
      },
      {
        text: "Es en el léxico, sin embargo, donde acechan las sorpresas: el «ordenador» español es «computadora» en América, conducir se convierte en manejar, y un verbo tan inocente en Madrid como «coger» resulta malsonante en varios países americanos. Por ello, desde hace décadas, la Real Academia Española trabaja junto con las demás academias de la lengua y reconoce una norma policéntrica: no existe un español «correcto» frente a otros «desviados», sino un idioma común con múltiples modelos de prestigio.",
        translation: T("È nel lessico, però, che si nascondono le sorprese: l'«ordenador» spagnolo è «computadora» in America, conducir diventa manejar, e un verbo innocente a Madrid come «coger» risulta volgare in vari paesi americani. Per questo, da decenni, la Real Academia Española lavora insieme alle altre accademie della lingua e riconosce una norma policentrica: non esiste uno spagnolo «corretto» contrapposto ad altri «devianti», ma una lingua comune con molteplici modelli di prestigio."),
      },
    ],
    glossary: [
      gloss(vocab("ingenuo", "ingenuo", "adjective", "ingenuo", { forms: [["femminile", "ingenua"]] })),
      gloss(vocab("alejarse", "alejarse", "verb", "allontanarsi", { forms: [["participio", "alejado"]], ant: ["acercarse"] }), "alejado"),
      gloss(vocab("el-seseo", "el seseo", "noun", "il seseo (pronuncia della «z» e della «c» davanti a e/i come «s»)", { gender: "m", register: "technical", family: ["sesear"] }), "seseo"),
      gloss(vocab("inconfundible", "inconfundible", "adjective", "inconfondibile")),
      gloss(vocab("el-trato", "el trato", "noun", "il trattamento, il modo di rivolgersi a qualcuno", { gender: "m", coll: ["el trato de usted", "tratar de tú"] }), "trato"),
      gloss(vocab("ceder", "ceder", "verb", "cedere", { coll: ["ceder su lugar a", "ceder el paso"] }), "cede"),
      gloss(vocab("vos", "vos", "pronoun", "tu (forma del voseo rioplatense e centroamericano)", { notes: "Si coniuga con forme proprie: vos tenés, vos sos, vos podés; imperativo: vení, decí." }), "vos"),
      gloss(vocab("el-leismo", "el leísmo", "noun", "il leísmo (uso di «le» come complemento oggetto maschile di persona)", { gender: "m", register: "technical" }), "leísmo"),
      gloss(vocab("acechar", "acechar", "verb", "appostarsi, stare in agguato", { register: "literary" }), "acechan"),
      gloss(vocab("malsonante", "malsonante", "adjective", "volgare, sconveniente", { syn: ["grosero", "vulgar"] })),
      gloss(vocab("policentrico", "policéntrico", "adjective", "policentrico", { register: "technical", forms: [["femminile", "policéntrica"]] }), "policéntrica"),
    ],
    notes: [
      { anchor: "sería ingenuo esperar que se hablara igual", kind: "grammar", note: T("Con il condizionale nella principale («sería»), la subordinata va al congiuntivo imperfetto («se hablara»): è la concordanza dei tempi.") },
      { anchor: "Lo sorprendente, más bien, es lo poco que se han alejado", kind: "grammar", note: T("«lo» + aggettivo («lo sorprendente») e «lo» + avverbio + «que» («lo poco que») sono costruzioni molto produttive per nominalizzare un'idea: «ciò che sorprende», «quanto poco».") },
      { anchor: "«vos tenés», «vos sabés»", kind: "grammar", note: T("Nel voseo rioplatense le forme del presente portano l'accento sull'ultima sillaba: tenés, sabés, podés. Il voseo è pienamente standard in Argentina e Uruguay, anche nella lingua colta.") },
      { anchor: "«a Juan le vi ayer»", kind: "grammar", note: T("Leísmo: «le» al posto di «lo» per un oggetto diretto maschile di persona. La RAE lo accetta per il maschile singolare di persona, ma la forma raccomandata resta «a Juan lo vi ayer».") },
      { anchor: "un verbo tan inocente en Madrid como «coger»", kind: "culture", note: T("In Spagna «coger» vale «prendere» (coger el autobús). In Messico, Argentina e altri paesi ha un significato sessuale volgare: lì si dice «tomar el autobús» o «agarrar».") },
    ],
    questions: [
      rq("q1", [G], { q: "¿Cuál es la tesis del texto?", options: ["El español tiene muchas variedades igualmente válidas dentro de una lengua común.", "El español de España es el modelo correcto que deberían seguir los demás países.", "Las variedades del español se han separado tanto que ya son lenguas distintas."], why: "«no existe un español “correcto” frente a otros “desviados”, sino un idioma común con múltiples modelos de prestigio»." }),
      rq("q2", [D], { q: "¿Qué forma de tratamiento se usa en América en lugar de «vosotros»?", options: ["«ustedes», tanto formal como informal", "«vos», solo en plural", "«usted», solo en contextos formales"], why: "«En América no se usa “vosotros”: “ustedes” sirve tanto para el trato formal como para el informal.»" }),
      rq("q3", [I], { q: "¿Por qué el autor dice que en el léxico «acechan las sorpresas»?", options: ["Porque una misma palabra puede ser neutra en un país y malsonante en otro", "Porque el léxico cambia cada año", "Porque las academias prohíben ciertas palabras"], why: "L'esempio di «coger» mostra come una parola innocente in Spagna possa risultare volgare in America." }),
      rq("q4", [L], { q: "Una norma «policéntrica» es una norma que…", options: ["tiene varios centros de referencia", "solo se aplica en la capital", "cambia según la clase social"], why: "«poli-» (molti) + «céntrico»: più modelli di riferimento, non uno solo." }),
    ],
  },
  {
    id: "niebla",
    cefr: "C2",
    title: "Niebla",
    subtitle: T("L'apertura della «nivola» di Unamuno: Augusto, la pioggia e l'ombrello."),
    genre: "literary",
    source: { kind: "public_domain", author: "Miguel de Unamuno", work: "Niebla", year: 1914 },
    objectives: {
      grammar: [T("Pronome enclitico arcaico con il passato remoto: «quedóse»"), T("Correlazioni «No era que… sino (era) que…»"), T("Participio con valore passivo e infinito nominalizzato: «antes de comida», «el tener que abrir»")],
      comprehension: [T("Cogliere l'ironia del narratore e il gioco di parole sul nome del personaggio"), T("Interpretare la riflessione filosofica a partire da un oggetto quotidiano")],
    },
    paragraphs: [
      {
        text: "Al aparecer Augusto a la puerta de su casa extendió el brazo derecho, con la mano palma abajo y abierta, y dirigiendo los ojos al cielo quedóse un momento parado en esta actitud estatuaria y augusta. No era que tomaba posesión del mundo exterior, sino era que observaba si llovía. Y al recibir en el dorso de la mano el frescor del lento orvallo frunció el entrecejo. Y no era tampoco que le molestase la llovizna, sino el tener que abrir el paraguas. ¡Estaba tan elegante, tan esbelto, plegado y dentro de su funda! Un paraguas cerrado es tan elegante como es feo un paraguas abierto.",
        translation: T("Comparendo sulla porta di casa, Augusto stese il braccio destro, con la mano aperta e il palmo rivolto in giù, e, volgendo gli occhi al cielo, rimase un momento fermo in quella posa statuaria e augusta. Non è che prendesse possesso del mondo esterno: osservava se pioveva. E nel ricevere sul dorso della mano la frescura della lenta pioggerella aggrottò le sopracciglia. E non è nemmeno che gli desse fastidio la pioggerella, ma il dover aprire l'ombrello. Era così elegante, così slanciato, piegato e dentro il suo fodero! Un ombrello chiuso è tanto elegante quanto è brutto un ombrello aperto."),
      },
      {
        text: "«Es una desgracia esto de tener que servirse uno de las cosas –pensó Augusto–; tener que usarlas. El uso estropea y hasta destruye toda belleza. La función más noble de los objetos es la de ser contemplados. ¡Qué bella es una naranja antes de comida! Esto cambiará en el cielo cuando todo nuestro oficio se reduzca, o más bien se ensanche, a contemplar a Dios y todas las cosas en Él. Aquí, en esta pobre vida, no nos cuidamos sino de servirnos de Dios; pretendemos abrirlo, como a un paraguas, para que nos proteja de toda suerte de males.»",
        translation: T("«È una disgrazia questo dover servirsi delle cose», pensò Augusto, «doverle usare. L'uso rovina e perfino distrugge ogni bellezza. La funzione più nobile degli oggetti è quella di essere contemplati. Com'è bella un'arancia prima di essere mangiata! Questo cambierà in cielo, quando tutto il nostro compito si ridurrà, o meglio si allargherà, a contemplare Dio e tutte le cose in Lui. Qui, in questa povera vita, non ci preoccupiamo che di servirci di Dio; pretendiamo di aprirlo, come un ombrello, perché ci protegga da ogni sorta di mali.»"),
      },
    ],
    glossary: [
      gloss(vocab("quedarse-parado", "quedarse parado", "phrase", "rimanere fermo, immobile", { notes: "Nel testo, con l'enclitico arcaico: «quedóse … parado» = se quedó parado." }), "parado"),
      gloss(vocab("augusto", "augusto", "adjective", "augusto, solenne", { register: "literary", notes: "Gioco di parole con il nome del protagonista, Augusto Pérez: la posa è «augusta», cioè solenne, ma il gesto è banalissimo." }), "augusta"),
      gloss(vocab("el-dorso", "el dorso", "noun", "il dorso", { gender: "m" }), "dorso"),
      gloss(vocab("el-orvallo", "el orvallo", "noun", "la pioggerella fine", { gender: "m", register: "literary", notes: "Parola di origine asturiana e leonese; sinonimo di «llovizna», usato subito dopo nel testo." }), "orvallo"),
      gloss(vocab("fruncir-el-entrecejo", "fruncir el entrecejo", "phrase", "aggrottare le sopracciglia", { syn: ["fruncir el ceño"] }), "frunció el entrecejo"),
      gloss(vocab("la-llovizna", "la llovizna", "noun", "la pioggerella", { gender: "f", family: ["llover", "lloviznar"] }), "llovizna"),
      gloss(vocab("el-paraguas", "el paraguas", "noun", "l'ombrello", { gender: "m", notes: "Invariabile: el paraguas / los paraguas. Composto di «para» (da parar, fermare) + «aguas»." }), "paraguas"),
      gloss(vocab("esbelto", "esbelto", "adjective", "slanciato, snello")),
      gloss(vocab("la-funda", "la funda", "noun", "il fodero, la custodia", { gender: "f" }), "funda"),
      gloss(vocab("estropear", "estropear", "verb", "rovinare, guastare", { syn: ["dañar", "arruinar"] }), "estropea"),
      gloss(vocab("ensancharse", "ensancharse", "verb", "allargarsi, ampliarsi", { family: ["ancho"] }), "ensanche"),
      gloss(vocab("toda-suerte-de", "toda suerte de", "phrase", "ogni sorta di", { register: "literary", syn: ["toda clase de"] })),
    ],
    notes: [
      { anchor: "quedóse un momento parado en esta actitud estatuaria y augusta", kind: "grammar", note: T("«quedóse» = se quedó. Il pronome attaccato al verbo coniugato (enclisi) era ancora comune nella prosa letteraria dell'inizio del Novecento; oggi suona arcaico.") },
      { anchor: "No era que tomaba posesión del mundo exterior, sino era que observaba si llovía.", kind: "style", note: T("Il narratore smonta subito la solennità della scena: il gesto da statua non è una presa di possesso del mondo, ma un banale controllo della pioggia. L'ironia è il tono di tutto il romanzo.") },
      { anchor: "sino el tener que abrir el paraguas", kind: "grammar", note: T("L'infinito sostantivato con l'articolo («el tener que…») funziona come un nome: «il dover aprire».") },
      { anchor: "¡Qué bella es una naranja antes de comida!", kind: "grammar", note: T("«antes de comida» = prima di essere mangiata: il participio «comida» ha valore passivo. Oggi si direbbe «antes de comerla».") },
      { anchor: "pretendemos abrirlo, como a un paraguas", kind: "style", note: T("La similitudine finale porta la riflessione di Augusto dall'ombrello a Dio: anche la religione, dice, viene «usata» come un oggetto utile invece che contemplata. È uno dei temi esistenziali di Unamuno.") },
    ],
    questions: [
      rq("q1", [G], { q: "¿Qué hace Augusto en la escena inicial?", options: ["Sale de casa, comprueba si llueve y reflexiona sobre el uso de las cosas.", "Contempla el paisaje desde la ventana de su habitación.", "Busca su paraguas, que ha perdido."], why: "Extiende la mano para «observar si llovía» y luego piensa en el paraguas y en el uso de los objetos." }),
      rq("q2", [D], { q: "¿Qué es lo que realmente molesta a Augusto?", options: ["Tener que abrir el paraguas", "La lluvia en la mano", "Que la gente lo mire en la puerta"], why: "«no era tampoco que le molestase la llovizna, sino el tener que abrir el paraguas»." }),
      rq("q3", [I], { q: "¿Qué efecto produce la expresión «actitud estatuaria y augusta»?", options: ["Ironía: describe con solemnidad un gesto trivial y juega con el nombre del personaje", "Admiración sincera del narrador por la elegancia de Augusto", "Una descripción realista de una estatua de la calle"], why: "Inmediatamente después el narrador aclara que solo «observaba si llovía»; «augusta» remite a Augusto." }),
      rq("q4", [I], { q: "¿Qué critica Augusto en la última frase?", options: ["Que los hombres no contemplen a Dios, sino que lo usen para protegerse, como un paraguas", "Que la Iglesia prohíba los paraguas", "Que la gente no sepa abrir bien los paraguas"], why: "«no nos cuidamos sino de servirnos de Dios; pretendemos abrirlo, como a un paraguas, para que nos proteja…»" }),
    ],
  },
];
