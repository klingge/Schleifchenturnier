import { describe, expect, it } from "vitest";
import type { Match } from "@/domain/tournament";
import { glassPlace, layoutBoard } from "./board-layout";
import { sandInGlass, slipsInGlass } from "./glass-content";
import { fitStage, SHEET, STAGE_WIDTH } from "./stage";

const matches = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `m${index}`,
    team_a_player_1_id: `${index}a`,
    team_a_player_2_id: `${index}b`,
    team_b_player_1_id: `${index}c`,
    team_b_player_2_id: `${index}d`,
  })) as Match[];
const bench = (count: number) =>
  Array.from({ length: count }, (_, index) => `p${index}`);
const screens = [
  [320, 568],
  [375, 667],
  [390, 664],
  [390, 844],
  [430, 932],
  [820, 1180],
];

describe("layout of the clipboard", () => {
  it.each(screens)("keeps everything on a %i × %i screen", (width, height) => {
    const stage = fitStage(width, height);
    expect(STAGE_WIDTH * stage.scale).toBeLessThanOrEqual(width + 0.01);
    expect(stage.height * stage.scale).toBeLessThanOrEqual(height + 0.01);
    const glass = glassPlace(stage);
    expect(glass.top).toBeGreaterThanOrEqual(SHEET.top + stage.sheetHeight);
    expect(glass.left).toBeGreaterThan(16 + 118);
  });
  it.each([
    [1, 0],
    [3, 2],
    [6, 2],
    [6, 13],
    [13, 8],
  ])("places %i courts and %i on the bench without overlaps", (courts, out) => {
    for (const [width, height] of screens) {
      const layout = layoutBoard(
        matches(courts),
        bench(out),
        fitStage(width, height).sheetHeight,
      );
      expect(layout.slips).toHaveLength(courts * 4 + out);
      layout.slips.forEach((slip, index) => {
        expect(slip.x + slip.width).toBeLessThanOrEqual(SHEET.width);
        expect(slip.y + slip.height).toBeLessThanOrEqual(layout.height);
        for (const other of layout.slips.slice(index + 1))
          expect(
            slip.x + slip.width <= other.x ||
              other.x + other.width <= slip.x ||
              slip.y + slip.height <= other.y ||
              other.y + other.height <= slip.y,
          ).toBe(true);
      });
    }
  });
  it("shows a tournament with 26 people without scrolling on a small phone", () => {
    const { sheetHeight } = fitStage(390, 664);
    expect(layoutBoard(matches(6), bench(2), sheetHeight).height).toBeLessThan(
      sheetHeight - SHEET.head,
    );
  });
});

describe("content of the glass", () => {
  it("lets the sand rise steadily and never spill over", () => {
    const peaks = [-1, 0, 0.25, 0.5, 1, 2].map(
      (time) => sandInGlass(time).peak,
    );
    expect(peaks[0]).toBe(peaks[1]);
    expect(peaks[4]).toBe(peaks[5]);
    expect(peaks[1]).toBeGreaterThan(peaks[2]);
    expect(peaks[2]).toBeGreaterThan(peaks[3]);
    expect(peaks[4]).toBeGreaterThan(60);
  });
  it("holds one slip per person, with names only for a few", () => {
    expect(slipsInGlass(["Petra", "Tom"]).map(({ name }) => name)).toEqual([
      "Petra",
      "Tom",
    ]);
    expect(slipsInGlass(bench(26))).toHaveLength(26);
  });
});
