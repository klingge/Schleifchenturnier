import { describe, expect, it } from "vitest";
import type { EventData, Player, Round } from "@/domain/tournament";
import { rankSentence, ribbonEntries } from "./entries";
import { shortNames } from "./names";
import { eventSlug } from "./event-path";

const player = (id: string, wins = 0, rank = 1): Player => ({
  id,
  display_name: { mara: "Mara Kern", theo: "Theo Busch" }[id] ?? id,
  emoji: "🎾",
  active: 1,
  wins,
  sitOuts: 0,
  playedMatches: 0,
  rank,
});
const round = (
  number: number,
  state: Round["state"],
  winner: "teamA" | "teamB" | null = null,
  type = winner ? "played" : "pending",
): Round => ({
  id: `r${number}`,
  round_number: number,
  state,
  duration_seconds: 900,
  expires_at: null,
  sitting_out_player_ids: ["pausiert"],
  matches: [
    {
      id: `m${number}`,
      court_number: 3,
      court_id: null,
      court_name_snapshot: null,
      team_a_player_1_id: "mara",
      team_a_player_2_id: "nele",
      team_b_player_1_id: "theo",
      team_b_player_2_id: "leni",
      winner,
      result_type: type,
    },
  ],
});
const event = (
  rounds: Round[],
  overrides: Partial<EventData["event"]> = {},
): EventData => {
  const players = ["mara", "nele", "theo", "leni", "pausiert", "neu"].map(
    (id) => player(id),
  );
  return {
    event: {
      id: "e",
      public_slug: "demo",
      name: "Sommerfest",
      event_date: "2026-08-15",
      default_round_duration_seconds: 900,
      status: "active",
      planned_round_count: null,
      finished_at: null,
      revision: 1,
      ...overrides,
    },
    players,
    courts: [],
    leaderboard: players,
    rounds,
    currentRound: rounds.at(-1) ?? null,
  };
};
const last = (data: EventData, id = "mara") => ribbonEntries(data, id).at(-1)!;

describe("ribbon of a participant", () => {
  it("greets by first name before the first draw", () => {
    expect(ribbonEntries(event([]), "mara")).toHaveLength(1);
    expect(last(event([]))).toMatchObject({
      label: "Runde 1",
      title: "Hallo Mara!",
    });
  });

  it("shows court, partner and opponents from both sides of the net", () => {
    const data = event([round(1, "published")]);
    expect(last(data)).toMatchObject({
      title: "Platz 3",
      line: "mit nele",
      detail: "gegen Theo Busch und leni",
    });
    expect(last(data, "leni")).toMatchObject({
      line: "mit Theo Busch",
      short: "mit Theo",
      detail: "gegen Mara Kern und nele",
    });
  });

  it("shows a win or a loss as soon as the winner is entered", () => {
    const data = event([round(1, "running", "teamB")]);
    expect(last(data)).toMatchObject({ title: "Verloren", won: false });
    expect(last(data, "theo")).toMatchObject({ title: "Gewonnen!", won: true });
  });

  it("ignores a winner that is not a confirmed result", () => {
    const data = event([round(1, "running", "teamA", "pending")]);
    expect(last(data)).toMatchObject({ title: "Platz 3", won: false });
    expect(
      ribbonEntries(
        event([round(1, "completed", null, "missing"), round(2, "running")]),
        "mara",
      )[0],
    ).toMatchObject({ title: "Ohne Sieger", won: false });
  });

  it("tells sitting out apart from not taking part", () => {
    const data = event([round(1, "running")]);
    expect(last(data, "pausiert").title).toBe("Pause");
    expect(last(data, "neu").title).toBe("Nicht dabei");
  });

  it("waits for the next draw between rounds, but not after the last one", () => {
    const rounds = [round(1, "completed", "teamA")];
    expect(last(event(rounds))).toMatchObject({
      label: "Runde 2",
      title: "Gleich wird gelost",
    });
    expect(last(event(rounds, { planned_round_count: 1 })).title).toBe(
      "Alles gespielt",
    );
    expect(last(event(rounds, { finished_at: "2026-08-15" })).title).toBe(
      "Das war’s!",
    );
  });
});

describe("rank sentence", () => {
  const board = [
    player("a", 3, 1),
    player("b", 2, 2),
    player("c", 2, 2),
    player("d", 1, 4),
    player("e", 1, 4),
    player("f", 1, 4),
  ];
  it("names shared ranks", () => {
    expect(rankSentence(board, "a")).toBe("Du bist auf Rang 1.");
    expect(rankSentence(board, "b")).toBe("Du teilst dir Rang 2 zu zweit.");
    expect(rankSentence(board, "d")).toBe(
      "Du teilst dir Rang 4 mit zwei anderen.",
    );
    expect(rankSentence([player("a"), player("b")], "a")).toBe(
      "Noch hat niemand ein Schleifchen.",
    );
  });
});

describe("short names", () => {
  it("extends equal first names only as far as needed", () => {
    const names = shortNames(
      [
        "Anna Klein",
        "Anna Lang",
        "Jan Petersen",
        "Jan Pohl",
        "Jo",
        "Uwe M",
      ].map((display_name) => ({ id: display_name, display_name })),
    );
    expect([...names.values()]).toEqual([
      "Anna K.",
      "Anna L.",
      "Jan Petersen",
      "Jan Pohl",
      "Jo",
      "Uwe",
    ]);
  });
});

describe("existing links and QR codes", () => {
  it("recognises the tournament and leaves other addresses alone", () => {
    expect(eventSlug("/event/sommerfest-demo")).toBe("sommerfest-demo");
    expect(eventSlug("/event/sommerfest-demo/")).toBe("sommerfest-demo");
    for (const path of ["/", "/admin", "/admin/events/1", "/event/"])
      expect(eventSlug(path)).toBeNull();
  });
});
