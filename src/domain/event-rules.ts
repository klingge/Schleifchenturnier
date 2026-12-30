import { getRoundPolicy, type RoundState } from "./round-rules";

export type EventLifecycle = {
  status: string;
  planned_round_count: number | null;
  finished_at: string | null;
};

export type RoundSummary = { state: RoundState; round_number: number };

export function getEventPolicy(
  event: EventLifecycle,
  round: RoundSummary | null,
) {
  const finished = event.finished_at !== null;
  const archived = event.status === "archived";
  const closed = finished || archived;
  const roundPolicy = getRoundPolicy(round?.state);
  const completedRounds = round?.state === "completed" ? round.round_number : 0;
  const nextRoundNumber =
    round?.state === "published"
      ? round.round_number
      : (round?.round_number ?? 0) + 1;
  return {
    finished,
    archived,
    /** People, courts and plan may change during a round; it counts from the next draw. */
    configurationLocked: closed,
    /** Smallest total number of rounds that still fits what has been played. */
    minRounds: Math.max(
      1,
      completedRounds > 0 ? completedRounds + 1 : (round?.round_number ?? 1),
    ),
    canGenerate:
      !closed &&
      roundPolicy.canGenerate &&
      (event.planned_round_count === null ||
        nextRoundNumber <= event.planned_round_count),
    // A drawn round that nobody started is dropped when the tournament ends.
    canFinish:
      !closed &&
      (completedRounds > 0 ||
        (round?.state === "published" && round.round_number > 1)),
    canResume: finished && !archived,
    finalRound:
      event.planned_round_count !== null &&
      round?.round_number === event.planned_round_count,
  };
}

export const validRoundPlan = (count: number | null, minRounds = 1) =>
  count === null || (Number.isSafeInteger(count) && count >= minRounds);

export const validRoundDuration = (minutes: number) =>
  Number.isInteger(minutes) && minutes >= 1 && minutes <= 240;
