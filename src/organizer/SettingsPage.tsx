import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "./app-context";
import { MainButton, QuietButton, Sheet } from "./parts";
import { fairnessNote, roundStatus } from "./round-status";
import { Stepper } from "./Stepper";

const MAX_ROUNDS = 30;

export function SettingsPage() {
  const { tournament, base } = useApp();
  const { data } = tournament;
  const { event, currentRound: round } = data;
  const navigate = useNavigate();
  const { policy } = roundStatus(data, 0);
  const locked = policy.configurationLocked;
  // The state one started from: somebody else's change is never overwritten.
  const [started, setStarted] = useState(event);
  const [name, setName] = useState(event.name);
  const [minutes, setMinutes] = useState(
    event.default_round_duration_seconds / 60,
  );
  const [rounds, setRounds] = useState(event.planned_round_count);
  const [busy, setBusy] = useState(false);
  const body = {
    ...(name.trim() && name.trim() !== started.name && { name: name.trim() }),
    ...(minutes * 60 !== started.default_round_duration_seconds && {
      durationMinutes: minutes,
    }),
    ...(rounds !== started.planned_round_count && {
      plannedRoundCount: rounds,
    }),
  };
  const changed = Object.keys(body).length > 0;

  async function save() {
    if (!changed) return navigate(`${base}/mehr`);
    setBusy(true);
    const saved = await tournament.change({
      path: `/admin/events/${event.id}`,
      method: "PATCH",
      body: { ...body, expectedRevision: started.revision },
    });
    setBusy(false);
    if (saved) void navigate(`${base}/mehr`);
    // After a conflict the next attempt builds on what is saved now.
    else if (tournament.latest.current) setStarted(tournament.latest.current);
  }

  return (
    <>
      <Sheet title={<h1 className="titel">Runden und Zeit</h1>}>
        <div className="eingabe">
          <input
            className="feld"
            aria-label="Name des Turniers"
            value={name}
            maxLength={100}
            autoComplete="off"
            disabled={locked || busy}
            onChange={(change) => setName(change.target.value)}
          />
        </div>
        <div className="liste">
          <Stepper
            label="Runden"
            value={rounds ?? MAX_ROUNDS}
            text={rounds === null ? "offen" : String(rounds)}
            width={rounds === null ? 80 : 50}
            min={policy.minRounds}
            max={Math.max(MAX_ROUNDS, policy.minRounds)}
            disabled={locked || busy || rounds === null}
            onChange={setRounds}
          />
          <button
            type="button"
            className="zeile"
            aria-pressed={rounds === null}
            disabled={locked || busy}
            onClick={() =>
              setRounds(
                rounds === null
                  ? Math.max(started.planned_round_count ?? 1, policy.minRounds)
                  : null,
              )
            }
          >
            Ende offen lassen
            <i>{rounds === null ? "ja" : "nein"}</i>
          </button>
          <Stepper
            label="Min. je Runde"
            value={minutes}
            min={1}
            max={240}
            disabled={locked || busy}
            onChange={setMinutes}
          />
        </div>
      </Sheet>
      <div className="unten">
        <MainButton disabled={busy} onClick={() => void save()}>
          {changed ? "Speichern" : "Zurück"}
        </MainButton>
        <p className="notiz" aria-live="polite">
          {locked
            ? "Das Turnier ist beendet."
            : minutes * 60 !== started.default_round_duration_seconds && round
              ? `Die neue Zeit gilt ab Runde ${round.round_number + 1}.`
              : fairnessNote(data, rounds)}
        </p>
        {changed && (
          <div className="zweit">
            <QuietButton
              disabled={busy}
              onClick={() => void navigate(`${base}/mehr`)}
            >
              Doch nicht
            </QuietButton>
          </div>
        )}
      </div>
    </>
  );
}
