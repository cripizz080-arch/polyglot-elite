/**
 * Splits a reading paragraph into segments for the interactive reader:
 * - glossed forms (single words or multi-word phrases) become one segment linked to their entry;
 * - the remaining text is split into words and non-word runs;
 * - every segment knows whether it lies inside an annotated passage (note anchor).
 * Matching is case-insensitive and respects Unicode word boundaries, so it works for Latin
 * and Cyrillic alike.
 */
export interface Segment {
  text: string;
  /** True for words (clickable for lookup) and glossed phrases. */
  word: boolean;
  /** Index into the glossary, or null. */
  gloss: number | null;
  /** Index into the notes, or null. */
  note: number | null;
  /** Offset of the segment in the text (to find its morphological analysis). */
  start: number;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const WORD = /[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu;

export function segmentText(text: string, glossForms: string[][], anchors: string[]): Segment[] {
  const glossAt = new Array<number>(text.length).fill(-1);
  const noteAt = new Array<number>(text.length).fill(-1);

  // Longest forms first, so "get home" wins over "home".
  const candidates = glossForms.flatMap((forms, i) => forms.map((f) => ({ f: f.trim(), i }))).filter((c) => c.f);
  candidates.sort((a, b) => b.f.length - a.f.length);
  for (const { f, i } of candidates) {
    const re = new RegExp(`(?<![\\p{L}\\p{M}])${escapeRe(f)}(?![\\p{L}\\p{M}])`, "giu");
    for (const m of text.matchAll(re)) {
      const start = m.index;
      const end = start + m[0].length;
      if (glossAt.slice(start, end).some((x) => x !== -1)) continue;
      glossAt.fill(i, start, end);
    }
  }
  anchors.forEach((a, n) => {
    if (!a) return;
    let from = 0;
    for (let at = text.indexOf(a, from); at !== -1; at = text.indexOf(a, from)) {
      for (let k = at; k < at + a.length; k++) if (noteAt[k] === -1) noteAt[k] = n;
      from = at + a.length;
    }
  });

  const out: Segment[] = [];
  const note = (k: number) => (noteAt[k] === -1 ? null : noteAt[k]!);
  const pushPlain = (chunk: string, offset: number) => {
    let last = 0;
    const emitGap = (until: number) => {
      // Non-word text, split where the note membership changes.
      for (let k = last; k < until; ) {
        let e = k + 1;
        while (e < until && noteAt[offset + e] === noteAt[offset + k]) e++;
        out.push({ text: chunk.slice(k, e), word: false, gloss: null, note: note(offset + k), start: offset + k });
        k = e;
      }
    };
    for (const m of chunk.matchAll(WORD)) {
      emitGap(m.index);
      out.push({ text: m[0], word: true, gloss: null, note: note(offset + m.index), start: offset + m.index });
      last = m.index + m[0].length;
    }
    emitGap(chunk.length);
  };

  let k = 0;
  while (k < text.length) {
    let e = k + 1;
    if (glossAt[k] !== -1) {
      while (e < text.length && glossAt[e] === glossAt[k]) e++;
      out.push({ text: text.slice(k, e), word: true, gloss: glossAt[k]!, note: note(k), start: k });
    } else {
      while (e < text.length && glossAt[e] === -1) e++;
      pushPlain(text.slice(k, e), k);
    }
    k = e;
  }
  return out;
}
