// @vitest-environment jsdom

import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Match, Round, Winner } from "@/domain/tournament";
import {
  useResultCorrection,
  useRoundResults,
  type ResultMutation,
} from "@/features/admin/results";

function match(
  id: string,
  result: {
    type?: string;
    winner?: Winner | null;
  } = {},
): Match {
  return {
    id,
    court_number: 1,
    court_id: "court-1",
    court_name_snapshot: "Platz 1",
    team_a_player_1_id: "p1",
    team_a_player_2_id: "p2",
    team_b_player_1_id: "p3",
    team_b_player_2_id: "p4",
    winner: result.winner ?? null,
    result_type: result.type ?? "pending",
  };
}

function round(
  id: string,
  matches: Match[],
  state: Round["state"] = "results",
): Round {
  return {
    id,
    round_number: 1,
    state,
    duration_seconds: 1200,
    expires_at: null,
    matches,
    sitting_out_player_ids: [],
  };
}

function deferred() {
  let resolve!: () => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<void>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function entry(
  current: ReturnType<typeof useRoundResults>,
  matchId = "match-1",
) {
  const result = current.entries.get(matchId);
  if (!result) throw new Error("Expected result entry");
  return result;
}

describe("useRoundResults explicit saves", () => {
  it("does not save on mounting or polling and submits exactly the confirmed winner", async () => {
    const mutate = vi.fn<ResultMutation>().mockResolvedValue();
    const currentRound = round("r", [match("match-1")]);
    const { result, rerender } = renderHook(
      ({ currentRound }) => useRoundResults({ round: currentRound, mutate }),
      { initialProps: { currentRound } },
    );
    rerender({ currentRound: { ...currentRound } });
    expect(mutate).not.toHaveBeenCalled();
    await act(async () => entry(result.current).save("teamA"));
    expect(mutate).toHaveBeenCalledExactlyOnceWith(
      "/admin/matches/match-1/result",
      { method: "PUT", body: JSON.stringify({ winner: "teamA" }) },
    );
    expect(entry(result.current).persistence).toBe("saved");
  });
  it.each(["running", "paused", "results"] as const)(
    "allows explicit entry while %s",
    async (state) => {
      const mutate = vi.fn<ResultMutation>().mockResolvedValue();
      const { result } = renderHook(() =>
        useRoundResults({
          round: round("r", [match("match-1")], state),
          mutate,
        }),
      );
      await act(async () => entry(result.current).save("teamA"));
      expect(mutate).toHaveBeenCalledTimes(1);
    },
  );
  it.each(["published", "completed"] as const)(
    "rejects entry while %s",
    async (state) => {
      const mutate = vi.fn<ResultMutation>().mockResolvedValue();
      const { result } = renderHook(() =>
        useRoundResults({
          round: round("r", [match("match-1")], state),
          mutate,
        }),
      );
      await expect(entry(result.current).save("teamA")).rejects.toThrow();
      expect(mutate).not.toHaveBeenCalled();
      expect(result.current.completion.allowed).toBe(false);
    },
  );
  it("retains a failed winner without retry loops and retries only on request", async () => {
    const mutate = vi
      .fn<ResultMutation>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce();
    const { result, rerender } = renderHook(() =>
      useRoundResults({ round: round("r", [match("match-1")]), mutate }),
    );
    await act(async () => {
      await expect(entry(result.current).save("teamB")).rejects.toThrow(
        "offline",
      );
    });
    rerender();
    expect(entry(result.current).draft).toBe("teamB");
    expect(entry(result.current).persistence).toBe("failed");
    expect(mutate).toHaveBeenCalledTimes(1);
    await act(async () => entry(result.current).save("teamB"));
    expect(entry(result.current).persistence).toBe("saved");
    expect(mutate).toHaveBeenCalledTimes(2);
  });
  it("prevents overlapping saves and blocks completion until the correction succeeds", async () => {
    const pending = deferred();
    const mutate = vi.fn<ResultMutation>().mockReturnValueOnce(pending.promise);
    const { result } = renderHook(() =>
      useRoundResults({
        round: round("r", [
          match("match-1", { type: "played", winner: "teamA" }),
        ]),
        mutate,
      }),
    );
    expect(result.current.completion.allowed).toBe(true);
    let first!: Promise<void>;
    act(() => {
      first = entry(result.current).save("teamB");
    });
    expect(entry(result.current).persistence).toBe("saving");
    expect(result.current.completion.allowed).toBe(false);
    await expect(entry(result.current).save("teamA")).rejects.toThrow(
      /bereits/,
    );
    expect(mutate).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve();
      await first;
    });
    expect(result.current.completion.allowed).toBe(true);
  });
  it("ignores late save responses after changing the round", async () => {
    const pending = deferred();
    const mutate = vi.fn<ResultMutation>().mockReturnValueOnce(pending.promise);
    const { result, rerender } = renderHook(
      ({ currentRound }) => useRoundResults({ round: currentRound, mutate }),
      { initialProps: { currentRound: round("r1", [match("match-1")]) } },
    );
    let first!: Promise<void>;
    act(() => {
      first = entry(result.current).save("teamA");
    });
    rerender({ currentRound: round("r2", [match("match-2")]) });
    await act(async () => {
      pending.resolve();
      await first;
    });
    expect(entry(result.current, "match-2").persistence).toBe("open");
  });
  it("derives progress from confirmed results and completes exactly once", async () => {
    const mutate = vi.fn<ResultMutation>().mockResolvedValue();
    const { result } = renderHook(() =>
      useRoundResults({
        round: round("r", [
          match("match-1", { type: "played", winner: "teamA" }),
        ]),
        mutate,
      }),
    );
    expect(result.current.progress).toEqual({
      recorded: 1,
      total: 1,
      percent: 100,
      canComplete: true,
    });
    act(() => {
      result.current.completion.run();
      result.current.completion.run();
    });
    await waitFor(() =>
      expect(mutate).toHaveBeenCalledExactlyOnceWith(
        "/admin/rounds/r/complete",
        { method: "POST", body: JSON.stringify({ allowMissing: false }) },
      ),
    );
  });
});
describe("useResultCorrection", () => {
  it("starts with the saved winner, remains idle on polling and saves a complete correction explicitly", async () => {
    const mutate = vi.fn<ResultMutation>().mockResolvedValue();
    const played = match("match-1", { type: "played", winner: "teamA" });
    const { result, rerender } = renderHook(
      ({ played }) => useResultCorrection({ match: played, mutate }),
      { initialProps: { played } },
    );
    rerender({ played: { ...played } });
    expect(result.current.draft).toBe("teamA");
    expect(mutate).not.toHaveBeenCalled();
    await act(async () => result.current.save("teamB"));
    expect(mutate).toHaveBeenCalledExactlyOnceWith(
      "/admin/matches/match-1/result",
      { method: "PUT", body: JSON.stringify({ winner: "teamB" }) },
    );
    expect(result.current.committed).toBe(true);
  });
  it("keeps failed corrections and allows only a deliberate retry", async () => {
    const mutate = vi
      .fn<ResultMutation>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce();
    const { result, rerender } = renderHook(() =>
      useResultCorrection({
        match: match("match-1", { type: "played", winner: "teamA" }),
        mutate,
      }),
    );
    await act(async () => {
      await expect(result.current.save("teamB")).rejects.toThrow();
    });
    rerender();
    expect(result.current.persistence).toBe("failed");
    expect(result.current.draft).toBe("teamB");
    expect(mutate).toHaveBeenCalledTimes(1);
    await act(async () => result.current.save("teamB"));
    expect(result.current.committed).toBe(true);
  });
  it("blocks a duplicate correction and ignores its response after switching matches", async () => {
    const pending = deferred();
    const mutate = vi.fn<ResultMutation>().mockReturnValueOnce(pending.promise);
    const { result, rerender } = renderHook(
      ({ current }) => useResultCorrection({ match: current, mutate }),
      {
        initialProps: {
          current: match("match-1", { type: "played", winner: "teamA" }),
        },
      },
    );
    let first!: Promise<void>;
    act(() => {
      first = result.current.save("teamB");
    });
    await expect(result.current.save("teamA")).rejects.toThrow(/bereits/);
    rerender({
      current: match("match-2", { type: "played", winner: "teamB" }),
    });
    await act(async () => {
      pending.resolve();
      await first;
    });
    expect(result.current.draft).toBe("teamB");
    expect(result.current.committed).toBe(false);
    expect(mutate).toHaveBeenCalledTimes(1);
  });
});
