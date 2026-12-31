import {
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

/** Pure playing time and the estimated time including the breaks. */
export const bothTimes = ({ rounds, totalMinutes }: TournamentPlan) => ({
  playing: clock(totalMinutes),
  overall: clock(totalMinutes + (rounds - 1) * CHANGEOVER_MINUTES),
});

export const halfHours = (minutes: number) =>
  `${Math.floor(minutes / 60)}${minutes % 60 ? "½" : ""} Std.`;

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
