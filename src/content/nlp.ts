/**
 * Loads the offline NLP analysis of the Reading Studio texts (scripts/nlp/analyze.py) and
 * derives each text's reading profile. Node only: used by validation, publishing and tests.
 *
 * Files, per language: src/content/languages/<code>/reading-analysis.json and lexicon.json.
 * They are generated, committed, and checked against the texts through a hash, so a text
 * edited without re-running the analysis fails validation.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Cefr } from "@/server/db/schema";
import type { LexiconData, ReadingProfile, TextAnalysis } from "@/lib/morphology";

export type { AnalyzedToken, LexiconData, ReadingAnalysis, ReadingProfile, TextAnalysis } from "@/lib/morphology";

export interface CourseNlp {
  generator: Record<string, string>;
  texts: Record<string, TextAnalysis>;
  lexicon: Record<string, LexiconData>;
}

const ROOT = join(process.cwd(), "src", "content", "languages");

export function loadCourseNlp(code: string): CourseNlp | null {
  const a = join(ROOT, code, "reading-analysis.json");
  const l = join(ROOT, code, "lexicon.json");
  if (!existsSync(a) || !existsSync(l)) return null;
  const analysis = JSON.parse(readFileSync(a, "utf8")) as { generator: Record<string, string>; texts: Record<string, TextAnalysis> };
  const lexicon = JSON.parse(readFileSync(l, "utf8")) as { entries: Record<string, LexiconData> };
  return { generator: analysis.generator, texts: analysis.texts, lexicon: lexicon.entries };
}

/**
 * Silent-reading speed of a learner, in words per minute, by level. Conservative estimates
 * for reading with comprehension in a second language; the time shown is indicative.
 */
export const READING_WPM: Record<Exclude<Cefr, "A0">, number> = { A1: 60, A2: 80, B1: 100, B2: 120, C1: 140, C2: 160 };

export function lexicalDifficulty(rareShare: number): ReadingProfile["lexicalDifficulty"] {
  if (rareShare < 0.06) return "bassa";
  if (rareShare < 0.12) return "media";
  if (rareShare < 0.2) return "alta";
  return "molto alta";
}

export function readingProfile(cefr: Exclude<Cefr, "A0">, wordCount: number, stats: TextAnalysis["stats"]): ReadingProfile {
  return {
    minutes: Math.max(1, Math.round(wordCount / READING_WPM[cefr])),
    zipfMean: stats.zipfMean,
    rareShare: stats.rareShare,
    lemmas: stats.lemmas,
    lexicalDifficulty: lexicalDifficulty(stats.rareShare),
  };
}
