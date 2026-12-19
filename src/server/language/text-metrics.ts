/**
 * Deterministic measures of a written (or transcribed) text: length, sentences, lexical variety,
 * discourse connectors, paragraphs. They support the Writing Lab, the Speaking Studio and the exam
 * rubrics as transparent indicators; they never replace a judgement on coherence.
 */
import { normalizeAnswer } from "@/lib/text";

/** Discourse connectors by language, from basic to advanced. Multi-word items are matched as phrases. */
export const CONNECTORS: Record<string, string[]> = {
  en: ["and", "but", "because", "so", "then", "also", "however", "although", "therefore", "moreover", "furthermore", "in addition", "on the other hand", "for example", "for instance", "in conclusion", "first", "firstly", "secondly", "finally", "whereas", "while", "despite", "nevertheless", "nonetheless", "as a result", "consequently", "in fact", "indeed", "that is why", "even though", "unless", "thus", "hence", "to sum up", "overall"],
  es: ["y", "pero", "porque", "entonces", "también", "además", "sin embargo", "aunque", "por eso", "por lo tanto", "en cambio", "por ejemplo", "en conclusión", "primero", "en primer lugar", "luego", "después", "finalmente", "mientras", "a pesar de", "no obstante", "es decir", "por un lado", "por otro lado", "de hecho", "así que", "puesto que", "ya que", "por consiguiente", "en resumen", "sino", "o sea"],
  de: ["und", "aber", "denn", "weil", "dass", "deshalb", "deswegen", "trotzdem", "außerdem", "jedoch", "obwohl", "zum beispiel", "zuerst", "dann", "danach", "schließlich", "einerseits", "andererseits", "darüber hinaus", "allerdings", "dennoch", "folglich", "also", "nämlich", "während", "zwar", "sondern", "insgesamt", "zusammenfassend", "im gegensatz dazu", "stattdessen", "daher"],
  ru: ["и", "но", "а", "потому что", "поэтому", "также", "тоже", "однако", "хотя", "например", "во-первых", "во-вторых", "сначала", "потом", "затем", "наконец", "кроме того", "с одной стороны", "с другой стороны", "тем не менее", "таким образом", "в итоге", "в заключение", "так как", "несмотря на", "зато", "то есть", "впрочем", "следовательно", "итак", "поскольку", "в то время как"],
};

export interface TextMetrics {
  words: number;
  sentences: number;
  paragraphs: number;
  meanSentenceLength: number;
  /** Moving-average type/token ratio over windows of 50 words (robust to text length), 0..1. */
  lexicalVariety: number;
  connectors: string[];
}

export function textMetrics(text: string, languageCode: string): TextMetrics {
  const words = normalizeAnswer(text).split(" ").filter(Boolean);
  const sentences = text.split(/(?<=[.!?…])\s+|\n+/).filter((s) => /\p{L}/u.test(s)).length;
  const paragraphs = text.split(/\n\s*\n/).filter((p) => /\p{L}/u.test(p)).length;
  const win = 50;
  let ttr: number;
  if (words.length === 0) ttr = 0;
  else if (words.length <= win) ttr = new Set(words).size / words.length;
  else {
    let sum = 0;
    for (let i = 0; i + win <= words.length; i++) sum += new Set(words.slice(i, i + win)).size / win;
    ttr = sum / (words.length - win + 1);
  }
  const joined = ` ${words.join(" ")} `;
  const connectors = (CONNECTORS[languageCode] ?? []).filter((c) => joined.includes(` ${normalizeAnswer(c)} `));
  return {
    words: words.length,
    sentences,
    paragraphs,
    meanSentenceLength: sentences ? Math.round((words.length / sentences) * 10) / 10 : 0,
    lexicalVariety: Math.round(ttr * 100) / 100,
    connectors,
  };
}
