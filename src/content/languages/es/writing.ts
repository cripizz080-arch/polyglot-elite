/**
 * Writing Lab — Spanish. Two tasks per level, A1 to C2, each with a model answer written for the
 * course (shown only after the learner submits). Genres follow the progression of CEFR-based exams:
 * notes and short messages, informal emails, formal letters, reviews, summaries, essays, reports.
 */
import type { WritingTaskDef } from "@/content/types";

const p = (text: string, it: string) => ({ text, translation: { it } });

export const esWritingTasks: WritingTaskDef[] = [
  {
    id: "nota-companero",
    cefr: "A1",
    genre: "message",
    title: { it: "Un biglietto per il coinquilino" },
    prompt:
      "Vives en un piso con un compañero, Javier. Hoy sales temprano y no lo ves. Escríbele una nota: dile dónde estás, a qué hora vuelves y qué tiene que comprar para la cena.",
    promptTranslation: {
      it: "Vivi in un appartamento con un coinquilino, Javier. Oggi esci presto e non lo vedi. Scrivigli un biglietto: digli dove sei, a che ora torni e che cosa deve comprare per la cena.",
    },
    points: ["dónde estás", "a qué hora vuelves", "qué tiene que comprar para la cena"],
    register: "informal",
    words: { min: 20, max: 50 },
    minutes: 10,
    focus: [{ it: "Presente di estar, ser e volver" }, { it: "L'ora: «a las siete»" }, { it: "Tener que + infinito" }],
    usefulLanguage: [p("Estoy en…", "Sono a / in…"), p("Vuelvo a las…", "Torno alle…"), p("¿Puedes comprar…?", "Puoi comprare…?"), p("Tienes que…", "Devi…"), p("¡Hasta luego!", "A dopo!")],
    acceptWords: ["Javier"],
    modelAnswer:
      "¡Hola, Javier! Estoy en la universidad toda la mañana y por la tarde trabajo en la biblioteca. Vuelvo a las siete. ¿Puedes comprar pan, tomates y dos botellas de agua para la cena? Yo cocino. ¡Gracias! Hasta luego, Marta",
  },
  {
    id: "presentacion-intercambio",
    cefr: "A1",
    genre: "paragraph",
    title: { it: "Presentati per uno scambio linguistico" },
    prompt:
      "Quieres hacer un intercambio de idiomas con una persona de Valencia. Escribe un texto para presentarte: tu nombre, tu edad, dónde vives, qué haces y qué te gusta hacer en tu tiempo libre.",
    promptTranslation: {
      it: "Vuoi fare uno scambio linguistico con una persona di Valencia. Scrivi un testo per presentarti: nome, età, dove vivi, che cosa fai e che cosa ti piace fare nel tempo libero.",
    },
    points: ["tu nombre y tu edad", "dónde vives", "tu trabajo o tus estudios", "tus aficiones"],
    register: "neutral",
    words: { min: 30, max: 60 },
    minutes: 15,
    focus: [{ it: "Tener per l'età" }, { it: "Me gusta / me gustan + infinito o nome" }, { it: "Presente regolare dei verbi in -ar, -er, -ir" }],
    usefulLanguage: [p("Me llamo… y tengo … años.", "Mi chiamo… e ho … anni."), p("Vivo en…", "Vivo a…"), p("Soy estudiante de…", "Studio…"), p("Trabajo como…", "Lavoro come…"), p("En mi tiempo libre me gusta…", "Nel tempo libero mi piace…")],
    acceptWords: ["Valencia"],
    modelAnswer:
      "Hola, me llamo Luca y tengo veinticuatro años. Soy italiano y vivo en Bolonia, una ciudad del norte de Italia. Soy estudiante de Arquitectura y trabajo los sábados en una cafetería. En mi tiempo libre me gusta leer, cocinar y nadar. También me gustan mucho las películas españolas. ¿Y tú?",
  },
  {
    id: "correo-vacaciones",
    cefr: "A2",
    genre: "email",
    title: { it: "Un'email sulle vacanze" },
    prompt:
      "Acabas de volver de unas vacaciones. Escribe un correo a tu amiga Lucía: cuéntale adónde fuiste, con quién, qué hiciste y qué fue lo que más te gustó.",
    promptTranslation: {
      it: "Sei appena tornato/a dalle vacanze. Scrivi un'email alla tua amica Lucía: raccontale dove sei andato/a, con chi, che cosa hai fatto e che cosa ti è piaciuto di più.",
    },
    points: ["adónde fuiste y con quién", "qué hiciste", "qué te gustó más", "un saludo y una pregunta a Lucía"],
    register: "informal",
    words: { min: 60, max: 100 },
    minutes: 20,
    focus: [{ it: "Pretérito indefinido regolare e irregolare (fui, hice, estuve)" }, { it: "Lo que más me gustó fue…" }, { it: "Struttura di un'email informale" }],
    usefulLanguage: [p("Querida Lucía:", "Cara Lucía,"), p("La semana pasada fui a…", "La settimana scorsa sono andato/a a…"), p("Lo que más me gustó fue…", "Quello che mi è piaciuto di più è stato…"), p("¿Y tú qué tal?", "E tu come stai?"), p("Un abrazo,", "Un abbraccio,")],
    acceptWords: ["Lucía"],
    modelAnswer:
      "Querida Lucía: ¿Qué tal estás? Yo acabo de volver de Andalucía. Fui con mi hermana y estuvimos diez días allí. Primero visitamos Sevilla: vimos la catedral, paseamos por el barrio de Santa Cruz y una noche fuimos a un espectáculo de flamenco. Después alquilamos un coche y fuimos a Cádiz, donde nos bañamos en el mar todos los días. Lo que más me gustó fue la comida: ¡comí pescado frito todos los días! ¿Y tú? ¿Qué hiciste este verano? Un abrazo, Giulia",
  },
  {
    id: "cambiar-cita",
    cefr: "A2",
    genre: "message",
    title: { it: "Spostare un appuntamento" },
    prompt:
      "Tienes una clase de guitarra el jueves a las seis con tu profesor, Andrés, pero no puedes ir. Escríbele un mensaje: explica por qué no puedes ir, pide perdón y propón otro día y otra hora.",
    promptTranslation: {
      it: "Hai lezione di chitarra giovedì alle sei con il tuo insegnante, Andrés, ma non puoi andare. Scrivigli un messaggio: spiega perché non puoi, scusati e proponi un altro giorno e un altro orario.",
    },
    points: ["por qué no puedes ir", "una disculpa", "otro día y otra hora"],
    register: "neutral",
    words: { min: 40, max: 80 },
    minutes: 15,
    focus: [{ it: "Poder + infinito" }, { it: "Porque e es que per giustificarsi" }, { it: "Proporre: ¿Le / te va bien…?" }],
    usefulLanguage: [p("Lo siento mucho, pero…", "Mi dispiace molto, ma…"), p("Es que tengo que…", "Il fatto è che devo…"), p("¿Le va bien el…?", "Le va bene il…? (formale)"), p("¿Podemos cambiar la clase al…?", "Possiamo spostare la lezione a…?")],
    acceptWords: ["Andrés"],
    modelAnswer:
      "Hola, Andrés: Lo siento mucho, pero el jueves no puedo ir a la clase de guitarra. Es que tengo que trabajar hasta las ocho porque una compañera está enferma. ¿Podemos cambiar la clase al viernes a la misma hora? Si no le va bien, también puedo el sábado por la mañana. Muchas gracias y perdone las molestias. Un saludo, Pietro",
  },
  {
    id: "reclamacion-hotel",
    cefr: "B1",
    genre: "formal_letter",
    title: { it: "Un reclamo a un hotel" },
    prompt:
      "Pasaste un fin de semana en el Hotel Mirador de Santander y tuviste varios problemas. Escribe un correo formal al director del hotel: explica qué pasó, cómo te sentiste y qué solución esperas.",
    promptTranslation: {
      it: "Hai passato un fine settimana all'Hotel Mirador di Santander e hai avuto diversi problemi. Scrivi un'email formale al direttore: spiega che cosa è successo, come ti sei sentito/a e quale soluzione ti aspetti.",
    },
    points: ["cuándo estuviste y por qué escribes", "al menos dos problemas concretos", "cómo te sentiste", "qué solución pides"],
    register: "formal",
    words: { min: 100, max: 150 },
    minutes: 30,
    focus: [{ it: "Contrasto tra pretérito indefinido e imperfecto" }, { it: "Formule della lettera formale e trattamento di usted" }, { it: "Chiedere con il condizionale: me gustaría, le agradecería" }],
    usefulLanguage: [
      p("Estimado señor director:", "Gentile direttore,"),
      p("Me pongo en contacto con usted para…", "Le scrivo per…"),
      p("Para empezar,… Además,…", "Innanzitutto,… Inoltre,…"),
      p("Le agradecería que…", "Le sarei grato/a se… (+ congiuntivo)"),
      p("Quedo a la espera de su respuesta.", "Resto in attesa di una Sua risposta."),
      p("Atentamente,", "Distinti saluti,"),
    ],
    acceptWords: ["Mirador", "Santander"],
    modelAnswer:
      "Estimado señor director: Me pongo en contacto con usted para expresar mi descontento con mi estancia en su hotel del 14 al 16 de mayo. Reservé una habitación doble con vistas al mar, pero me dieron una habitación interior muy oscura. Cuando lo comenté en recepción, me dijeron que el hotel estaba completo. Además, el aire acondicionado no funcionaba y por la noche hacía mucho calor, así que apenas pude dormir. Me sentí decepcionado, porque había elegido su hotel por las buenas opiniones de otros clientes y pagué un precio bastante alto. Por todo ello, le agradecería que me devolvieran la diferencia entre la habitación que reservé y la que me dieron. Quedo a la espera de su respuesta. Atentamente, Marco Bellini",
  },
  {
    id: "ciudad-o-campo",
    cefr: "B1",
    genre: "argumentative",
    title: { it: "Città o campagna? Un post per un blog" },
    prompt:
      "Un blog de estudiantes pregunta a sus lectores: «¿Es mejor vivir en la ciudad o en el campo?». Escribe tu opinión: da al menos dos argumentos, pon ejemplos de tu experiencia y termina con una conclusión.",
    promptTranslation: {
      it: "Un blog di studenti chiede ai lettori: «È meglio vivere in città o in campagna?». Scrivi la tua opinione: almeno due argomenti, esempi tratti dalla tua esperienza e una conclusione.",
    },
    points: ["tu opinión al principio", "dos argumentos", "un ejemplo personal", "una conclusión"],
    register: "neutral",
    words: { min: 120, max: 170 },
    minutes: 30,
    focus: [{ it: "Esprimere l'opinione: creo que / no creo que + congiuntivo" }, { it: "Connettivi: por un lado, por otro lado, además, sin embargo" }, { it: "Paragoni: más… que, tan… como" }],
    usefulLanguage: [
      p("En mi opinión,…", "Secondo me,…"),
      p("Por un lado,… por otro lado,…", "Da un lato,… dall'altro,…"),
      p("No creo que sea…", "Non credo che sia…"),
      p("Por ejemplo, cuando yo…", "Per esempio, quando io…"),
      p("En conclusión,…", "In conclusione,…"),
    ],
    modelAnswer:
      "En mi opinión, para una persona joven es mejor vivir en la ciudad, aunque el campo tiene ventajas importantes. Por un lado, en la ciudad hay más oportunidades: universidades, trabajos y actividades culturales. Por ejemplo, cuando me mudé a Milán para estudiar, empecé a ir al teatro y conocí a gente de muchos países. En mi pueblo eso era imposible. Por otro lado, la vida en la ciudad es más cara y más estresante. El tráfico y el ruido cansan, y los pisos son pequeños. Sin embargo, no creo que el campo sea la solución para todos: sin coche es difícil moverse y muchos jóvenes se aburren. En conclusión, la ciudad es mejor mientras estudias o empiezas a trabajar. Tal vez dentro de unos años, con una familia, prefiera una casa tranquila en el campo.",
  },
  {
    id: "carta-ayuntamiento",
    cefr: "B2",
    genre: "formal_letter",
    title: { it: "Una proposta al comune" },
    prompt:
      "El ayuntamiento de tu ciudad ha pedido ideas a los vecinos para mejorar la vida en el barrio. Escribe una carta formal: describe un problema concreto del barrio, propón una solución, explica sus ventajas y responde a una posible objeción.",
    promptTranslation: {
      it: "Il comune della tua città ha chiesto idee ai cittadini per migliorare la vita nel quartiere. Scrivi una lettera formale: descrivi un problema concreto, proponi una soluzione, spiegane i vantaggi e rispondi a una possibile obiezione.",
    },
    points: ["el problema y a quién afecta", "una propuesta concreta", "las ventajas", "una objeción posible y tu respuesta", "una despedida formal"],
    register: "formal",
    words: { min: 150, max: 220 },
    minutes: 40,
    focus: [{ it: "Congiuntivo dopo espressioni di necessità e finalità: es necesario que, para que" }, { it: "Strutture concessive: aunque + indicativo / congiuntivo" }, { it: "Registro formale e impersonale" }],
    usefulLanguage: [
      p("Me dirijo a ustedes con motivo de…", "Mi rivolgo a voi in merito a…"),
      p("Sería conveniente que…", "Sarebbe opportuno che… (+ congiuntivo)"),
      p("De este modo,…", "In questo modo,…"),
      p("Es cierto que…; no obstante,…", "È vero che…; tuttavia,…"),
      p("Sin otro particular, les saluda atentamente,", "Cordiali saluti,"),
    ],
    acceptWords: ["Rossi"],
    modelAnswer:
      "Estimados señores: Me dirijo a ustedes con motivo de la consulta abierta a los vecinos del barrio de San Antonio. Quisiera señalar un problema que afecta sobre todo a familias y personas mayores: la falta de zonas verdes y de sombra. En verano, la plaza principal es un espacio de cemento donde es imposible estar antes de las ocho de la tarde. Por ello, propongo que se transforme el aparcamiento situado junto al mercado en un pequeño parque con árboles, bancos y fuentes. Sería conveniente, además, que los niños del colegio cercano participaran en el diseño, para que sientan el espacio como propio. De este modo, el barrio ganaría un lugar de encuentro, la temperatura bajaría en los meses más calurosos y los comercios cercanos tendrían más clientes. Es cierto que algunos vecinos perderían plazas de aparcamiento; no obstante, el aparcamiento público de la calle Mayor rara vez está lleno y podría ofrecer un precio reducido a los residentes. Confío en que tengan en cuenta esta propuesta. Sin otro particular, les saluda atentamente, Chiara Rossi",
  },
  {
    id: "resena-pelicula",
    cefr: "B2",
    genre: "review",
    title: { it: "Una recensione per una rivista" },
    prompt:
      "Una revista cultural busca reseñas de lectores. Escribe una reseña de una película o de un libro que te haya impresionado: presenta la obra sin contar el final, valora sus puntos fuertes y débiles y di a quién se la recomendarías.",
    promptTranslation: {
      it: "Una rivista culturale cerca recensioni dei lettori. Scrivi la recensione di un film o di un libro che ti ha colpito: presentalo senza svelare il finale, valutane punti di forza e debolezze e di' a chi lo consiglieresti.",
    },
    points: ["presentación de la obra y del argumento sin el final", "puntos fuertes", "puntos débiles", "a quién la recomiendas"],
    register: "neutral",
    words: { min: 150, max: 220 },
    minutes: 40,
    focus: [{ it: "Lessico della valutazione: logra, resulta, peca de" }, { it: "Relative con preposizione: en la que, con quien" }, { it: "Consigliare: se la recomendaría a quien…" }],
    usefulLanguage: [
      p("La película narra la historia de…", "Il film racconta la storia di…"),
      p("Lo que más destaca es…", "Ciò che spicca di più è…"),
      p("Sin embargo, peca de…", "Tuttavia, pecca di…"),
      p("Se la recomendaría a quien…", "La consiglierei a chi… (+ congiuntivo)"),
    ],
    acceptWords: ["Cuarón", "Roma", "Cleo", "Yalitza"],
    modelAnswer:
      "«Roma», de Alfonso Cuarón, narra un año en la vida de Cleo, una joven indígena que trabaja como empleada doméstica para una familia de clase media en la Ciudad de México de los años setenta. Mientras la familia atraviesa una crisis, Cleo se enfrenta a un problema personal que cambiará su vida. Lo que más destaca es la fotografía en blanco y negro: cada plano parece un cuadro, y los largos movimientos de cámara nos obligan a observar con calma los detalles de la casa y de la calle. También resulta admirable la interpretación de Yalitza Aparicio, que transmite muchísimo con muy pocas palabras. La película logra, además, mostrar las diferencias sociales sin discursos, solo a través de la vida cotidiana. Sin embargo, peca de cierta lentitud en la primera hora, y algunos espectadores pueden perder el interés antes de que la historia se vuelva intensa. Se la recomendaría a quien disfrute del cine contemplativo y tenga paciencia; quien busque acción, en cambio, probablemente se aburrirá.",
  },
  {
    id: "resumen-siesta",
    cefr: "C1",
    genre: "summary",
    title: { it: "Riassunto di un articolo" },
    prompt:
      "Lee el siguiente artículo y escribe un resumen para un boletín universitario. Recoge las ideas principales con tus propias palabras, sin copiar frases del texto y sin añadir tu opinión.",
    promptTranslation: {
      it: "Leggi l'articolo e scrivine un riassunto per un notiziario universitario. Riporta le idee principali con parole tue, senza copiare frasi del testo e senza aggiungere la tua opinione.",
    },
    sourceText:
      "La siesta, ese hábito que durante décadas se asoció en el extranjero con la imagen de una España perezosa, vive hoy una curiosa rehabilitación. Diversos estudios sobre el sueño han mostrado que una cabezada breve, de entre diez y treinta minutos, mejora la atención, la memoria a corto plazo y el estado de ánimo durante el resto de la tarde. Algunas empresas tecnológicas de Estados Unidos y Japón han instalado incluso salas de descanso para que sus empleados puedan dormir unos minutos después de comer. Paradójicamente, en España la siesta es cada vez menos habitual. Las encuestas indican que menos de una quinta parte de la población la duerme con regularidad, sobre todo por los horarios laborales y por los largos desplazamientos en las grandes ciudades. Los especialistas advierten, además, de que no todas las siestas son iguales: dormir más de cuarenta y cinco minutos puede provocar una sensación de aturdimiento y dificultar el sueño nocturno. La clave, concluyen, no está en recuperar una tradición por nostalgia, sino en adaptar el descanso a las necesidades de cada persona y a la organización de su jornada.",
    points: ["la nueva valoración científica de la siesta y sus efectos", "su adopción por empresas extranjeras", "la paradoja de su declive en España y sus causas", "la duración adecuada y la conclusión de los expertos"],
    register: "academic",
    words: { min: 90, max: 140 },
    minutes: 35,
    focus: [{ it: "Riformulare senza copiare: nominalizzazioni e sinonimi" }, { it: "Verbi per riferire: señala, sostiene, advierte" }, { it: "Coesione: connettivi di contrasto e conseguenza" }],
    usefulLanguage: [
      p("El artículo aborda…", "L'articolo affronta…"),
      p("Según los estudios citados,…", "Secondo gli studi citati,…"),
      p("Paradójicamente,…", "Paradossalmente,…"),
      p("Los expertos advierten de que…", "Gli esperti avvertono che…"),
      p("En definitiva,…", "In definitiva,…"),
    ],
    modelAnswer:
      "El artículo aborda la revalorización de la siesta, una costumbre asociada durante mucho tiempo a un estereotipo negativo sobre España. Según varias investigaciones, un descanso corto después de comer favorece la concentración, la memoria inmediata y el humor, hasta el punto de que algunas compañías estadounidenses y japonesas ofrecen espacios para dormir a su plantilla. Paradójicamente, en España esta práctica está en retroceso: menos del veinte por ciento de los ciudadanos la mantiene, debido a la jornada laboral y al tiempo que se pierde en los trayectos urbanos. Los expertos advierten, no obstante, de que una siesta demasiado larga resulta contraproducente, ya que produce aturdimiento y altera el sueño nocturno. En definitiva, lo importante no es recuperar la tradición, sino ajustar el descanso a cada persona y a su horario.",
  },
  {
    id: "ensayo-teletrabajo",
    cefr: "C1",
    genre: "essay",
    title: { it: "Saggio: il lavoro da remoto" },
    prompt:
      "Escribe un ensayo para una revista universitaria con el título «El teletrabajo: ¿libertad o aislamiento?». Analiza las ventajas y los riesgos del trabajo a distancia para las personas y para la sociedad, y defiende una postura argumentada.",
    promptTranslation: {
      it: "Scrivi un saggio per una rivista universitaria dal titolo «Il telelavoro: libertà o isolamento?». Analizza vantaggi e rischi del lavoro a distanza per le persone e per la società e difendi una posizione argomentata.",
    },
    points: ["introducción que plantee el debate", "ventajas para las personas y la sociedad", "riesgos y límites", "postura personal argumentada", "conclusión"],
    register: "academic",
    words: { min: 220, max: 300 },
    minutes: 50,
    focus: [{ it: "Organizzazione del saggio in paragrafi" }, { it: "Concessive e avversative: si bien, aun cuando, no es menos cierto que" }, { it: "Lessico astratto e nominalizzazione" }],
    usefulLanguage: [
      p("Cabe preguntarse si…", "Ci si può chiedere se…"),
      p("Si bien es cierto que…, no lo es menos que…", "Se è vero che…, non è meno vero che…"),
      p("Conviene distinguir entre… y…", "Conviene distinguere tra… e…"),
      p("A mi juicio,…", "A mio giudizio,…"),
      p("En suma,…", "In sintesi,…"),
    ],
    modelAnswer:
      "Desde la pandemia, millones de personas trabajan total o parcialmente desde casa. Lo que empezó como una solución de emergencia se ha convertido en una forma estable de organizar el empleo, y cabe preguntarse si se trata de una conquista de libertad o de una nueva forma de aislamiento. Las ventajas son evidentes. El trabajador ahorra tiempo y dinero en desplazamientos, gestiona mejor su horario y puede conciliar con mayor facilidad la vida familiar. Para la sociedad, la reducción del tráfico implica menos contaminación, y la posibilidad de vivir lejos de las grandes ciudades podría devolver habitantes a zonas rurales que se están vaciando. Si bien es cierto que estas ventajas son reales, no lo es menos que el teletrabajo tiene costes menos visibles. La frontera entre el tiempo de trabajo y el tiempo personal se difumina, y muchos empleados acaban conectados a todas horas. Además, la oficina no es solo un lugar de producción: es también un espacio de aprendizaje informal y de relaciones. Los trabajadores jóvenes, en particular, pierden la oportunidad de observar a colegas con más experiencia. A mi juicio, el problema no es el teletrabajo en sí, sino su aplicación sin reglas. Un modelo híbrido, con días presenciales pensados para la colaboración y un derecho efectivo a la desconexión, permite aprovechar la libertad sin renunciar al vínculo con los demás. En suma, el trabajo a distancia no es intrínsecamente liberador ni alienante: su valor depende de cómo lo regulemos y de la cultura que construyamos a su alrededor.",
  },
  {
    id: "articulo-lengua-identidad",
    cefr: "C2",
    genre: "article",
    title: { it: "Articolo d'opinione: lingua e identità" },
    prompt:
      "Una revista de pensamiento prepara un número sobre las lenguas en un mundo globalizado. Escribe un artículo de opinión que responda a la pregunta «¿Perdemos algo cuando una lengua desaparece?». Combina argumentos, ejemplos y matices, con un estilo cuidado y personal.",
    promptTranslation: {
      it: "Una rivista di cultura prepara un numero sulle lingue nel mondo globalizzato. Scrivi un articolo d'opinione che risponda alla domanda «Perdiamo qualcosa quando una lingua scompare?». Unisci argomenti, esempi e sfumature, con uno stile curato e personale.",
    },
    points: ["un comienzo que capte la atención", "qué se pierde con una lengua (conocimiento, visión del mundo, identidad)", "una objeción seria y su discusión", "una conclusión con una idea propia"],
    register: "academic",
    words: { min: 260, max: 360 },
    minutes: 60,
    focus: [{ it: "Stile: varietà sintattica, ritmo e scelta lessicale precisa" }, { it: "Gestione delle sfumature: modalizzazione e concessione" }, { it: "Uso consapevole di metafore ed esempi" }],
    usefulLanguage: [
      p("No es casual que…", "Non è un caso che… (+ congiuntivo)"),
      p("Sería ingenuo pensar que…", "Sarebbe ingenuo pensare che…"),
      p("Ahora bien,…", "Ora,… / Tuttavia,…"),
      p("Lo que está en juego es…", "Ciò che è in gioco è…"),
      p("Quizá la pregunta no sea… sino…", "Forse la domanda non è… ma…"),
    ],
    modelAnswer:
      "Cada dos o tres meses, según los lingüistas, muere en algún lugar del planeta la última persona capaz de hablar una lengua con soltura. No hay funeral ni noticia en los periódicos: simplemente, una manera de nombrar el mundo deja de oírse. ¿Perdemos algo? La pregunta parece retórica, pero merece una respuesta menos sentimental de lo habitual. Lo primero que se pierde es conocimiento. Muchas lenguas minoritarias conservan clasificaciones precisas de plantas, vientos o corrientes marinas que ningún manual ha recogido, porque nadie las había necesitado fuera de ese valle o de esa costa. Con la lengua desaparece también una gramática, es decir, una forma de organizar la experiencia: hay idiomas que obligan a indicar cómo se sabe lo que se afirma, si se ha visto o solo se ha oído contar. No es casual que los hablantes de esas lenguas sean especialmente cuidadosos con la fuente de cada dato. Ahora bien, sería ingenuo pensar que toda desaparición es una tragedia impuesta desde fuera. Muchas familias abandonan la lengua de sus abuelos porque desean para sus hijos un idioma que abra puertas, y nadie tiene derecho a exigirles que sacrifiquen oportunidades para preservar un patrimonio que otros admiran desde lejos. La objeción es seria y no se resuelve con nostalgia. Lo que está en juego, en mi opinión, no es la conservación a toda costa, sino la posibilidad de elegir. Una comunidad que deja su lengua porque ha sido humillada por hablarla no pierde lo mismo que otra que la deja con conocimiento de causa. Escuelas bilingües, diccionarios, grabaciones y, sobre todo, prestigio social permiten que esa decisión sea libre. Quizá la pregunta no sea si perdemos algo cuando una lengua muere, sino si hemos hecho lo necesario para que su silencio no sea una condena. Lo primero es casi inevitable; lo segundo depende de nosotros.",
  },
  {
    id: "informe-encuesta",
    cefr: "C2",
    genre: "report",
    title: { it: "Relazione sui risultati di un'indagine" },
    prompt:
      "Trabajas en el área de cultura de un ayuntamiento. Una encuesta a 1.200 vecinos sobre la biblioteca municipal ha dado estos resultados: el 38 % la usa al menos una vez al mes; el 61 % de los menores de 30 años no la visita nunca; el motivo principal de los no usuarios es el horario (45 %); el 72 % de los usuarios valora positivamente al personal. Redacta un informe para el concejal: presenta los datos, interprétalos y formula recomendaciones justificadas.",
    promptTranslation: {
      it: "Lavori nell'assessorato alla cultura di un comune. Un'indagine su 1.200 cittadini sulla biblioteca comunale ha dato questi risultati: il 38% la usa almeno una volta al mese; il 61% degli under 30 non ci va mai; il motivo principale dei non utenti è l'orario (45%); il 72% degli utenti valuta positivamente il personale. Scrivi una relazione per l'assessore: presenta i dati, interpretali e formula raccomandazioni motivate.",
    },
    points: ["objetivo y método del informe", "presentación de los datos principales", "interpretación (sin afirmar más de lo que los datos permiten)", "al menos dos recomendaciones justificadas", "conclusión"],
    register: "formal",
    words: { min: 250, max: 340 },
    minutes: 60,
    focus: [{ it: "Registro amministrativo: impersonale, preciso, senza enfasi" }, { it: "Presentare e interpretare dati: porcentaje, cifra, tendencia" }, { it: "Modalizzare le conclusioni: cabe pensar, todo indica que, no permite afirmar" }],
    usefulLanguage: [
      p("El presente informe tiene por objeto…", "La presente relazione ha lo scopo di…"),
      p("Los datos ponen de manifiesto que…", "I dati mettono in evidenza che…"),
      p("Cabe señalar que…", "Va notato che…"),
      p("Los resultados no permiten afirmar que…", "I risultati non permettono di affermare che…"),
      p("Se recomienda…", "Si raccomanda di…"),
    ],
    modelAnswer:
      "El presente informe tiene por objeto analizar el uso de la biblioteca municipal y proponer medidas para mejorarlo, a partir de una encuesta realizada a 1.200 vecinos. Los datos ponen de manifiesto, en primer lugar, que la biblioteca cuenta con un núcleo estable de usuarios: el 38 % de los encuestados acude a ella al menos una vez al mes. La valoración de quienes la frecuentan es, además, claramente positiva, ya que el 72 % destaca la atención del personal. En segundo lugar, se observa una brecha generacional preocupante: el 61 % de los menores de treinta años no la visita nunca. Entre las personas que no la utilizan, el horario es el motivo más citado, con un 45 % de las respuestas. Cabe señalar que la encuesta no distingue los motivos por franjas de edad, por lo que los resultados no permiten afirmar que el horario explique por sí solo la ausencia de los jóvenes. Es razonable pensar, sin embargo, que el cierre a las ocho de la tarde coincide con el tiempo libre de estudiantes y trabajadores jóvenes. A la vista de estos datos, se recomienda, en primer lugar, ampliar el horario de tarde al menos dos días por semana y abrir los sábados por la tarde durante el periodo de exámenes, con carácter experimental y evaluando después la afluencia. En segundo lugar, se propone diseñar actividades dirigidas al público joven, como clubes de lectura, talleres de escritura o espacios de estudio en grupo, en colaboración con los institutos del municipio. Por último, convendría repetir la encuesta dentro de un año e incluir preguntas desglosadas por edad. En conclusión, la biblioteca dispone de un servicio bien valorado, pero no llega a una parte importante de la población. Las medidas propuestas tienen un coste moderado y permitirían comprobar con datos si la falta de usuarios jóvenes depende del horario o de la oferta.",
  },
];
