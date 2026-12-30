import { describe, expect, it } from "vitest";
import { layoutBand } from "./band-geometry";
import { layoutTower, TOWER_TOP, type TowerGroup } from "./tower-layout";
import { fitStage } from "./use-stage";

const measure = (text: string) => text.length * 0.55;
const group = (wins: number, count: number, me = false): TowerGroup => ({
  wins,
  people: Array.from({ length: count }, (_, i) => ({
    short: `Name${i}`,
    full: `Name${i} Nachname`,
    me: me && i === 0,
  })),
});

describe("tower of spools", () => {
  it("fits a usual tournament without scrolling, best spool on top", () => {
    const tower = layoutTower(
      [group(3, 1), group(2, 11, true), group(1, 11), group(0, 1)],
      844,
      measure,
    );
    expect(tower.scrolls).toBe(false);
    expect(tower.spools.map(({ wins }) => wins)).toEqual([3, 2, 1, 0]);
    expect(tower.spools[0].top).toBeGreaterThanOrEqual(TOWER_TOP - 1);
    expect(tower.spools.at(-1)!.bottom).toBeLessThanOrEqual(844 - 160);
    expect(tower.spools.findIndex(({ own }) => own)).toBe(1);
  });

  it("scrolls with many people and keeps every name readable", () => {
    const tower = layoutTower(
      [4, 3, 2, 1, 0].map((wins) => group(wins, 20)),
      700,
      measure,
    );
    expect(tower.scrolls).toBe(true);
    expect(tower.height).toBeGreaterThan(700);
    const cells = tower.spools.flatMap(({ rows }) =>
      rows.flatMap((row) => row.cells),
    );
    expect(cells).toHaveLength(100);
    for (const { fontSize } of tower.spools)
      expect(fontSize).toBeGreaterThanOrEqual(15);
  });

  it("copes with an empty tournament", () => {
    expect(layoutTower([], 844, measure).spools).toEqual([]);
  });
});

describe("ribbon", () => {
  it.each([1, 2, 9, 30])("draws %i rounds without gaps", (count) => {
    for (const position of [0, (count - 1) / 2, count - 1])
      for (const reel of [0, 0.5, 1]) {
        const band = layoutBand(count, position, reel, 600);
        expect(band.rows).toHaveLength(count);
        // A single malformed command makes browsers drop the rest of a path.
        const p = "-?\\d+\\.\\d -?\\d+\\.\\d";
        const command = new RegExp(`M${p}|L${p}|Q${p} ${p}|Z`, "g");
        for (const path of [band.front, band.back, band.seam])
          expect(path.replace(command, "")).toBe("");
      }
    const { rows } = layoutBand(count, count - 1, 0, 844);
    expect(rows.at(-1)!.bigOpacity).toBe(1);
  });
});

describe("stage", () => {
  it.each([
    [320, 460],
    [390, 844],
    [844, 390],
    [1440, 900],
  ])("stays inside a %i by %i screen", (width, height) => {
    const stage = fitStage(width, height);
    expect(390 * stage.scale).toBeLessThanOrEqual(width + 0.01);
    expect(stage.height * stage.scale).toBeLessThanOrEqual(height + 0.01);
    expect(stage.left).toBeGreaterThanOrEqual(-0.01);
  });
});
