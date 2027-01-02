import { describe, expect, it } from "vitest";
import { fairRounds } from "@/domain/fair-play";
import { recommendedRounds } from "./plan-text";

const recommended = (players: number, courts: number, maxRounds: number) => [
  ...recommendedRounds(fairRounds(players, courts, 3, maxRounds)),
];

describe("recommendedRounds", () => {
  it("empfiehlt alle Rundenzahlen mit immer vollen Plätzen", () => {
    expect(recommended(14, 3, 16)).toEqual([7, 14]);
  });

  it("empfiehlt sonst die Rundenzahl mit den wenigsten leeren Plätzen", () => {
    // 5 Runden: 2 von 15 Plätzen leer, 9 Runden: 1 von 27.
    expect(recommended(13, 3, 12)).toEqual([9]);
  });

  it("empfiehlt nichts, wenn es nichts zu wählen gibt", () => {
    expect(recommendedRounds([]).size).toBe(0);
  });
});
