/**
 * Writing Lab — English. Two tasks per level, A1 to C2, each with a model answer written for the
 * course (shown only after the learner submits). The progression follows the task types of
 * CEFR-aligned exams: notes and short messages, informal emails, formal letters and complaints,
 * reviews and reports, summaries, essays and articles.
 */
import type { WritingTaskDef } from "@/content/types";

const p = (text: string, it: string) => ({ text, translation: { it } });

export const enWritingTasks: WritingTaskDef[] = [
  {
    id: "note-flatmate",
    cefr: "A1",
    genre: "message",
    title: { it: "Un biglietto per la coinquilina" },
    prompt:
      "You share a flat with Emma. You are going out and she is not at home. Write her a note: say where you are going, when you will be back and ask her to buy two things for dinner.",
    promptTranslation: {
      it: "Condividi un appartamento con Emma. Stai uscendo e lei non è a casa. Scrivile un biglietto: dille dove vai, quando torni e chiedile di comprare due cose per la cena.",
    },
    points: ["where you are going", "when you will be back", "two things to buy for dinner"],
    register: "informal",
    words: { min: 20, max: 50 },
    minutes: 10,
    focus: [{ it: "I'm going to… / I'll be back at…" }, { it: "Can you…? per chiedere un favore" }, { it: "L'ora: at six o'clock" }],
    usefulLanguage: [p("I'm at…", "Sono a / in…"), p("I'll be back at…", "Torno alle…"), p("Can you buy…?", "Puoi comprare…?"), p("Thanks!", "Grazie!"), p("See you later,", "A dopo,")],
    acceptWords: ["Emma"],
    modelAnswer:
      "Hi Emma! I'm at the gym with Sara and then we're going to the library. I'll be back at seven o'clock. Can you buy some bread and a bottle of milk for dinner, please? I'm cooking pasta tonight. Thanks! See you later, Marco",
  },
  {
    id: "profile-pen-friend",
    cefr: "A1",
    genre: "paragraph",
    title: { it: "Il tuo profilo per un sito di scambio linguistico" },
    prompt:
      "You want a pen friend in Canada. Write a short profile about yourself: your name and age, where you live, your job or studies, and what you like doing in your free time.",
    promptTranslation: {
      it: "Vuoi un amico di penna in Canada. Scrivi un breve profilo: nome ed età, dove vivi, lavoro o studi, e che cosa ti piace fare nel tempo libero.",
    },
    points: ["your name and age", "where you live", "your job or studies", "your free time"],
    register: "neutral",
    words: { min: 30, max: 60 },
    minutes: 15,
    focus: [{ it: "Il verbo be: I'm 24 (non «I have 24 years»)" }, { it: "Present simple: I live, I work, I study" }, { it: "like + -ing" }],
    usefulLanguage: [p("My name is… and I'm … years old.", "Mi chiamo… e ho … anni."), p("I live in…", "Vivo a…"), p("I'm a student of…", "Studio…"), p("I work as a…", "Lavoro come…"), p("In my free time I like…", "Nel tempo libero mi piace…")],
    acceptWords: ["Canada"],
    modelAnswer:
      "Hello! My name is Chiara and I'm twenty-three years old. I'm Italian and I live in Turin, a big city in the north of Italy. I'm a student of Engineering at the university. In my free time I like playing the piano, cooking and going to the mountains with my friends. I also love Canadian music!",
  },
  {
    id: "email-weekend",
    cefr: "A2",
    genre: "email",
    title: { it: "Un'email su un weekend fuori" },
    prompt:
      "Last weekend you went on a short trip. Write an email to your English friend Tom: say where you went and who with, what you did, what you liked best, and ask about his weekend.",
    promptTranslation: {
      it: "Lo scorso weekend hai fatto un breve viaggio. Scrivi un'email al tuo amico inglese Tom: dove sei andato/a e con chi, che cosa hai fatto, che cosa ti è piaciuto di più, e chiedigli del suo weekend.",
    },
    points: ["where you went and who with", "what you did", "what you liked best", "a question about Tom's weekend"],
    register: "informal",
    words: { min: 60, max: 100 },
    minutes: 20,
    focus: [{ it: "Past simple regolare e irregolare (went, saw, ate)" }, { it: "The best thing was…" }, { it: "Apertura e chiusura di un'email informale" }],
    usefulLanguage: [p("Hi Tom,", "Ciao Tom,"), p("Last weekend I went to…", "Lo scorso weekend sono andato/a a…"), p("The best thing was…", "La cosa più bella è stata…"), p("How was your weekend?", "Com'è andato il tuo weekend?"), p("Write soon!", "Scrivimi presto!")],
    acceptWords: ["Tom"],
    modelAnswer:
      "Hi Tom, How are you? Last weekend I went to Florence with my brother. We took the train on Saturday morning and stayed in a small hotel near the river. On Saturday we visited the Uffizi Gallery and in the evening we ate a huge steak in a typical restaurant. On Sunday we climbed to the top of the cathedral. The best thing was the view from up there: it was amazing! How was your weekend? Did you go to the football match? Write soon! Love, Anna",
  },
  {
    id: "invitation-reply",
    cefr: "A2",
    genre: "message",
    title: { it: "Rispondere a un invito" },
    prompt:
      "Your colleague Sarah has invited you to her birthday party on Saturday evening, but you can't go. Write her a message: thank her, say why you can't come, and suggest meeting another day.",
    promptTranslation: {
      it: "La tua collega Sarah ti ha invitato alla sua festa di compleanno sabato sera, ma non puoi andare. Scrivile un messaggio: ringraziala, spiega perché non puoi venire e proponi di vedervi un altro giorno.",
    },
    points: ["thank Sarah", "why you can't come", "another day to meet"],
    register: "informal",
    words: { min: 40, max: 80 },
    minutes: 15,
    focus: [{ it: "can't + infinito" }, { it: "Present continuous per i programmi: I'm visiting…" }, { it: "Proporre: How about…? / Why don't we…?" }],
    usefulLanguage: [p("Thanks for the invitation!", "Grazie dell'invito!"), p("I'm really sorry, but I can't come.", "Mi dispiace davvero, ma non posso venire."), p("I'm visiting my…", "Vado a trovare…"), p("How about next…?", "Che ne dici di… prossimo?"), p("Have a great party!", "Divertiti alla festa!")],
    acceptWords: ["Sarah"],
    modelAnswer:
      "Hi Sarah, thanks a lot for the invitation! I'm really sorry, but I can't come on Saturday. My parents are celebrating their wedding anniversary and I'm driving to Naples on Friday evening. I'm back on Monday. How about having lunch together on Tuesday? I know a nice Japanese restaurant near the office. Have a great party and happy birthday! Luca",
  },
  {
    id: "complaint-course",
    cefr: "B1",
    genre: "formal_letter",
    title: { it: "Reclamo per un corso di lingua" },
    prompt:
      "You attended a two-week English course in Brighton, but it was very different from the description on the school's website. Write a letter to the director: describe the problems and say what you expect the school to do.",
    promptTranslation: {
      it: "Hai frequentato un corso d'inglese di due settimane a Brighton, ma era molto diverso dalla descrizione sul sito della scuola. Scrivi una lettera al direttore: descrivi i problemi e di' che cosa ti aspetti che la scuola faccia.",
    },
    points: ["the course you attended", "at least two problems", "what the website promised", "what you expect the school to do"],
    register: "formal",
    words: { min: 100, max: 150 },
    minutes: 30,
    focus: [{ it: "Formule di apertura e chiusura formali" }, { it: "Past simple e past perfect per i fatti" }, { it: "Richieste formali: I would like / I expect" }],
    usefulLanguage: [p("Dear Sir or Madam,", "Gentili Signori,"), p("I am writing to complain about…", "Scrivo per presentare un reclamo riguardo a…"), p("According to your website,…", "Secondo il vostro sito,…"), p("I would be grateful if you could…", "Vi sarei grato/a se poteste…"), p("Yours faithfully,", "Distinti saluti,")],
    acceptWords: ["Brighton", "Ferri"],
    modelAnswer:
      "Dear Sir or Madam,\n\nI am writing to complain about the two-week General English course I attended at your school in Brighton from 3 to 14 June.\n\nAccording to your website, classes had a maximum of eight students and were taught by qualified native teachers. However, there were fifteen students in my class, and we had three different teachers in two weeks, so there was no continuity. In addition, the afternoon excursions, which were included in the price, were cancelled twice without any explanation.\n\nSince I paid a considerable amount of money for this course, I feel that I did not receive the service I had been promised. I would therefore be grateful if you could refund part of the fee.\n\nI look forward to hearing from you.\n\nYours faithfully,\nPaolo Ferri",
  },
  {
    id: "online-shopping-opinion",
    cefr: "B1",
    genre: "argumentative",
    title: { it: "Negozi o acquisti online?" },
    prompt:
      "Your English class magazine is asking readers: «Is it better to shop online or in real shops?» Write a short essay giving your opinion, with reasons and at least one example.",
    promptTranslation: {
      it: "La rivista della tua classe d'inglese chiede ai lettori: «È meglio comprare online o nei negozi?» Scrivi un breve testo con la tua opinione, motivazioni e almeno un esempio.",
    },
    points: ["your opinion", "advantages of one option", "disadvantages of the other", "an example", "a conclusion"],
    register: "neutral",
    words: { min: 120, max: 170 },
    minutes: 30,
    focus: [{ it: "Connettivi: however, on the other hand, for example" }, { it: "Comparativi: cheaper, more convenient" }, { it: "In my opinion / I think" }],
    usefulLanguage: [p("In my opinion,…", "Secondo me,…"), p("One advantage of… is that…", "Un vantaggio di… è che…"), p("On the other hand,…", "D'altra parte,…"), p("For example,…", "Per esempio,…"), p("To sum up,…", "In conclusione,…")],
    acceptWords: [],
    modelAnswer:
      "Nowadays more and more people buy everything online, but in my opinion real shops are still important.\n\nOf course, online shopping has some clear advantages. It is fast and convenient, and prices are often cheaper. You can compare different products in a few minutes without leaving your sofa.\n\nOn the other hand, when you buy online you cannot touch or try anything. For example, last month I ordered a pair of shoes from a website, but they were too small and I had to send them back twice. In a shop, I would have tried them on and solved the problem in five minutes. Moreover, local shops create jobs and make our streets more lively.\n\nTo sum up, I think online shopping is useful for simple things like books, but for clothes and shoes I prefer real shops.",
  },
  {
    id: "letter-council-park",
    cefr: "B2",
    genre: "formal_letter",
    title: { it: "Lettera al comune su un parco" },
    prompt:
      "Your town council plans to turn the only park in your neighbourhood into a car park. Write a letter to the council explaining why you oppose the plan and proposing an alternative solution.",
    promptTranslation: {
      it: "Il tuo comune vuole trasformare l'unico parco del quartiere in un parcheggio. Scrivi una lettera al comune spiegando perché sei contrario/a e proponendo una soluzione alternativa.",
    },
    points: ["the reason for writing", "why the park matters", "the problems the plan would cause", "an alternative solution", "a formal request"],
    register: "formal",
    words: { min: 150, max: 220 },
    minutes: 40,
    focus: [{ it: "Registro formale: niente contrazioni, lessico preciso" }, { it: "Argomentare con while / whereas / although" }, { it: "Condizionali per le conseguenze" }],
    usefulLanguage: [p("I am writing with regard to…", "Scrivo in merito a…"), p("I strongly believe that…", "Sono fermamente convinto/a che…"), p("This would inevitably lead to…", "Questo porterebbe inevitabilmente a…"), p("A more sensible solution would be to…", "Una soluzione più sensata sarebbe…"), p("I urge you to reconsider…", "Vi esorto a riconsiderare…")],
    acceptWords: [],
    modelAnswer:
      "Dear Councillors,\n\nI am writing with regard to the recent proposal to convert Elm Park into a car park, which I read about in the local newspaper.\n\nAlthough I understand that parking is a serious problem in our area, I strongly believe that this plan would do more harm than good. Elm Park is the only green space within walking distance for hundreds of families. It is where children play after school, where elderly residents meet, and where many of us exercise every morning. Replacing it with tarmac would not only remove these opportunities but also increase traffic and air pollution in streets that are already congested.\n\nA more sensible solution would be to build a multi-storey car park on the site of the disused factory in Mill Road, which has been empty for years. Alternatively, the council could improve the bus service, so that fewer residents need to drive into the centre at all.\n\nI urge you to reconsider the proposal and to consult local residents before taking a final decision.\n\nYours faithfully,\nElena Moretti",
  },
  {
    id: "review-book",
    cefr: "B2",
    genre: "review",
    title: { it: "Recensione di un libro" },
    prompt:
      "An international website for readers is looking for reviews of books that changed the way readers see the world. Write a review of a book you have read: briefly describe it, explain what makes it special and say who you would recommend it to.",
    promptTranslation: {
      it: "Un sito internazionale per lettori cerca recensioni di libri che hanno cambiato il modo di vedere il mondo. Scrivi la recensione di un libro che hai letto: descrivilo brevemente, spiega che cosa lo rende speciale e a chi lo consiglieresti.",
    },
    points: ["what the book is about", "what makes it special", "a weakness, if any", "who you would recommend it to"],
    register: "neutral",
    words: { min: 150, max: 220 },
    minutes: 40,
    focus: [{ it: "Lessico della recensione: plot, gripping, thought-provoking" }, { it: "Proposizioni relative non restrittive" }, { it: "Struttura: introduzione, valutazione, raccomandazione" }],
    usefulLanguage: [p("Set in…, the novel tells the story of…", "Ambientato a…, il romanzo racconta la storia di…"), p("What makes it special is…", "Ciò che lo rende speciale è…"), p("My only criticism is that…", "La mia unica critica è che…"), p("It is a thought-provoking read.", "È una lettura che fa riflettere."), p("I would recommend it to anyone who…", "Lo consiglierei a chiunque…")],
    acceptWords: ["Orwell", "Winston", "Oceania"],
    modelAnswer:
      "Few novels have shaped the way we talk about politics as much as George Orwell's Nineteen Eighty-Four. Published in 1949, it is set in Oceania, a state where the Party controls every aspect of life, from the news to people's private thoughts. The story follows Winston Smith, a civil servant who rewrites historical records and secretly begins to question the system.\n\nWhat makes the book special is not the plot, which is fairly simple, but the precision with which Orwell describes how power works. The idea of Newspeak, a language designed to make rebellious thoughts impossible, is particularly disturbing, because it shows that controlling words can mean controlling minds. Many expressions from the novel, such as «Big Brother», have become part of everyday English.\n\nMy only criticism is that the long extracts from a political essay in the second half slow the story down considerably.\n\nNevertheless, it is a thought-provoking read that feels surprisingly modern in the age of social media. I would recommend it to anyone who is interested in politics, language or simply in a gripping and unsettling story.",
  },
  {
    id: "summary-sleep",
    cefr: "C1",
    genre: "summary",
    title: { it: "Riassunto di un articolo sul sonno degli adolescenti" },
    prompt:
      "Read the text below and write a summary of its main argument for a school newsletter. Use your own words as far as possible and do not add your opinion.",
    promptTranslation: {
      it: "Leggi il testo qui sotto e scrivine un riassunto per il notiziario di una scuola. Usa il più possibile parole tue e non aggiungere la tua opinione.",
    },
    sourceText:
      "For decades, teenagers who struggled to get up in the morning were dismissed as lazy. Research in sleep science now tells a different story. During adolescence, the body releases melatonin, the hormone that signals it is time to sleep, roughly two hours later than in childhood or adulthood. As a result, most teenagers are biologically unable to fall asleep before eleven at night, yet many schools still start lessons at eight. The consequence is chronic sleep deprivation, which has been linked to poorer concentration, lower exam results, higher rates of anxiety and even an increased risk of road accidents among young drivers. Several school districts in the United States that moved their start times to half past eight or later have reported measurable improvements in attendance and grades. Critics point out that later start times create problems for parents' work schedules and for school transport. Supporters reply that these are logistical difficulties, whereas the damage caused by lack of sleep affects students' health and futures.",
    points: ["the biological cause", "the consequences of early starts", "the evidence from schools", "the objections and the reply"],
    register: "academic",
    words: { min: 90, max: 140 },
    minutes: 35,
    focus: [{ it: "Parafrasi: riformulare senza copiare" }, { it: "Reporting verbs: argue, claim, point out" }, { it: "Sintesi: selezionare l'essenziale" }],
    usefulLanguage: [p("The article argues that…", "L'articolo sostiene che…"), p("According to recent research,…", "Secondo ricerche recenti,…"), p("This in turn leads to…", "Questo a sua volta porta a…"), p("Opponents point out that…", "Gli oppositori fanno notare che…"), p("Supporters counter that…", "I sostenitori ribattono che…")],
    acceptWords: ["melatonin"],
    modelAnswer:
      "The article argues that teenagers' difficulty in waking up early is biological rather than a sign of laziness. Because the hormone that triggers sleep is released about two hours later during adolescence, young people cannot normally fall asleep before eleven, which clashes with early school timetables. The resulting lack of sleep harms concentration, academic performance and mental health, and even makes young drivers more likely to have accidents. Schools in the United States that introduced later start times have seen better attendance and results. Although opponents point out the practical problems for families and transport, supporters counter that these are minor compared with the effects on students' wellbeing.",
  },
  {
    id: "essay-ai-education",
    cefr: "C1",
    genre: "essay",
    title: { it: "Saggio: l'intelligenza artificiale a scuola" },
    prompt:
      "Write an essay for your tutor discussing whether students should be allowed to use artificial intelligence tools for their homework. Consider the arguments on both sides and reach a reasoned conclusion.",
    promptTranslation: {
      it: "Scrivi un saggio per il tuo tutor sulla questione se gli studenti debbano poter usare strumenti di intelligenza artificiale per i compiti. Considera gli argomenti di entrambe le parti e arriva a una conclusione motivata.",
    },
    points: ["an introduction that frames the issue", "arguments in favour", "arguments against", "a reasoned conclusion"],
    register: "academic",
    words: { min: 220, max: 300 },
    minutes: 50,
    focus: [{ it: "Hedging: arguably, to some extent, it could be argued" }, { it: "Inversione enfatica: Not only… but…" }, { it: "Coesione tra paragrafi" }],
    usefulLanguage: [p("It could be argued that…", "Si potrebbe sostenere che…"), p("Proponents of… maintain that…", "I fautori di… sostengono che…"), p("This is not to say that…", "Questo non significa che…"), p("A more nuanced approach would be…", "Un approccio più sfumato sarebbe…"), p("On balance,…", "Tutto considerato,…")],
    acceptWords: [],
    modelAnswer:
      "Few technologies have entered classrooms as quickly as artificial intelligence. Within a few years, tools that can write essays and solve equations in seconds have become freely available, forcing schools to decide whether their use for homework should be encouraged, tolerated or banned.\n\nProponents maintain that prohibition is both unrealistic and counterproductive. Students will use these tools at work, so school should teach them to do so critically: to check facts, to recognise invented sources and to improve a draft rather than accept it blindly. Moreover, an AI assistant can act as a patient tutor, explaining a difficult concept as many times as necessary, which is something few families can afford.\n\nOpponents, however, argue that homework exists precisely because the effort is the point. Not only does a student who outsources an essay learn nothing about writing, but they also lose the chance to discover what they actually think. There is also a question of fairness: teachers can no longer be sure whose work they are assessing.\n\nThis is not to say that a total ban is the answer. A more nuanced approach would be to distinguish between tasks. Practice that builds basic skills, such as drafting an argument, could be done in class without technology, while longer projects could explicitly include AI, provided students document how they used it and reflect on its limitations.\n\nOn balance, therefore, schools should neither forbid these tools nor allow them without rules. Their task is to teach students when using them helps learning and when it replaces it.",
  },
  {
    id: "article-english-lingua-franca",
    cefr: "C2",
    genre: "article",
    title: { it: "Articolo: di chi è l'inglese?" },
    prompt:
      "A cultural magazine has asked you to write an article entitled «Whose English is it anyway?», reflecting on what it means for English to be spoken by far more non-native than native speakers. Take a clear stance and support it.",
    promptTranslation: {
      it: "Una rivista culturale ti ha chiesto un articolo dal titolo «Di chi è l'inglese, in fondo?», una riflessione su che cosa significhi che l'inglese sia parlato da molti più non madrelingua che madrelingua. Prendi una posizione chiara e sostienila.",
    },
    points: ["an engaging opening", "the current situation of English", "the question of norms and ownership", "a clear personal stance", "a memorable conclusion"],
    register: "academic",
    words: { min: 260, max: 360 },
    minutes: 60,
    focus: [{ it: "Registro giornalistico colto: ironia misurata, domande retoriche" }, { it: "Strutture scisse: What matters is… / It is… that…" }, { it: "Varietà lessicale e precisione" }],
    usefulLanguage: [p("It is a curious paradox that…", "È un curioso paradosso che…"), p("What is at stake here is…", "Ciò che è in gioco qui è…"), p("Far from being…, it is…", "Lungi dall'essere…, è…"), p("One need only think of…", "Basta pensare a…"), p("In the final analysis,…", "In ultima analisi,…")],
    acceptWords: [],
    modelAnswer:
      "Whose English is it anyway?\n\nIt is a curious paradox that the language most closely associated with Britain and America is now, for the most part, spoken by people who are neither British nor American. For every native speaker of English there are at least three people who use it as a second or foreign language: engineers in Seoul, nurses in Manila, students in Milan negotiating a group project with classmates from Lagos and Lima.\n\nWhat is at stake here is not merely a question of numbers, but of authority. For generations, learners were taught to measure themselves against an idealised native speaker, usually an educated Londoner or a newsreader from the Midwest. Every deviation from that model was an error to be corrected. Yet when a Brazilian and a Finn successfully close a business deal in English, it seems odd to describe their conversation as a collection of mistakes. Their English has done exactly what language is for.\n\nFar from being a threat to the language, this diversity is arguably what keeps it alive. One need only think of the words that English has absorbed in the past few centuries, from «bungalow» to «tsunami», to see that its strength has always lain in its openness.\n\nThis does not mean that anything goes. Mutual intelligibility still requires shared conventions, and learners are right to want an accurate grammar and a clear pronunciation. But the goal should be to be understood by the widest possible range of speakers, not to sound like a particular one.\n\nIn the final analysis, English belongs to whoever uses it well. Native speakers may have inherited it, but the rest of the world has long since made it their own.",
  },
  {
    id: "report-library-survey",
    cefr: "C2",
    genre: "report",
    title: { it: "Rapporto su un sondaggio" },
    prompt:
      "Your local library carried out a survey of 400 users about its services. Write a report for the library committee summarising the main findings (use the information below) and making recommendations.\n\nFindings: 68% visit at least once a month; 74% want longer opening hours in the evening; 59% say the study rooms are too noisy; only 22% have used the e-book service, but 81% of those who have are satisfied; under-25s are the least frequent visitors.",
    promptTranslation: {
      it: "La biblioteca locale ha condotto un sondaggio tra 400 utenti sui suoi servizi. Scrivi un rapporto per il comitato della biblioteca che riassuma i risultati principali (usa i dati qui sopra) e formuli raccomandazioni.",
    },
    points: ["purpose of the report", "the main findings", "an interpretation of the data", "concrete recommendations"],
    register: "formal",
    words: { min: 250, max: 340 },
    minutes: 60,
    focus: [{ it: "Struttura del report con titoli" }, { it: "Lessico dei dati: the majority, just over a fifth" }, { it: "Passivo e forme impersonali" }],
    usefulLanguage: [p("The aim of this report is to…", "Lo scopo di questo rapporto è…"), p("The vast majority of respondents…", "La grande maggioranza degli intervistati…"), p("Just over a fifth…", "Poco più di un quinto…"), p("This suggests that…", "Questo fa pensare che…"), p("It is therefore recommended that…", "Si raccomanda pertanto di…")],
    acceptWords: [],
    modelAnswer:
      "Report on the library user survey\n\nIntroduction\nThe aim of this report is to summarise the results of the recent survey of 400 library users and to recommend improvements to the service.\n\nMain findings\nThe library is clearly valued: 68% of respondents visit at least once a month. However, two aspects of the service attracted widespread criticism. Almost three quarters of users would like the library to stay open later in the evening, and well over half consider the study rooms too noisy to work in.\n\nThe e-book service presents a mixed picture. Just over one in five respondents has used it, yet 81% of those users are satisfied. This suggests that the problem lies not in the quality of the service but in how little it is known. Finally, users under the age of twenty-five visit less often than any other group.\n\nRecommendations\nIn the light of these findings, it is recommended that the library extend its opening hours on at least three weekday evenings, beginning with a six-month trial so that demand can be measured. One of the study rooms should be designated a silent area, with clear signs and regular checks by staff.\n\nIt is also recommended that the e-book service be promoted more actively, for example through short demonstrations at the entrance and a leaflet given to every new member. Since young people are already the most frequent users of digital media, such a campaign could also help to attract the under-25s. Inviting local schools and universities to organise study evenings in the library would reinforce this effect.\n\nConclusion\nThe survey shows a loyal user base whose main requests are realistic and relatively inexpensive to meet. Acting on them would strengthen the library's role in the community.",
  },
];
