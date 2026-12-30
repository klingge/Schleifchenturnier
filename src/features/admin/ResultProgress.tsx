import {
  CheckCircle,
  ArrowClockwise,
  WarningCircle,
} from "@phosphor-icons/react";
import { Ribbon } from "@/features/tournament/Ribbons";
import { Progress } from "@/components/ui/progress";
import type { RoundResultEntry } from "./results/use-round-results";

export function ResultProgress({
  entries,
  total,
  roundNumber,
  children,
}: {
  entries: ReadonlyMap<string, RoundResultEntry>;
  total: number;
  roundNumber?: number;
  children?: React.ReactNode;
}) {
  const results = [...entries.values()];
  const recorded = results.filter(
    (entry) => entry.persistence === "saved",
  ).length;
  const failed = results.some((entry) => entry.persistence === "failed");
  const saving = results.some((entry) =>
    ["saving", "dirty"].includes(entry.persistence),
  );
  const complete = total > 0 && recorded === total;
  const label = total
    ? `${recorded} von ${total} ${total === 1 ? "Platz" : "Plätzen"} fertig`
    : "Keine Plätze in dieser Runde";
  const percent = total ? (recorded / total) * 100 : 0;

  return (
    <div className="result-progress" data-complete={complete}>
      <div className="result-progress-summary" role="status" aria-live="polite">
        <strong>
          {roundNumber && <Ribbon roundNumber={roundNumber} />}
          {label}
        </strong>
        {failed ? (
          <span className="result-progress-feedback failed">
            <WarningCircle aria-hidden="true" />
            Speichern fehlgeschlagen. Am betroffenen Platz erneut versuchen.
          </span>
        ) : saving ? (
          <span className="result-progress-feedback">
            <ArrowClockwise className="is-spinning" aria-hidden="true" />
            Ergebnisse werden gespeichert…
          </span>
        ) : complete ? (
          <span className="result-progress-feedback complete">
            <CheckCircle weight="fill" aria-hidden="true" />
            Alle Ergebnisse gespeichert
          </span>
        ) : null}
      </div>
      <Progress
        value={percent}
        aria-valuenow={percent}
        aria-valuetext={label}
        aria-label="Gespeicherte Ergebnisse dieser Runde"
      />
      {children}
    </div>
  );
}
