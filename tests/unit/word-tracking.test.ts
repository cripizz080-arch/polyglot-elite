import { describe, expect, it } from "vitest";
import { matchWords, tokenize } from "@/server/services/word-tracking";

describe("deck words in a text", () => {
  it("tokenizes letters only, lowercased, without Russian stress marks", () => {
    expect(tokenize("Я́ люблю́ «Москву»! Don't stop.")).toEqual(["я", "люблю", "москву", "don't", "stop"]);
  });

  it("matches a word through its listed inflected forms, not through guesses", () => {
    const cards = [{ id: "c1", forms: ["дача", "дачи", "даче", "дачу"] }];
    expect(matchWords(cards, ["Летом мы живём на даче."])).toEqual(["c1"]);
    expect(matchWords(cards, ["Дачный посёлок."])).toEqual([]);
  });

  it("ignores the article of a German noun", () => {
    expect(matchWords([{ id: "h", forms: ["die Heizung"] }], ["Die Heizung funktioniert nicht."])).toEqual(["h"]);
  });

  it("matches multi-word terms only as a sequence", () => {
    const cards = [{ id: "t", forms: ["thank you"] }];
    expect(matchWords(cards, ["Thank you so much!"])).toEqual(["t"]);
    expect(matchWords(cards, ["You did it, thank them."])).toEqual([]);
  });

  it("matches through the lemmas of an analysed text", () => {
    expect(matchWords([{ id: "a", forms: ["anfangen"] }], ["Der Kurs fängt um neun an."], ["Kurs", "anfangen"])).toEqual(["a"]);
  });
});
