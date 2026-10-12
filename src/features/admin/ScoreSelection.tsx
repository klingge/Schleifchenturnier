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
import type { ScoreDraft } from "./results/result-model";

export function ScoreSelection({
  court,
  teamA,
  teamB,
  value,
  onChange,
  disabled = false,
}: {
  court: string;
  teamA: string;
  teamB: string;
  value: ScoreDraft;
  onChange(score: ScoreDraft): void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<0 | 1>(0);
  const [first, setFirst] = useState<number | null>(null);
  const [custom, setCustom] = useState(false);
  const [digits, setDigits] = useState("");
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const choose = (number: number) => {
    if (!Number.isFinite(number) || !Number.isInteger(number) || number < 0) {
      setError("Bitte eine gültige ganze Zahl wählen.");
      return;
    }
    setCustom(false);
    setDigits("");
    if (step === 0) {
      setFirst(number);
      setStep(1);
      setError("");
      requestAnimationFrame(() => heading.current?.focus());
      return;
    }
    if (number === first) {
      setError("Kein Unentschieden möglich. Bitte eine andere Zahl wählen.");
      return;
    }
    if (first === null) return;
    onChange({ teamA: first, teamB: number });
    setOpen(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setStep(0);
          setFirst(null);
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
          className="score-select-trigger"
          aria-label={`Spielstand für ${court} wählen`}
        >
          <strong>
            {value.teamA ?? "–"} : {value.teamB ?? "–"}
          </strong>
          <PencilSimple aria-hidden="true" />
          <span>Ergebnis wählen</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="admin-dialog score-selection viewport-dialog sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ergebnis · {court}</DialogTitle>
          <DialogDescription>
            Beide Spielstände wählen. Abbrechen lässt das Ergebnis unverändert.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="score-selection-teams">
            <div data-current={step === 0}>
              <small>Erstes Doppel</small>
              <strong>{teamA}</strong>
              <b>{first ?? "–"}</b>
            </div>
            <div data-current={step === 1}>
              <small>Zweites Doppel</small>
              <strong>{teamB}</strong>
              <b>–</b>
            </div>
          </div>
          <h3 ref={heading} tabIndex={-1}>
            {step === 0
              ? "1. Spielstand für das erste Doppel"
              : "2. Spielstand für das zweite Doppel"}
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
                {Array.from({ length: 13 }, (_, n) => (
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
          {error && (
            <p role="alert" className="score-selection-error">
              {error}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          {step === 1 && (
            <Button
              variant="ghost"
              onClick={() => {
                setStep(0);
                setFirst(null);
                setError("");
                setCustom(false);
              }}
            >
              Erstes Doppel ändern
            </Button>
          )}
          <DialogClose asChild>
            <Button variant="outline">Abbrechen</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
