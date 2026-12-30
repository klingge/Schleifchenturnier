import {
  usableCourts,
  type PlanInput,
  type TournamentPlan,
} from "@/domain/fair-play";

export const counted = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

/** Rounded to five minutes: the total is only an estimate. */
export function roughTime(minutes: number) {
  const rounded = Math.round(minutes / 5) * 5;
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return [hours && `${hours} Std.`, rest && `${rest} Min.`]
    .filter(Boolean)
    .join(" ");
}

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
      playersDelta && `geht mit ${plan.players} statt ${input.players} Leuten`,
      durationDelta &&
        `${roughTime(Math.max(5, Math.abs(durationDelta)))} ${durationDelta > 0 ? "länger" : "kürzer"}`,
      idle &&
        `in ${counted(idle, "Runde", "Runden")} ${several ? "Plätze" : "1 Platz"} frei`,
    ]
      .filter(Boolean)
      .join(", ") || "passt genau"
  );
}
