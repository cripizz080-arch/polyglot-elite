import { describe, expect, it } from "vitest";
import { segmentText } from "@/lib/reading-segments";

const glossed = (segs: ReturnType<typeof segmentText>) => segs.filter((s) => s.gloss !== null).map((s) => [s.text, s.gloss]);

describe("segmentText", () => {
  it("keeps the text intact", () => {
    const text = "Hi Laura,\nHow are you? I walk to work every day.";
    expect(segmentText(text, [["walk to work"]], ["How are you?"]).map((s) => s.text).join("")).toBe(text);
  });

  it("links multi-word phrases and prefers the longest form", () => {
    const segs = segmentText("I got home at one. Home is nice.", [["home"], ["get home", "got home"]], []);
    expect(glossed(segs)).toEqual([
      ["got home", 1],
      ["Home", 0],
    ]);
  });

  it("matches whole words only, case-insensitively, in Cyrillic too", () => {
    const segs = segmentText("Дачи появились давно. Едем на дачу!", [["дачу", "дачи"]], []);
    expect(glossed(segs)).toEqual([
      ["Дачи", 0],
      ["дачу", 0],
    ]);
    expect(glossed(segmentText("Mein Vorlesungsplan", [["Vorlesung"]], []))).toEqual([]);
  });

  it("splits plain words and marks annotated passages", () => {
    const segs = segmentText("Er ruft seine Eltern an. Gut.", [], ["ruft seine Eltern an"]);
    const words = segs.filter((s) => s.word);
    expect(words.map((w) => w.text)).toEqual(["Er", "ruft", "seine", "Eltern", "an", "Gut"]);
    expect(words.map((w) => w.note)).toEqual([null, 0, 0, 0, 0, null]);
    // the spaces inside the anchor belong to the note too
    expect(segs.find((s) => s.text === " " && s.note === 0)).toBeTruthy();
  });

  it("treats hyphenated and apostrophe words as one token", () => {
    const words = segmentText("несчастлива по-своему, I don't know", [], []).filter((s) => s.word);
    expect(words.map((w) => w.text)).toEqual(["несчастлива", "по-своему", "I", "don't", "know"]);
  });
});
