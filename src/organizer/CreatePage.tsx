import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fairRounds, usableCourts } from "@/domain/fair-play";
import type { EventData } from "@/domain/tournament";
import type { RefreshSession } from "@/features/access/types";
import { api } from "@/lib/api";
import { tilt } from "./board-layout";
import { clearDraft, loadDraft, saveDraft, type Draft } from "./draft";
import {
  Board,
  MainButton,
  TickBox,
  Notice,
  QuietButton,
  Sheet,
} from "./parts";
import {
  bothTimes,
  chosenCourtsText,
  counted,
  courtsReason,
  courtsText,
  gamesText,
  hours,
  ownPlanText,
  recommendedRounds,
  type RoundsAndTime,
} from "./plan-text";
import { SlipPicker } from "./SlipPicker";
import { Stepper } from "./Stepper";

const today = () =>
  new Intl.DateTimeFormat("de-DE", { dateStyle: "long" }).format(new Date());

const suggestedName = () => `Schleifchenturnier, ${today()}`;

const MAX_ROUNDS = 30;
/** What the list of fair numbers of rounds covers. */
const LISTED_MINUTES = [15, 20];
/** Shortest and longest playing time in the list, without the breaks. */
const SHORTEST = 60;
const LONGEST = 240;
const MAX_COURTS = 13;
const MAX_PEOPLE = 100;

type Step = "people" | "courts" | "time";

/**
 * A new tournament, one question after the other: who is there, how many
 * courts, how long. The last page lists every number of rounds that is fair to
 * all, or one sets rounds and minutes by hand.
 */
