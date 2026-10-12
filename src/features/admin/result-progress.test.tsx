// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResultProgress } from "./ResultProgress";
import { MatchCard, ScoreCorrection } from "./TournamentComponents";
import type { RoundResultEntry } from "./results/use-round-results";
import type { Match, Player, Round } from "@/domain/tournament";
import { fireEvent, waitFor } from "@testing-library/react";

afterEach(cleanup);
const entry = (
  persistence: RoundResultEntry["persistence"],
  id = "match",
): RoundResultEntry => ({
  matchId: id,
  draft: { teamA: 6, teamB: 4 },
  editable: true,
  validation: "valid",
  persistence,
  change: vi.fn(),
  replace: vi.fn(),
});
const match: Match = {
  id: "match",
  court_number: 1,
  court_id: "court",
  court_name_snapshot: "Platz 1",
  team_a_player_1_id: "p0",
  team_a_player_2_id: "p1",
  team_b_player_1_id: "p2",
  team_b_player_2_id: "p3",
  team_a_games: 6,
  team_b_games: 4,
  result_type: "played",
};
const players = new Map<string, Player>(
  ["Anna", "Ben", "Clara", "David"].map((name, i) => [
    `p${i}`,
    {
      id: `p${i}`,
      display_name: name,
      emoji: "",
      active: 1,
      wins: 0,
      gameDifference: 0,
      sitOuts: 0,
      rank: 1,
    },
  ]),
);

describe("confirmed result feedback", () => {
  it("excludes saving, dirty, failed and open results from the completed count", () => {
    const states = ["saved", "saving", "dirty", "failed", "open"] as const;
    render(
      <ResultProgress
        entries={
          new Map(states.map((s, i) => [String(i), entry(s, String(i))]))
        }
        total={5}
      />,
    );
    expect(screen.getByText("1 von 5 Plätzen fertig")).toBeDefined();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "20",
    );
    expect(screen.getByRole("status").textContent).toContain(
      "Speichern fehlgeschlagen",
    );
    expect(screen.queryByText("Alle Ergebnisse gespeichert")).toBeNull();
  });
  it("shows pending saves, full completion and an empty round truthfully", () => {
    const { rerender } = render(
      <ResultProgress
        entries={new Map([["match", entry("saving")]])}
        total={1}
      />,
    );
    expect(screen.getByText("0 von 1 Platz fertig")).toBeDefined();
    expect(screen.getByText("Ergebnisse werden gespeichert…")).toBeDefined();
    rerender(
      <ResultProgress
        entries={new Map([["match", entry("saved")]])}
        total={1}
      />,
    );
    expect(screen.getByText("Alle Ergebnisse gespeichert")).toBeDefined();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "100",
    );
    rerender(<ResultProgress entries={new Map()} total={0} />);
    expect(screen.getByText("Keine Plätze in dieser Runde")).toBeDefined();
    expect(screen.queryByText("Alle Ergebnisse gespeichert")).toBeNull();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "0",
    );
  });
  it("marks a court ready only for the current confirmed score and keeps editing available", () => {
    const { container, rerender } = render(
      <MatchCard m={match} players={players} entry={entry("saved")} />,
    );
    expect(container.querySelector(".court-card.is-saved")).not.toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Fertig");
    expect(
      screen.getByRole("button", { name: "Ergebnis für Platz 1 bearbeiten" }),
    ).toBeDefined();
    for (const state of ["dirty", "saving", "failed", "open"] as const) {
      rerender(<MatchCard m={match} players={players} entry={entry(state)} />);
      expect(container.querySelector(".court-card.is-saved")).toBeNull();
      expect(screen.queryByText("Fertig")).toBeNull();
    }
    rerender(<MatchCard m={match} players={players} entry={entry("failed")} />);
    expect(
      screen.getByRole("button", { name: "Erneut speichern" }),
    ).toBeDefined();
  });
  it("keeps a historical correction local until its explicit save action", async () => {
    const mutate = vi.fn().mockResolvedValue(undefined);
    const round: Round = {
      id: "round",
      round_number: 1,
      state: "completed",
      duration_seconds: 1200,
      expires_at: null,
      matches: [match],
      sitting_out_player_ids: [],
    };
    render(
      <ScoreCorrection
        round={round}
        match={match}
        players={players}
        playerId="p0"
        mutate={mutate}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Ergebnis aus Runde 1 bearbeiten" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Ergebnis für Platz 1 bearbeiten" }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Spielstand für Clara & David wählen",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    expect(mutate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Speichern" }));
    await waitFor(() =>
      expect(mutate).toHaveBeenCalledExactlyOnceWith(
        "/admin/matches/match/result",
        {
          method: "PUT",
          body: JSON.stringify({ teamAGames: 2, teamBGames: 5 }),
        },
      ),
    );
  });
  it("keeps an empty court available after cancellation without adding nested controls", () => {
    const openEntry: RoundResultEntry = {
      ...entry("open"),
      draft: { teamA: null, teamB: null },
      validation: "incomplete",
    };
    const { container, rerender } = render(
      <MatchCard m={match} players={players} entry={openEntry} />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(container.querySelector("button button")).toBeNull();
    const trigger = screen.getByRole("button", {
      name: "Ergebnis für Platz 1 eintragen",
    });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "6" }));
    fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(openEntry.replace).not.toHaveBeenCalled();
    fireEvent.click(trigger);
    expect(screen.getAllByText("–")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
    rerender(
      <MatchCard
        m={match}
        players={players}
        entry={{ ...openEntry, editable: false }}
      />,
    );
    expect(screen.queryByRole("button")).toBeNull();
    fireEvent.click(screen.getByText("Platz 1"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("edits an entered pair only through its trigger, including pending and failed saves", () => {
    const { rerender } = render(
      <MatchCard m={match} players={players} entry={entry("saved")} />,
    );
    for (const state of ["saved", "dirty", "saving", "failed"] as const) {
      const currentEntry = entry(state);
      rerender(<MatchCard m={match} players={players} entry={currentEntry} />);
      fireEvent.click(screen.getByText("Platz 1"));
      fireEvent.click(screen.getByText("Anna"));
      expect(screen.queryByRole("dialog")).toBeNull();
      fireEvent.click(
        screen.getByRole("button", { name: "Ergebnis für Platz 1 bearbeiten" }),
      );
      expect(screen.getAllByRole("dialog")).toHaveLength(1);
      fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
      if (state === "failed") {
        fireEvent.click(
          screen.getByRole("button", { name: "Erneut speichern" }),
        );
        expect(currentEntry.replace).toHaveBeenCalledExactlyOnceWith(
          currentEntry.draft,
        );
        expect(screen.queryByRole("dialog")).toBeNull();
      }
    }
  });
});
