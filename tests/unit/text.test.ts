import { describe, expect, it } from "vitest";
import { normalizeAnswer, stripDiacritics, levenshtein, diffTokens, similarity, shuffle, seededRandom } from "@/lib/text";

describe("text utilities", () => {
  it("normalizes case, punctuation and inverted marks", () => {
    expect(normalizeAnswer("¿Cómo   estás?")).toBe("cómo estás");
    expect(normalizeAnswer("¡Hola, Ana!")).toBe("hola ana");
    expect(normalizeAnswer("I’m fine.")).toBe("i m fine");
  });
  it("strips diacritics only when asked", () => {
    expect(stripDiacritics("mañana está")).toBe("manana esta");
  });
  it("computes edit distance on code points", () => {
    expect(levenshtein("perro", "pero")).toBe(1);
    expect(levenshtein("ここ", "こて")).toBe(1);
    expect(similarity("abc", "abc")).toBe(1);
  });
  it("aligns tokens with LCS", () => {
    const d = diffTokens(["el", "mi", "libro"], ["mi", "libro"]);
    expect(d.map((x) => x.status)).toEqual(["extra", "ok", "ok"]);
  });
  it("shuffles deterministically", () => {
    expect(shuffle([1, 2, 3, 4, 5], seededRandom("x"))).toEqual(shuffle([1, 2, 3, 4, 5], seededRandom("x")));
  });
});
