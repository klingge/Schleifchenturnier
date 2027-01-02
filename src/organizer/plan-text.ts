import {
  fairRoundTotals,
  fairSchedule,
  type FairRounds,
} from "@/domain/fair-play";

export const counted = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

/** Estimated break between two rounds, only for the overall duration. */
const CHANGEOVER_MINUTES = 5;

/** Playing time as on a clock, such as 1:45. */
export const hours = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
const clock = (minutes: number) => `${hours(minutes)} Std.`;

export type RoundsAndTime = { rounds: number; roundMinutes: number };

/** Pure playing time and the estimated time including the breaks. */
export const bothTimes = ({ rounds, roundMinutes }: RoundsAndTime) => ({
  playing: clock(rounds * roundMinutes),
  overall: clock(
    rounds * (roundMinutes + CHANGEOVER_MINUTES) - CHANGEOVER_MINUTES,
  ),
});

export const gamesText = (games: number, breaks: number) =>
  `${counted(games, "Spiel", "Spiele")}, ${breaks ? counted(breaks, "Pause", "Pausen") : "keine Pause"}`;

const either = new Intl.ListFormat("de", { type: "disjunction" });

/** Whether everybody plays equally often with a number of rounds set by hand. */
export function ownPlanText(
  { courts, players }: { courts: number; players: number },
  rounds: number,
  maxRounds: number,
) {
  const plays = Array<number>(players).fill(0);
  const schedule = fairSchedule(plays, courts, rounds);
  if (schedule)
    return `Für alle gleich: ${gamesText(schedule.gamesPerPlayer, rounds - schedule.gamesPerPlayer)}.`;
  const closest = fairRoundTotals(plays, courts, 0, maxRounds)
    .sort((a, b) => Math.abs(a - rounds) - Math.abs(b - rounds))
    .slice(0, 2)
    .sort((a, b) => a - b);
  return closest.length
    ? `Nicht alle spielen gleich oft. Mit ${either.format(closest.map(String))} Runden geht es auf.`
    : "Nicht alle spielen gleich oft.";
}

/** Whether courts stay empty so that everybody plays equally often. */
export const courtsText = ({
  roundsWithIdleCourts: rounds,
  mostIdleCourts: idle,
}: FairRounds) =>
  rounds
    ? `${rounds}-mal ${idle > 1 ? "Plätze" : "1 Platz"} frei`
    : "Plätze immer voll";
