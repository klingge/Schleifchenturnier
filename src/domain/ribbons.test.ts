import { describe, expect, it } from "vitest";
import { ribbonIndex } from "./ribbons";

describe("Schleifchen der Runden", () => {
  it("uses twelve stable round variants and repeats them", () => {
    expect(
      new Set(Array.from({ length: 12 }, (_, i) => ribbonIndex(i + 1))).size,
    ).toBe(12);
    expect(ribbonIndex(13)).toBe(ribbonIndex(1));
  });
});
