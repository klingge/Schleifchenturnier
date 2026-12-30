import { useRef, useState } from "react";
import { PencilSimple } from "@phosphor-icons/react";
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
import type { Winner } from "@/domain/tournament";
import type { WinnerDraft } from "./results/result-model";

export function WinnerSelection({
  court,
  teamA,
  teamB,
  value,
  onSave,
  triggerLabel,
  compact = false,
  fullCardTrigger = false,
}: {
  court: string;
  teamA: string;
  teamB: string;
  value: WinnerDraft;
  onSave(winner: Winner): Promise<void>;
  triggerLabel?: string;
  compact?: boolean;
  fullCardTrigger?: boolean;
}) {
  const names = { teamA, teamB };
  const action = value ? "bearbeiten" : "eintragen";
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<WinnerDraft>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  async function save() {
    if (submitting.current || !draft) return;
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
          setDraft(value);
          setError("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className={
            compact
              ? "history-edit"
              : fullCardTrigger && !value
                ? "score-select-trigger is-full-card-trigger"
                : "score-select-trigger"
          }
          aria-label={triggerLabel ?? `Ergebnis für ${court} ${action}`}
        >
          <PencilSimple aria-hidden="true" />
          <span>
            {compact
              ? "Bearbeiten"
              : value
                ? `Sieger: ${names[value]}`
                : "Ergebnis eintragen"}
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent
        className="admin-dialog score-selection viewport-dialog sm:max-w-lg"
        showCloseButton={!saving}
      >
        <DialogHeader>
          <DialogTitle>Ergebnis · {court}</DialogTitle>
          <DialogDescription>Welches Doppel hat gewonnen?</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <fieldset disabled={saving} className="score-selection-fields">
            <div className="score-selection-teams">
              {(["teamA", "teamB"] as const).map((id) => (
                <Button
                  key={id}
                  variant="outline"
                  aria-pressed={draft === id}
                  aria-label={`${names[id]} als Sieger wählen`}
                  onClick={() => {
                    setDraft(id);
                    setError("");
                  }}
                >
                  <small>
                    {id === "teamA" ? "Erstes Doppel" : "Zweites Doppel"}
                  </small>
                  <strong>{names[id]}</strong>
                </Button>
              ))}
            </div>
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
          <Button disabled={saving || !draft} onClick={() => void save()}>
            {saving ? "Speichert…" : "Ergebnis speichern"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
