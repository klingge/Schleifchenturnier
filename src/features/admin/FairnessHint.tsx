import {
  courtsForNextRound,
  fairRoundTotals,
  fairSchedule,
  fairStops,
  usableCourts,
} from "@/domain/fair-play";

const either = new Intl.ListFormat("de", { type: "disjunction" });
const list = (rounds: number[]) =>
  either.format(rounds.slice(0, 3).map(String));

/** Sagt vor der Auslosung, wann alle gleich oft gespielt haben. */
export function FairnessHint({
  plays,
  courts,
  completedRounds,
  plannedRounds,
}: {
  plays: number[];
  courts: number;
  completedRounds: number;
  plannedRounds: number | null;
}) {
  const usable = usableCourts(plays.length, courts);
  if (usable < 1) return null;
  const nobodySitsOut =
    usable * 4 === plays.length && plays.every((count) => count === plays[0]);
  if (nobodySitsOut) return null;

  let text: string;
  if (plannedRounds === null) {
    const stops = fairStops(plays, courts, completedRounds);
    const totals = fairRoundTotals(plays, courts, completedRounds);
    text = stops.length
      ? `Alle haben gleich oft gespielt, wenn du nach Runde ${list(stops)} aufhörst.`
      : totals.length
        ? `Alle spielen gleich oft, wenn du in den Einstellungen ${list(totals)} Runden festlegst.`
        : "In den nächsten 12 Runden geht es nicht auf, dass alle gleich oft spielen.";
  } else if (
    fairSchedule(plays, courts, plannedRounds - completedRounds, plannedRounds)
  ) {
    const next = courtsForNextRound(
      plays,
      courts,
      completedRounds,
      plannedRounds,
    );
    text = `Nach Runde ${plannedRounds} haben alle gleich oft gespielt.`;
    if (next < usable)
      text += ` Dafür werden in der nächsten Runde nur ${next} statt ${usable} Plätze belegt.`;
  } else {
    const totals = fairRoundTotals(plays, courts, completedRounds);
    text = `Nach Runde ${plannedRounds} haben nicht alle gleich oft gespielt.`;
    if (totals.length)
      text += ` Mit ${list(totals)} Runden geht es auf. Das kannst du in den Einstellungen ändern.`;
  }
  return <p className="publication-hint">{text}</p>;
}
