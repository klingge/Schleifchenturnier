import { describe, expect, it } from "vitest";
import { generateMatches } from "./matchmaker";
import {
  countPlays,
  courtsForNextRound,
  defaultPlanOptions,
  fairRoundTotals,
  fairSchedule,
  fairStops,
  suggestPlans,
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

describe("suggestPlans", () => {
  it("offers three plans without changing the number of 23 people on 5 courts", () => {
    const plans = suggestPlans({ courts: 5, players: 23, totalMinutes: 180 });
    expect(plans.map(({ fit, rounds }) => [fit, rounds])).toEqual([
      ["duration", 10],
      ["duration", 14],
      ["exact", 12],
    ]);
    expect(plans[0]).toMatchObject({
      gamesPerPlayer: 8,
      sitOutsPerPlayer: 2,
      roundMinutes: 20,
      totalMinutes: 200,
      tradeoffs: { durationDelta: 20, playersDelta: 0, idleMatches: 4 },
    });
  });

  it("never lets anybody sit out with perfect numbers", () => {
    const plans = suggestPlans({ courts: 3, players: 12, totalMinutes: 180 });
    expect(plans.map((plan) => plan.rounds)).toEqual([9, 8, 10]);
    expect(plans.every((plan) => plan.roundMinutes === 20)).toBe(true);
    expect(plans.map((plan) => plan.tradeoffs.durationDelta)).toEqual([
      0, -20, 20,
    ]);
    expect(plans.every((plan) => plan.sitOutsPerPlayer === 0)).toBe(true);
  });

  it("marks plans that need more time or other people", () => {
    const plans = suggestPlans({ courts: 1, players: 5, totalMinutes: 60 });
    expect(
      plans.map(({ fit, players, totalMinutes }) => [
        fit,
        players,
        totalMinutes,
      ]),
    ).toEqual([
      ["duration", 5, 75],
      ["players", 4, 60],
      ["players", 6, 60],
    ]);
  });

  it("rejects unusable input", () => {
    for (const input of [
      { courts: 0, players: 12, totalMinutes: 120 },
      { courts: 3, players: 3, totalMinutes: 120 },
      { courts: 3, players: NaN, totalMinutes: 120 },
      { courts: 3, players: 12, totalMinutes: 0 },
    ])
      expect(suggestPlans(input)).toEqual([]);
  });

  it("keeps its promise in the real draw for every common size", () => {
    const { minRoundMinutes, maxRoundMinutes } = defaultPlanOptions;
    for (let courts = 1; courts <= 8; courts += 1)
      for (let players = 4; players <= 40; players += 1)
        for (const totalMinutes of [60, 120, 180, 240])
          for (const plan of suggestPlans({ courts, players, totalMinutes })) {
            const label = `${courts}/${players}/${totalMinutes}/${plan.rounds}`;
            const drawn = drawTournament(
              fresh(plan.players),
              courts,
              plan.rounds,
            );
            expect(drawn.used, label).toEqual(plan.courtsPerRound);
            expect(new Set(drawn.counts), label).toEqual(
              new Set([plan.gamesPerPlayer]),
            );
            expect(plan.totalMinutes, label).toBe(
              plan.rounds * plan.roundMinutes,
            );
            expect(plan.roundMinutes, label).toBeGreaterThanOrEqual(
              minRoundMinutes,
            );
            expect(plan.roundMinutes, label).toBeLessThanOrEqual(
              maxRoundMinutes,
            );
            expect(plan.players - plan.tradeoffs.playersDelta, label).toBe(
              players,
            );
            expect(plan.roundMinutes % 5, label).toBe(0);
            expect(
              plan.totalMinutes - plan.tradeoffs.durationDelta,
              label,
            ).toBe(totalMinutes);
            if (plan.fit === "exact")
              expect(plan.totalMinutes, label).toBe(totalMinutes);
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
