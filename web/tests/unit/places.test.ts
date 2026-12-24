import { describe, expect, it } from "vitest";
import { ALL_PLACES, PLACES } from "@/config/creator-studio";

describe("the places a creator can pick", () => {
  it("lists every name once, because the pickers key their rows by the name", () => {
    expect(new Set(ALL_PLACES).size).toBe(ALL_PLACES.length);
  });

  it("still offers each district and each town", () => {
    for (const [district, towns] of Object.entries(PLACES)) {
      expect(ALL_PLACES).toContain(district);
      for (const town of towns) expect(ALL_PLACES).toContain(town);
    }
  });
});
