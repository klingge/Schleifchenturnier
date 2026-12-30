import { describe, expect, it } from "vitest";
import { generateMatches, pairKey, type MatchPlayer } from "./matchmaker";

const players = (count: number): MatchPlayer[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    plays: 0,
  }));

describe("generateMatches", () => {
  it("assigns every playing participant exactly once", () => {
    const result = generateMatches(
      players(10),
      2,
      { partners: new Map(), opponents: new Map() },
      42,
    );
    const assigned = result.matches.flatMap((match) => [
      ...match.teamA,
      ...match.teamB,
    ]);
    expect(result.matches).toHaveLength(2);
    expect(new Set(assigned).size).toBe(8);
    expect(result.sittingOut).toHaveLength(2);
  });

  it("limits a large field to the capacity of one active court", () => {
    const result = generateMatches(
      players(17),
      1,
      { partners: new Map(), opponents: new Map() },
      17,
    );
    const assigned = result.matches.flatMap((match) => [
      ...match.teamA,
      ...match.teamB,
    ]);

    expect(result.matches).toHaveLength(1);
    expect(assigned).toHaveLength(4);
    expect(result.sittingOut).toHaveLength(13);
  });

  it("lets the players with the most games sit out", () => {
    const input = players(6).map((player, index) => ({
      ...player,
      plays: index < 2 ? 2 : 0,
    }));
    const result = generateMatches(
      input,
      1,
      { partners: new Map(), opponents: new Map() },
      7,
    );
    expect(new Set(result.sittingOut)).toEqual(new Set(["p1", "p2"]));
  });

  it("avoids a prior partnership when alternatives exist", () => {
    const history = {
      partners: new Map([[pairKey("p1", "p2"), 1]]),
      opponents: new Map<string, number>(),
    };
    const result = generateMatches(players(4), 1, history, 12);
    expect(result.repeatedPartners).toBe(0);
  });

  it("is reproducible for a fixed seed", () => {
    const first = generateMatches(
      players(12),
      3,
      { partners: new Map(), opponents: new Map() },
      123,
    );
    const second = generateMatches(
      players(12),
      3,
      { partners: new Map(), opponents: new Map() },
      123,
    );
    expect(first).toEqual(second);
  });

  it("does not bench anybody twice in a row when all have played equally", () => {
    const input = players(5).map((player, index) => ({
      ...player,
      satOutLast: index === 0,
    }));
    for (let seed = 1; seed <= 20; seed += 1)
      expect(
        generateMatches(
          input,
          1,
          { partners: new Map(), opponents: new Map() },
          seed,
        ).sittingOut,
      ).not.toEqual(["p1"]);
  });

  /** Spielt ein ganzes Turnier und zählt, wer wie oft mit wem und gegen wen spielte. */
  function rotate(count: number, courts: number, rounds: number, seed: number) {
    const history = {
      partners: new Map<string, number>(),
      opponents: new Map<string, number>(),
    };
    const plays = new Map(players(count).map(({ id }) => [id, 0]));
    const bump = (map: Map<string, number>, key: string) =>
      map.set(key, (map.get(key) ?? 0) + 1);
    for (let round = 0; round < rounds; round += 1) {
      const { matches } = generateMatches(
        [...plays].map(([id, value]) => ({ id, plays: value })),
        courts,
        history,
        seed * 1000 + round,
      );
      for (const { teamA, teamB } of matches) {
        bump(history.partners, pairKey(...teamA));
        bump(history.partners, pairKey(...teamB));
        for (const a of teamA)
          for (const b of teamB) bump(history.opponents, pairKey(a, b));
        for (const id of [...teamA, ...teamB]) bump(plays, id);
      }
    }
    return history;
  }

  it.each([
    // Leute, Plätze, Runden, höchstens so oft gegeneinander
    [12, 3, 7, 2],
    [16, 4, 9, 2],
    [20, 5, 9, 2],
    [24, 5, 8, 2],
  ])(
    "rotates %i people on %i courts for %i rounds without repeating a partner",
    (count, courts, rounds, maxAgainst) => {
      for (let seed = 1; seed <= 5; seed += 1) {
        const { partners, opponents } = rotate(count, courts, rounds, seed);
        expect(Math.max(...partners.values())).toBe(1);
        expect(Math.max(...opponents.values())).toBeLessThanOrEqual(maxAgainst);
      }
    },
  );

  it("brings everybody together with and against everybody else", () => {
    // 8 Leute haben 28 mögliche Paare, in 7 Runden kommt jedes genau einmal vor.
    const { partners, opponents } = rotate(8, 2, 7, 1);
    expect(partners.size).toBe(28);
    expect(opponents.size).toBe(28);
  });
});
