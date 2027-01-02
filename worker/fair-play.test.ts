import { describe, expect, it } from "vitest";
import { generateMatches } from "./matchmaker";
import {
  countPlays,
  courtsForNextRound,
  fairRounds,
  fairRoundTotals,
  fairSchedule,
  fairStops,
  usableCourts,
} from "../src/domain/fair-play";

const fresh = (count: number) => Array<number>(count).fill(0);

/** Lost ein ganzes Turnier so aus wie der Worker und zählt die Einsätze. */
function drawTournament(plays: number[], courts: number, rounds: number) {
  const counts = new Map(plays.map((count, index) => [`p${index}`, count]));
  const used: number[] = [];
  for (let round = 0; round < rounds; round += 1) {
    const result = generateMatches(
      [...counts].map(([id, count]) => ({
        id,
        plays: count,
      })),
      courtsForNextRound([...counts.values()], courts, round, rounds),
      { partners: new Map(), opponents: new Map() },
      round * 7919 + plays.length,
      1,
    );
    used.push(result.matches.length);
    for (const match of result.matches)
      for (const id of [...match.teamA, ...match.teamB])
        counts.set(id, counts.get(id)! + 1);
  }
  return { counts: [...counts.values()], used };
}

describe("fairSchedule", () => {
  it("leaves single courts free so that 23 people come out even", () => {
    expect(fairSchedule(fresh(23), 5, 5)).toEqual({
      courtsPerRound: [5, 5, 5, 4, 4],
      gamesPerPlayer: 4,
    });
  });

  it("keeps every court busy when the numbers match", () => {
    expect(fairSchedule(fresh(12), 3, 7)).toEqual({
      courtsPerRound: Array(7).fill(3),
      gamesPerPlayer: 7,
    });
  });

  it("does not empty the courts just to be fair", () => {
    // 25 Leute, 9 Runden: aufgehen würde es nur mit 25 statt 45 Matches.
    expect(fairSchedule(fresh(25), 5, 9)).toBeNull();
  });

  it("balances an uneven intermediate state", () => {
    const plan = fairSchedule([2, 2, 1, 1, 1, 1], 1, 1, 4);
    expect(plan).toEqual({ courtsPerRound: [1], gamesPerPlayer: 2 });
  });

  it("returns null without a possible match or remaining round", () => {
    expect(fairSchedule(fresh(3), 1, 4)).toBeNull();
    expect(fairSchedule([], 1, 4)).toBeNull();
    expect(fairSchedule(fresh(5), 0, 5)).toBeNull();
    expect(fairSchedule(fresh(5), 1, 0)).toBeNull();
  });
});

describe("dynamic round count", () => {
  it("names the rounds after which everybody has played equally often", () => {
    expect(fairStops(fresh(5), 1, 0)).toEqual([5, 10]);
    expect(fairStops([1, 1, 1, 1, 0], 1, 1)).toEqual([5, 10]);
    expect(fairStops(fresh(23), 5, 0)).toEqual([]);
  });

  it("offers fixed totals when full courts never come out even", () => {
    expect(fairRoundTotals(fresh(23), 5, 0)).toEqual([5, 6, 10, 11, 12]);
  });
});

describe("fairRounds", () => {
  const list = (players: number, courts: number) =>
    fairRounds(players, courts, 3, 20);

  it("lists every fair number of rounds for 14 people on 3 courts", () => {
    const rounds = list(14, 3);
    expect(rounds.map((option) => option.rounds)).toEqual([
      3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    ]);
    // Always full courts: two people pause in each round, so 7 rounds do it.
    expect(
      rounds
        .filter((option) => option.roundsWithIdleCourts === 0)
        .map(({ rounds, gamesPerPlayer }) => [rounds, gamesPerPlayer]),
    ).toEqual([
      [7, 6],
      [14, 12],
    ]);
  });

  it("says when courts stay empty for 23 people on 5 courts", () => {
    const rounds = list(23, 5);
    expect(rounds[0]).toMatchObject({
      rounds: 5,
      gamesPerPlayer: 4,
      roundsWithIdleCourts: 2,
      mostIdleCourts: 1,
    });
    expect(rounds.every((option) => option.roundsWithIdleCourts > 0)).toBe(
      true,
    );
  });

  it("finds nothing when it cannot come out even or nobody can play", () => {
    expect(list(29, 1)).toEqual([]);
    expect(list(3, 2)).toEqual([]);
    expect(list(0, 1)).toEqual([]);
  });

  it("keeps its promise in the real draw for every common size", () => {
    for (let courts = 1; courts <= 8; courts += 1)
      for (let players = 4; players <= 40; players += 1)
        for (const option of fairRounds(players, courts, 3, 12)) {
          const label = `${courts}/${players}/${option.rounds}`;
          const drawn = drawTournament(fresh(players), courts, option.rounds);
          expect(drawn.used, label).toEqual(option.courtsPerRound);
          expect(new Set(drawn.counts), label).toEqual(
            new Set([option.gamesPerPlayer]),
          );
        }
  });
});

describe("courtsForNextRound", () => {
  it("fills all usable courts without a fixed or fair round count", () => {
    expect(courtsForNextRound(fresh(23), 5, 0, null)).toBe(5);
    expect(courtsForNextRound(fresh(25), 5, 0, 9)).toBe(5);
    expect(courtsForNextRound(fresh(9), 5, 0, null)).toBe(usableCourts(9, 5));
  });

  it("differs by at most one game when it cannot come out even", () => {
    const { counts } = drawTournament(fresh(25), 5, 9);
    expect(Math.max(...counts) - Math.min(...counts)).toBe(1);
  });
});

describe("countPlays", () => {
  it("counts appearances and ignores people who are not asked for", () => {
    const match = {
      team_a_player_1_id: "a",
      team_a_player_2_id: "b",
      team_b_player_1_id: "c",
      team_b_player_2_id: "gone",
    };
    expect([
      ...countPlays(["a", "b", "c", "d"], [{ matches: [match] }]).values(),
    ]).toEqual([1, 1, 1, 0]);
  });
});
