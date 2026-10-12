import { describe, expect, it } from "vitest";
import { ribbonIndex, wonRibbons } from "./ribbons";
import type { Round } from "./tournament";
const rounds: Round[] = Array.from({ length: 17 }, (_, i) => ({
  id: `r${i}`,
  round_number: i + 1,
  state: i === 16 ? "running" : "completed",
  duration_seconds: 1200,
  expires_at: null,
  sitting_out_player_ids: [],
  matches: [
    {
      id: `m${i}`,
      court_id: "c",
      court_number: 1,
      court_name_snapshot: null,
      team_a_player_1_id: "p",
      team_a_player_2_id: "partner",
      team_b_player_1_id: "x",
      team_b_player_2_id: "y",
      team_a_games: 6,
      team_b_games: 3,
      result_type: "played",
    },
  ],
}));
describe("Schleifchensammlung", () => {
  it("uses twelve stable round variants and repeats them", () => {
    expect(
      new Set(Array.from({ length: 12 }, (_, i) => ribbonIndex(i + 1))).size,
    ).toBe(12);
    expect(ribbonIndex(13)).toBe(ribbonIndex(1));
  });
  it("counts confirmed wins before completion and identifies partner and score", () => {
    expect(wonRibbons(rounds, "p")).toHaveLength(17);
    expect(wonRibbons(rounds, "p")[16]).toMatchObject({
      roundNumber: 17,
      partnerId: "partner",
      ownScore: 6,
      opponentScore: 3,
    });
    expect(wonRibbons(rounds, "x")).toHaveLength(0);
    expect(wonRibbons(rounds.slice(0, 5), "p")).toHaveLength(5);
  });
  it("reflects corrections and excludes pending or missing results", () => {
    const changed = structuredClone(rounds);
    changed[0].matches[0].team_b_games = 7;
    changed[1].matches[0].result_type = "pending";
    changed[2].matches[0].result_type = "missing";
    expect(wonRibbons(changed, "p")).toHaveLength(14);
    expect(wonRibbons(changed, "x")).toHaveLength(1);
  });
});
