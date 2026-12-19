import { describe, expect, it } from "vitest";
import { topicLabel } from "@/content/topics";

describe("topicLabel", () => {
  it("uses curated labels", () => {
    expect(topicLabel("ru.sintaksis.bez-svyazki")).toBe("Frasi senza verbo «essere» al presente");
  });
  it("labels generated vocabulary topics with the unit title", () => {
    expect(topicLabel("ru.vocab.u1-alfavit")).toMatch(/^Lessico: /);
  });
  it("labels tutor topics and falls back to a readable slug", () => {
    expect(topicLabel("de.tutor.syntax")).toBe("Conversazioni con il tutor: sintassi");
    expect(topicLabel("de.unknown.some-thing")).toBe("unknown, some thing");
  });
});
