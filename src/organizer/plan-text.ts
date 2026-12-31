import {
  fairRoundTotals,
  fairSchedule,
  usableCourts,
  type PlanInput,
  type TournamentPlan,
} from "@/domain/fair-play";

export const counted = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

function playingTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} Std.`, rest && `${rest} Min.`]
    .filter(Boolean)
    .join(" ");
}

/** Estimated break between two rounds, only for the overall duration. */
const CHANGEOVER_MINUTES = 5;

const clock = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")} Std.`;

export type RoundsAndTime = { rounds: number; roundMinutes: number };

/** Pure playing time and the estimated time including the breaks. */
export const bothTimes = ({ rounds, roundMinutes }: RoundsAndTime) => ({
  playing: clock(rounds * roundMinutes),
  overall: clock(
    rounds * (roundMinutes + CHANGEOVER_MINUTES) - CHANGEOVER_MINUTES,
  ),
});

export const halfHours = (minutes: number) =>
  `${Math.floor(minutes / 60)}${minutes % 60 ? "½" : ""} Std.`;

export const gamesText = (games: number, breaks: number) =>
  `${counted(games, "Spiel", "Spiele")} für alle, ${breaks ? counted(breaks, "Pause", "Pausen") : "keine Pause"}`;

const either = new Intl.ListFormat("de", { type: "disjunction" });

/** Whether everybody plays equally often with a number of rounds set by hand. */
export function ownPlanText(
  { courts, players }: Pick<PlanInput, "courts" | "players">,
  rounds: number,
  maxRounds: number,
) {
  const plays = Array<number>(players).fill(0);
  const schedule = fairSchedule(plays, courts, rounds);
  if (schedule)
    return gamesText(schedule.gamesPerPlayer, rounds - schedule.gamesPerPlayer);
  const closest = fairRoundTotals(plays, courts, 0, maxRounds)
    .sort((a, b) => Math.abs(a - rounds) - Math.abs(b - rounds))
    .slice(0, 2)
    .sort((a, b) => a - b);
  return closest.length
    ? `Nicht alle spielen gleich oft. Mit ${either.format(closest.map(String))} Runden geht es auf.`
    : "Nicht alle spielen gleich oft.";
}

/** What a plan costs, the way one would note it in the margin. */
export function planCost(plan: TournamentPlan, input: PlanInput) {
  const { durationDelta, playersDelta } = plan.tradeoffs;
  const full = usableCourts(plan.players, input.courts);
  const idle = plan.courtsPerRound.filter((used) => used < full).length;
  const several = plan.courtsPerRound.some((used) => used < full - 1);
  return (
    [
      playersDelta &&
        `geht mit ${plan.players} statt ${input.players} Teilnehmern`,
      durationDelta &&
        `${playingTime(Math.abs(durationDelta))} ${durationDelta > 0 ? "länger" : "kürzer"}`,
      idle &&
        `in ${counted(idle, "Runde", "Runden")} ${several ? "Plätze" : "1 Platz"} frei`,
    ]
      .filter(Boolean)
      .join(", ") || "passt"
  );
}
