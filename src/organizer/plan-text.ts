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

/** How much pure playing time a different number of rounds adds or saves. */
export function timeChange(from: number, to: number, roundMinutes: number) {
  const minutes = Math.abs(to - from) * roundMinutes;
  return `${to > from ? "+" : "−"}${minutes < 60 ? `${minutes} Min.` : clock(minutes)} Spielzeit`;
}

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
    ? `in ${counted(rounds, "Runde", "Runden")} ${idle > 1 ? "Plätze" : "1 Platz"} leer`
    : "immer alle Plätze besetzt";

/**
 * The options that make the best use of the courts: those that always fill
 * them, or else those that leave the smallest share empty.
 */
export function recommendedRounds(options: FairRounds[]) {
  const used = ({ courtsPerRound, rounds }: FairRounds) =>
    courtsPerRound.reduce((sum, courts) => sum + courts, 0) / rounds;
  const best = Math.max(...options.map(used));
  return new Set(
    options.filter((option) => used(option) === best).map((o) => o.rounds),
  );
}

/** The same in a whole sentence, once somebody has chosen it. */
export const courtsReason = ({
  roundsWithIdleCourts: rounds,
  mostIdleCourts: idle,
}: FairRounds) =>
  rounds
    ? `Damit alle gleich oft spielen, ${idle > 1 ? "bleiben" : "bleibt"} in ${counted(rounds, "Runde", "Runden")} ${idle > 1 ? "Plätze" : "ein Platz"} leer.`
    : "Alle spielen gleich oft, und kein Platz bleibt leer.";

const all = new Intl.ListFormat("de", { type: "conjunction" });

/** Names the chosen courts and says how many the people can fill. */
export function chosenCourtsText(
  courts: number[],
  people: number,
  fillable: number,
) {
  if (!courts.length) return "Tippe alle Plätze an, auf denen ihr spielt.";
  const chosen = `Platz ${all.format(courts.map(String))}.`;
  const places = counted(fillable, "Platz", "Plätze");
  return courts.length === fillable
    ? chosen
    : `${chosen} ${people} Teilnehmer füllen ${courts.length > fillable ? "nur " : ""}${places}.`;
}
