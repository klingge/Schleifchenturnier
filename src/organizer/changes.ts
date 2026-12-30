import type { EventData, Match, Winner } from "@/domain/tournament";
import { api } from "@/lib/api";
import { roundStatus } from "./round-status";
import type { Change, Tournament } from "./use-tournament";

/** Stamps a winner; only an open round may lose a stamp again. */
export function stampChange(match: Match, winner: Winner | null): Change {
  const stamp = (other: Match): Match =>
    other.id === match.id
      ? { ...other, winner, result_type: winner ? "played" : "pending" }
      : other;
  return {
    path: `/admin/matches/${match.id}/result`,
    method: "PUT",
    body: { winner },
    patch: (data) => ({
      ...data,
      currentRound: data.currentRound && {
        ...data.currentRound,
        matches: data.currentRound.matches.map(stamp),
      },
      rounds: data.rounds.map((round) => ({
        ...round,
        matches: round.matches.map(stamp),
      })),
    }),
  };
}

/** Ends the tournament, closing the last round first if all stamps are set. */
export const finishTournament = (tournament: Tournament) =>
  tournament.enqueue(async () => {
    const fresh: EventData = await tournament.load();
    if (fresh.event.finished_at) return;
    let { revision } = fresh.event;
    const round = fresh.currentRound;
    const { scored, policy } = roundStatus(fresh, 0);
    if (round && scored && round.state !== "completed") {
      await api(`/admin/rounds/${round.id}/complete`, {
        method: "POST",
        body: JSON.stringify({ expectedRevision: revision }),
      });
      revision += 1;
      // The last planned round ends the tournament by itself.
      if (policy.finalRound) return;
    }
    await api(`/admin/events/${fresh.event.id}/finish`, {
      method: "POST",
      body: JSON.stringify({ expectedRevision: revision }),
    });
  });
