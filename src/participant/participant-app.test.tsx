// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import type { EventData, Player, Round } from "@/domain/tournament";
import { api } from "@/lib/api";
import { getPublicPlayerStorageKey } from "@/public-player-selection";
import { ParticipantApp } from "./ParticipantApp";
import { POLL_MS } from "./use-event-data";

vi.mock("@/lib/api", () => ({ api: vi.fn() }));

const people: Player[] = ["Mara", "Nele", "Theo", "Leni"].map((name) => ({
  id: name.toLowerCase(),
  display_name: name,
  emoji: "🎾",
  active: 1,
  wins: 0,
  sitOuts: 0,
  playedMatches: 0,
  rank: 1,
}));
const round: Round = {
  id: "r1",
  round_number: 1,
  state: "published",
  duration_seconds: 900,
  expires_at: null,
  sitting_out_player_ids: [],
  matches: [
    {
      id: "m1",
      court_number: 1,
      court_id: null,
      court_name_snapshot: "Center Court",
      team_a_player_1_id: "mara",
      team_a_player_2_id: "nele",
      team_b_player_1_id: "theo",
      team_b_player_2_id: "leni",
      winner: null,
      result_type: "pending",
    },
  ],
};
const eventWith = (rounds: Round[], players = people): EventData => ({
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
  },
  players,
  courts: [],
  leaderboard: players,
  rounds,
  currentRound: rounds.at(-1) ?? null,
});
const respond = (data: EventData) => vi.mocked(api).mockResolvedValue(data);
const settle = () => act(async () => vi.advanceTimersByTimeAsync(0));
const poll = () => act(async () => vi.advanceTimersByTimeAsync(POLL_MS));
const button = (name: string) => screen.getByRole("button", { name });
const key = getPublicPlayerStorageKey("demo");

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  vi.mocked(api).mockReset();
  Element.prototype.scrollTo = vi.fn();
  window.matchMedia = vi.fn().mockReturnValue({ matches: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("participant app", () => {
  it("asks for the name once and remembers it", async () => {
    respond(eventWith([round]));
    render(<ParticipantApp slug="demo" />);
    await settle();
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "MAR" },
    });
    expect(screen.queryByRole("button", { name: "Theo" })).toBeNull();
    fireEvent.click(button("Mara"));
    expect(screen.getByText("Center Court", { selector: "p" })).toBeTruthy();
    expect(localStorage.getItem(key)).toBe("mara");
    cleanup();

    render(<ParticipantApp slug="demo" />);
    await settle();
    expect(screen.queryByText("Wer bist du?")).toBeNull();
  });

  it("asks again when the remembered person no longer exists", async () => {
    localStorage.setItem(key, "gone");
    respond(eventWith([]));
    render(<ParticipantApp slug="demo" />);
    await settle();
    expect(screen.getByText("Wer bist du?")).toBeTruthy();
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("picks up the draw and the result on its own", async () => {
    localStorage.setItem(key, "mara");
    respond(eventWith([]));
    render(<ParticipantApp slug="demo" />);
    await settle();
    expect(screen.getByText("Hallo Mara!")).toBeTruthy();
    respond(eventWith([round]));
    await poll();
    expect(screen.getByText("Center Court", { selector: "p" })).toBeTruthy();
    const matches = [
      { ...round.matches[0], winner: "teamA" as const, result_type: "played" },
    ];
    respond(eventWith([{ ...round, state: "running", matches }]));
    await poll();
    expect(screen.getByText("Gewonnen!")).toBeTruthy();
  });

  it("switches to the ranking and back, and lets people change the name", async () => {
    localStorage.setItem(key, "mara");
    respond(eventWith([round]));
    render(<ParticipantApp slug="demo" />);
    await settle();
    fireEvent.click(button("Rangliste"));
    expect(
      screen.getByRole("img", { name: /^Rangliste\. 0 Schleifchen: Du, / }),
    ).toBeTruthy();
    fireEvent.click(button("Mein Band"));
    fireEvent.click(button("Rangliste"));
    fireEvent.click(button("Name ändern"));
    fireEvent.click(button("Theo"));
    expect(localStorage.getItem(key)).toBe("theo");
  });

  it("offers the ranking without choosing a name", async () => {
    respond(eventWith([round]));
    render(<ParticipantApp slug="demo" />);
    await settle();
    fireEvent.click(button("Nur die Rangliste ansehen"));
    expect(screen.getByText("4 Teilnehmer spielen mit.")).toBeTruthy();
    fireEvent.click(button("Namen wählen"));
    expect(screen.getByText("Wer bist du?")).toBeTruthy();
  });

  it("keeps the last state while offline and recovers", async () => {
    localStorage.setItem(key, "mara");
    respond(eventWith([round]));
    render(<ParticipantApp slug="demo" />);
    await settle();
    vi.mocked(api).mockRejectedValue(new Error("getrennt"));
    await poll();
    expect(screen.getByText(/Keine Verbindung/)).toBeTruthy();
    expect(screen.getByText("Center Court", { selector: "p" })).toBeTruthy();
    respond(eventWith([round]));
    await poll();
    expect(screen.queryByText(/Keine Verbindung/)).toBeNull();
  });

  it("does not show old data once the tournament is unavailable", async () => {
    localStorage.setItem(key, "mara");
    respond(eventWith([round]));
    render(<ParticipantApp slug="demo" />);
    await settle();
    vi.mocked(api).mockRejectedValue(
      Object.assign(new Error("Nicht verfügbar."), { status: 404 }),
    );
    await poll();
    expect(screen.getByRole("alert").textContent).toContain("Nicht verfügbar.");
    respond(eventWith([round]));
    fireEvent.click(button("Erneut versuchen"));
    await settle();
    expect(screen.getByText("Center Court", { selector: "p" })).toBeTruthy();
  });
});
