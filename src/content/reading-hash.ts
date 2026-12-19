import { createHash } from "node:crypto";

/**
 * Fingerprint of a reading's text (title + paragraphs). The NLP analysis stored next to the
 * course carries the hash it was computed from, so validation can tell when it is stale.
 */
export function readingHash(r: { title: string; paragraphs: { text: string }[] }): string {
  return createHash("sha1").update([r.title, ...r.paragraphs.map((p) => p.text)].join("\n\u241e\n")).digest("hex").slice(0, 16);
}
