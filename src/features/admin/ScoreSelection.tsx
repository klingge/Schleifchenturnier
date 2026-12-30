import { useRef, useState } from "react";
import { Backspace, PencilSimple } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  validateScore,
  type ScoreDraft,
  type ScoreTeam,
} from "./results/result-model";

export function ScoreSelection({
  court,
  teamA,
  teamB,
  value,
  onSave,
  triggerLabel,
  compact = false,
  disabled = false,
  fullCardTrigger = false,
}: {
  court: string;
  teamA: string;
  teamB: string;
  value: ScoreDraft;
  onSave(score: ScoreDraft): Promise<void>;
  triggerLabel?: string;
  compact?: boolean;
  disabled?: boolean;
  fullCardTrigger?: boolean;
}) {
  const hasResult = validateScore(value) === "valid";
  const action = hasResult ? "bearbeiten" : "eintragen";
  const expandsToCard = fullCardTrigger && !hasResult && !disabled;
  const [open, setOpen] = useState(false);
  const [team, setTeam] = useState<ScoreTeam>("teamA");
  const [draft, setDraft] = useState<ScoreDraft>({ teamA: null, teamB: null });
  const [custom, setCustom] = useState(false);
  const [digits, setDigits] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const choose = (number: number) => {
    if (!Number.isFinite(number) || !Number.isInteger(number) || number < 0) {
      setError("Bitte eine gültige ganze Zahl wählen.");
      return;
    }
    setCustom(false);
    setDigits("");
    const next = { ...draft, [team]: number };
    setDraft(next);
    const other = team === "teamA" ? "teamB" : "teamA";
    if (next[other] === null) {
      setTeam(other);
      setError("");
      requestAnimationFrame(() => heading.current?.focus());
      return;
    }
    if (next.teamA === next.teamB) {
      setError("Kein Unentschieden möglich. Bitte eine andere Zahl wählen.");
      return;
    }
    setError("");
  };
  async function save() {
    if (submitting.current || validateScore(draft) !== "valid") return;
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      await onSave(draft);
      setOpen(false);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Das Ergebnis konnte nicht gespeichert werden. Bitte versuche es erneut.",
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (submitting.current) return;
        setOpen(next);
        if (next) {
          setTeam("teamA");
          setDraft({ ...value });
          setCustom(false);
          setDigits("");
          setError("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={
            compact
              ? "history-edit"
              : expandsToCard
                ? "score-select-trigger is-full-card-trigger"
                : "score-select-trigger"
          }
          aria-label={triggerLabel ?? `Ergebnis für ${court} ${action}`}
        >
          {!compact && (
            <strong>
              {value.teamA ?? "–"} : {value.teamB ?? "–"}
            </strong>
          )}
          <PencilSimple aria-hidden="true" />
          <span>{compact ? "Bearbeiten" : `Ergebnis ${action}`}</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        className="admin-dialog score-selection viewport-dialog sm:max-w-lg"
        showCloseButton={!saving}
      >
        <DialogHeader>
          <DialogTitle>Ergebnis · {court}</DialogTitle>
          <DialogDescription>
            Beide Spielstände wählen und gemeinsam speichern.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <fieldset disabled={saving} className="score-selection-fields">
            <div className="score-selection-teams">
              {(["teamA", "teamB"] as const).map((id) => (
                <Button
                  key={id}
                  variant="outline"
                  className="score-team-choice"
                  aria-pressed={team === id}
                  aria-label={`Spielstand für ${id === "teamA" ? teamA : teamB} wählen`}
                  onClick={() => {
                    setTeam(id);
                    setCustom(false);
                    setDigits("");
                  }}
                >
                  <small>
                    {id === "teamA" ? "Erstes Doppel" : "Zweites Doppel"}
                  </small>
                  <strong>{id === "teamA" ? teamA : teamB}</strong>
                  <b>{draft[id] ?? "–"}</b>
                </Button>
              ))}
            </div>
            <h3 ref={heading} tabIndex={-1}>
              {team === "teamA"
                ? "Spielstand für das erste Doppel"
                : "Spielstand für das zweite Doppel"}
            </h3>
            {custom ? (
              <>
                <output className="digit-output" aria-live="polite">
                  {digits || "0"}
                </output>
                <div className="digit-pad">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
                    <Button
                      key={n}
                      variant="outline"
                      onClick={() => {
                        setDigits((d) => (d === "0" ? "" : d) + n);
                        setError("");
                      }}
                    >
                      {n}
                    </Button>
                  ))}
                  <Button
                    variant="outline"
                    aria-label="Letzte Ziffer löschen"
                    onClick={() => setDigits((d) => d.slice(0, -1))}
                  >
                    <Backspace />
                  </Button>
                  <Button onClick={() => choose(Number(digits || "0"))}>
                    Übernehmen
                  </Button>
                </div>
                <Button variant="ghost" onClick={() => setCustom(false)}>
                  Zur Zahlenauswahl
                </Button>
              </>
            ) : (
              <>
                <div className="score-number-grid">
                  {Array.from({ length: 7 }, (_, n) => (
                    <Button variant="outline" key={n} onClick={() => choose(n)}>
                      {n}
                    </Button>
                  ))}
                </div>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setCustom(true);
                    setDigits("");
                  }}
                >
                  Weitere Zahlen
                </Button>
              </>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="score-selection-error">
              {error}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={saving}>
              Abbrechen
            </Button>
          </DialogClose>
          <Button
            disabled={saving || custom || validateScore(draft) !== "valid"}
            onClick={() => void save()}
          >
            {saving ? "Speichert…" : "Ergebnis speichern"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
