import { getEventPolicy } from "@/domain/event-rules";
import {
  countPlays,
  fairRoundTotals,
  fairSchedule,
  fairStops,
  usableCourts,
} from "@/domain/fair-play";
import {
  confirmedWinner,
  type EventData,
  type Round,
} from "@/domain/tournament";

/** The one next step, always written on the glass. */
export type Step =
  | "people"
  | "courts"
  | "draw"
  | "start"
  | "running"
  | "paused"
  | "over"
  | "stamp"
  | "ranking";

/** Seconds until the end; negative once the time is up. */
export function secondsLeft(round: Round, now = Date.now()) {
  if (!round.expires_at || round.state === "published")
    return round.duration_seconds;
  const reference =
    round.state === "paused" && round.paused_at
      ? Date.parse(round.paused_at)
      : now;
  return Math.min(
    round.duration_seconds,
    (Date.parse(round.expires_at) - reference) / 1000,
  );
}

export const openMatches = (round: Round | null) =>
  round?.matches.filter((match) => !confirmedWinner(match)).length ?? 0;

export function roundStatus(data: EventData, left: number) {
  const round = data.currentRound;
  const policy = getEventPolicy(data.event, round);
  const open = openMatches(round);
  const scored = Boolean(round) && round!.state !== "published" && open === 0;
  const step = ((): Step => {
    if (policy.configurationLocked) return "ranking";
    if (round?.state === "published") return "start";
    if (round && !scored) {
      if (round.state === "results") return "stamp";
      if (left <= 0) return "over";
      return round.state === "paused" ? "paused" : "running";
    }
    if (round && policy.finalRound) return "ranking";
    if (data.players.filter((player) => player.active).length < 4)
      return "people";
    if (!data.courts.some((court) => court.active)) return "courts";
    return "draw";
  })();
  /** The tournament may end now, without losing a result. */
  const canFinish = !policy.configurationLocked && (scored || policy.canFinish);
  return { step, open, scored, canFinish, policy };
}

export function statusText(
  data: EventData,
  { step, open, policy }: ReturnType<typeof roundStatus>,
) {
  const round = data.currentRound;
  const started = round && open < round.matches.length;
  if (policy.archived) return "Archiviert";
  if (policy.finished) return "Endstand";
  if (step === "over") return "Zeit ist um!";
  if (step === "start") return "Auf die Plätze!";
  if (step === "people") return "Erst die Teilnehmer";
  if (step === "courts") return "Erst die Plätze";
  if (step === "ranking") return "Geschafft!";
  if (step === "draw") return round ? "Alles fertig" : "Alle im Glas";
  if (step === "running" && !started) return "Runde läuft";
  if (step === "paused" && !started) return "Angehalten";
  return open === 1 ? "Noch 1 Platz" : `Noch ${open} Plätze`;
}

const either = new Intl.ListFormat("de", { type: "disjunction" });
const list = (rounds: number[]) =>
  either.format(rounds.slice(0, 2).map(String));

/**
 * Whether everybody will have played equally often, and if not, with how many
 * rounds they would. Null while there are too few people or courts.
 */
function fairness(data: EventData, plannedRounds: number | null) {
  // A drawn round counts as played: changes only apply from the next one.
  const { rounds } = data;
  const active = data.players.filter((player) => player.active);
  const courts = data.courts.filter((court) => court.active).length;
  const plays = [
    ...countPlays(
      active.map((player) => player.id),
      rounds,
    ).values(),
  ];
  const usable = usableCourts(plays.length, courts);
  if (usable < 1) return null;
  const even = plays.every((count) => count === plays[0]);
  if (even && usable * 4 === plays.length) return { fair: true, totals: [] };
  if (plannedRounds === null)
    return { fair: false, totals: fairStops(plays, courts, rounds.length) };
  const left = plannedRounds - rounds.length;
  const fair =
    left < 1 ? even : fairSchedule(plays, courts, left, plannedRounds) !== null;
  return {
    fair,
    totals: fair ? [] : fairRoundTotals(plays, courts, rounds.length),
  };
}

/** Says in one short line whether everybody will have played equally often. */
export function fairnessNote(
  data: EventData,
  plannedRounds = data.event.planned_round_count,
) {
  const result = fairness(data, plannedRounds);
  if (!result) return "";
  if (result.fair) return "Alle spielen gleich oft.";
  if (!result.totals.length) return "Nicht alle spielen gleich oft.";
  return plannedRounds === null
    ? `Gleich oft gespielt: nach Runde ${list(result.totals)}.`
    : `Gleich oft geht es mit ${list(result.totals)} Runden auf.`;
}

/**
 * The number of rounds closest to the plan with which everybody plays equally
 * often again, or null if the plan is fine or nothing helps.
 */
export function betterRoundCount(data: EventData) {
  const planned = data.event.planned_round_count;
  if (planned === null || roundStatus(data, 0).policy.configurationLocked)
    return null;
  const distance = (total: number) => Math.abs(total - planned);
  return (fairness(data, planned)?.totals ?? []).reduce<number | null>(
    (best, total) =>
      best === null || distance(total) < distance(best) ? total : best,
    null,
  );
}