export function CreatePage({
  refreshSession,
  logout,
}: {
  /** Only organizers: their key is bound to the tournament they create. */
  refreshSession?: RefreshSession;
  logout?(): Promise<boolean>;
}) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>(loadDraft);
  const [step, setStep] = useState<Step>("people");
  const [chosen, setChosen] = useState<RoundsAndTime | null>(null);
  /** Set by hand instead of choosing from the list. */
  const [byHand, setByHand] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const people = draft.people.filter((slip) => slip.active);
  const fillable = Math.max(1, usableCourts(people.length, MAX_COURTS));
  const courts = draft.courts.length;
  const fair = useMemo(
    () =>
      fairRounds(
        people.length,
        courts,
        Math.ceil(SHORTEST / Math.max(...LISTED_MINUTES)),
        Math.floor(LONGEST / Math.min(...LISTED_MINUTES)),
      ),
    [people.length, courts],
  );

  useEffect(() => saveDraft(draft), [draft]);

  const change = (values: (current: Draft) => Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...values(current) }));
    // Other people or courts make other numbers of rounds fair.
    setChosen(null);
    setByHand(false);
  };
  const changePeople = (update: (slips: Draft["people"]) => Draft["people"]) =>
    change((current) => ({ people: update(current.people) }));

  const toggleCourt = (number: number) =>
    change(({ courts: numbers }) => ({
      courts: numbers.includes(number)
        ? numbers.filter((item) => item !== number)
        : [...numbers, number].sort((a, b) => a - b),
    }));

  async function create() {
    if (pending || !chosen) return;
    setPending(true);
    setError("");
    try {
      const { event } = await api<EventData>("/admin/events", {
        method: "POST",
        body: JSON.stringify({
          name: draft.name?.trim() || suggestedName(),
          durationMinutes: chosen.roundMinutes,
          plannedRoundCount: chosen.rounds,
          courts: draft.courts,
          players: people.map((slip) => slip.name),
        }),
      });
      clearDraft();
      // The new session leads an organizer to the tournament by itself.
      if (refreshSession) await refreshSession();
      else void navigate(`/admin/events/${event.id}`);
    } catch (cause) {
      // Another device may already have used the key, or the answer may have
      // been lost. Look for the tournament before offering another attempt.
      if (refreshSession) {
        try {
          const session = await refreshSession();
          if (!session.authenticated) return;
          if (session.role === "organizer" && session.eventId) {
            clearDraft();
            void navigate(`/admin/events/${session.eventId}`, {
              replace: true,
            });
            return;
          }
        } catch {
          // Still offline: the page stays available for another attempt.
        }
      }
      setError((cause as Error).message);
    } finally {
      setPending(false);
    }
  }

  const leave = refreshSession ? (
    <QuietButton
      disabled={pending}
      onClick={() =>
        void logout?.().then((done) => {
          if (done) clearDraft();
        })
      }
    >
      Abmelden
    </QuietButton>
  ) : (
    <a className="knopf" href="/admin">
      Alle Turniere
    </a>
  );
  const notice = <Notice text={error} onClose={() => setError("")} />;

  if (step === "people")
    return (
      <Board>
        <SlipPicker
          title="Wer spielt mit?"
          slips={draft.people}
          hint={people.length ? String(people.length) : ""}
          notes={
            people.length < 4
              ? "Schreib alle Namen auf, mindestens vier."
              : `${people.length} Teilnehmer. Wer doch nicht spielt: Zettel antippen.`
          }
          placeholder="Name"
          inputLabel="Name"
          states={{ on: "spielt mit", off: "spielt nicht mit" }}
          limit={MAX_PEOPLE}
          locked={false}
          done="Weiter"
          doneDisabled={people.length < 4}
          extra={leave}
          onDone={() => setStep("courts")}
          onAdd={(name) => {
            changePeople((slips) => [
              ...slips,
              { id: `neu:${name}`, name, active: true },
            ]);
            return Promise.resolve(true);
          }}
          onToggle={(slip) =>
            changePeople((slips) =>
              slips.map((item) =>
                item.id === slip.id ? { ...item, active: !item.active } : item,
              ),
            )
          }
          onRename={(slip, name) => {
            changePeople((slips) =>
              slips.map((item) =>
                item.id === slip.id
                  ? { ...item, id: `neu:${name}`, name }
                  : item,
              ),
            );
            return Promise.resolve(true);
          }}
        />
        {notice}
      </Board>
    );

  if (step === "courts")
    return (
      <Board>
        <Sheet title={<h1 className="titel">Welche Plätze?</h1>}>
          <div className="liste platzzahlen" role="group" aria-label="Plätze">
            {Array.from({ length: MAX_COURTS }, (_, index) => index + 1).map(
              (number) => (
                <button
                  key={number}
                  type="button"
                  className="platzzahl"
                  aria-label={`Platz ${number}`}
                  aria-pressed={draft.courts.includes(number)}
                  onClick={() => toggleCourt(number)}
                >
                  <span
                    className="zettel"
                    style={{ transform: `rotate(${tilt(number)}deg)` }}
                  >
                    {number}
                    <TickBox ticked={draft.courts.includes(number)} />
                  </span>
                </button>
              ),
            )}
          </div>
        </Sheet>
        <div className="unten">
          <MainButton disabled={!courts} onClick={() => setStep("time")}>
            Weiter
          </MainButton>
          <p className="notiz" aria-live="polite">
            {chosenCourtsText(draft.courts, people.length, fillable)}
          </p>
          <div className="zweit">
            <QuietButton onClick={() => setStep("people")}>Zurück</QuietButton>
          </div>
        </div>
      </Board>
    );

  const times = chosen && bothTimes(chosen);
  const recommended = recommendedRounds(fair);
  const listed =
    !byHand && fair.find((option) => option.rounds === chosen?.rounds);
  return (
    <Board>
      <Sheet
        title={
          <h1 className="titel">
            {byHand ? "Selbst einstellen" : "Wie viele Runden?"}
          </h1>
        }
      >
        <div className="eingabe">
          <input
            className="feld"
            aria-label="Name des Turniers"
            placeholder="Wie heißt das Turnier?"
            value={draft.name ?? suggestedName()}
            maxLength={100}
            autoComplete="off"
            enterKeyHint="done"
            disabled={pending}
            onChange={({ target }) =>
              setDraft((current) => ({ ...current, name: target.value }))
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
          />
        </div>
        {byHand && chosen ? (
          <>
            <Stepper
              label="Runden"
              value={chosen.rounds}
              min={1}
              max={MAX_ROUNDS}
              disabled={pending}
              onChange={(rounds) => setChosen({ ...chosen, rounds })}
            />
            <Stepper
              label="Min. je Runde"
              value={chosen.roundMinutes}
              min={1}
              max={240}
              disabled={pending}
              onChange={(roundMinutes) =>
                setChosen({ ...chosen, roundMinutes })
              }
            />
            <p className="liste text" aria-live="polite">
              {ownPlanText(
                { courts, players: people.length },
                chosen.rounds,
                MAX_ROUNDS,
              )}
            </p>
          </>
        ) : (
          <>
            <h2 className="balken fair-kopf">
              <span>Alle spielen gleich oft</span>
              {LISTED_MINUTES.map((minutes) => (
                <span key={minutes}>{minutes} Min.</span>
              ))}
            </h2>
            <div className="liste">
              {fair.map((option) => (
                <div
                  key={option.rounds}
                  className="fair"
                  role="group"
                  aria-label={counted(option.rounds, "Runde", "Runden")}
                >
                  <span>
                    <b>
                      {counted(option.rounds, "Runde", "Runden")}
                      {recommended.has(option.rounds) && (
                        <span className="empfohlen">empfohlen</span>
                      )}
                    </b>
                    <i>
                      {gamesText(
                        option.gamesPerPlayer,
                        option.rounds - option.gamesPerPlayer,
                      )}
                    </i>
                    <em>{courtsText(option)}</em>
                  </span>
                  {LISTED_MINUTES.map((roundMinutes) => {
                    const total = option.rounds * roundMinutes;
                    if (total < SHORTEST || total > LONGEST)
                      return <span key={roundMinutes} />;
                    const picked =
                      chosen?.rounds === option.rounds &&
                      chosen.roundMinutes === roundMinutes;
                    return (
                      <button
                        key={roundMinutes}
                        type="button"
                        className="fair-zeit"
                        aria-label={`${option.rounds} Runden mit ${roundMinutes} Minuten`}
                        aria-pressed={picked}
                        disabled={pending}
                        onClick={() =>
                          setChosen({ rounds: option.rounds, roundMinutes })
                        }
                      >
                        {hours(total)}
                        <TickBox ticked={picked} />
                      </button>
                    );
                  })}
                </div>
              ))}
              {fair.length === 0 && (
                <p className="text">
                  Zwischen 1 und 4 Stunden geht es mit {people.length}{" "}
                  Teilnehmern auf {counted(courts, "Platz", "Plätzen")} nicht
                  auf. Ändere die Plätze oder stell die Runden selbst ein.
                </p>
              )}
            </div>
          </>
        )}
      </Sheet>
      <div className="unten">
        <MainButton disabled={!chosen || pending} onClick={() => void create()}>
          <span>{pending ? "Moment …" : "Fertig"}</span>
          {times && (
            <span className="zeiten">
              <b>{times.playing} Spielzeit</b>
              <small>mit Pausen ca. {times.overall}</small>
            </span>
          )}
        </MainButton>
        <p className="notiz">
          {listed
            ? courtsReason(listed)
            : chosen || !fair.length
              ? `${people.length} Teilnehmer, ${counted(courts, "Platz", "Plätze")}`
              : "Tippe die Spielzeit an, die dir passt."}
        </p>
        <div className="zweit">
          <QuietButton
            disabled={pending}
            onClick={() => {
              setByHand(!byHand);
              // Back in the list nothing is chosen that it does not show.
              setChosen(
                byHand ? null : (chosen ?? { rounds: 6, roundMinutes: 20 }),
              );
            }}
          >
            {byHand ? "Zur Liste" : "Selbst einstellen"}
          </QuietButton>
          <QuietButton disabled={pending} onClick={() => setStep("courts")}>
            Zurück
          </QuietButton>
        </div>
      </div>
      {notice}
    </Board>
  );
}
