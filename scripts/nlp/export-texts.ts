/**
 * Writes every Reading Studio text to JSON for the NLP analyzer (scripts/nlp/analyze.py).
 * Usage: tsx scripts/nlp/export-texts.ts <out.json>
 */
import { writeFileSync } from "node:fs";
import { COURSES } from "@/content/registry";
import { readingDefSchema } from "@/content/types";
import { readingHash } from "@/content/reading-hash";

const out = process.argv[2] ?? ".cache/nlp/texts.json";
const data = COURSES.map((c) => ({
  lang: c.code,
  readings: (c.readings ?? []).map((def) => {
    const r = readingDefSchema.parse(def);
    return { id: r.id, hash: readingHash(r), title: r.title, paragraphs: r.paragraphs.map((p) => p.text) };
  }),
}));
writeFileSync(out, JSON.stringify(data));
console.log(`Exported ${data.reduce((n, l) => n + l.readings.length, 0)} texts to ${out}`);
