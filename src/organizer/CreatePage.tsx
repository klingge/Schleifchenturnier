import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { suggestPlans, usableCourts } from "@/domain/fair-play";
import type { EventData } from "@/domain/tournament";
import type { RefreshSession } from "@/features/access/types";
import { api } from "@/lib/api";
import { tilt } from "./board-layout";
import { clearDraft, loadDraft, saveDraft, type Draft } from "./draft";
import { Board, cx, MainButton, Notice, QuietButton, Sheet } from "./parts";
import {
  bothTimes,
  counted,
  gamesText,
  halfHours,
  ownPlanText,
  planCost,
  type RoundsAndTime,
} from "./plan-text";
import { SlipPicker } from "./SlipPicker";
import { Stepper } from "./Stepper";

const today = () =>
  new Intl.DateTimeFormat("de-DE", { dateStyle: "long" }).format(new Date());

const MAX_ROUNDS = 30;
const MAX_COURTS = 13;
const MAX_PEOPLE = 100;

type Step = "people" | "courts" | "time";

/**
 * A new tournament, one question after the other: who is there, how many
 * courts, how long. The last page suggests plans that are fair to all, or one
 * sets rounds and minutes by hand.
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
  const [choice, setChoice] = useState(0);
  /** Set by hand instead of choosing a plan. */
  const [own, setOwn] = useState<RoundsAndTime | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const people = draft.people.filter((slip) => slip.active);
  const fillable = Math.max(1, usableCourts(people.length, MAX_COURTS));
  const input = useMemo(
    () => ({
      courts: draft.courts ?? fillable,
      players: people.length,
      totalMinutes: draft.totalMinutes,
    }),
    [draft.courts, draft.totalMinutes, fillable, people.length],
  );
  const plans = useMemo(() => suggestPlans(input), [input]);
  const plan = plans[choice] ?? plans[0];
  const chosen = own ?? plan;

  useEffect(() => saveDraft(draft), [draft]);

  const change = (values: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...values }));
    setChoice(0);
  };
  const changePeople = (update: (slips: Draft["people"]) => Draft["people"]) =>
    setDraft((current) => ({ ...current, people: update(current.people) }));

  async function create() {
    if (pending || !chosen) return;
    setPending(true);
    setError("");
    try {
      const { event } = await api<EventData>("/admin/events", {
        method: "POST",
        body: JSON.stringify({
          name: `Schleifchenturnier, ${today()}`,
          durationMinutes: chosen.roundMinutes,
          plannedRoundCount: chosen.rounds,
          courts: input.courts,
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
        <Sheet title={<h1 className="titel">Wie viele Plätze?</h1>}>
          <div className="liste platzzahlen" role="group" aria-label="Plätze">
            {Array.from({ length: MAX_COURTS }, (_, index) => index + 1).map(
              (count) => (
                <button
                  key={count}
                  type="button"
                  className={cx(
                    "platzzahl",
                    count === input.courts && "ist-gewaehlt",
                  )}
                  aria-label={counted(count, "Platz", "Plätze")}
                  aria-pressed={count === input.courts}
                  onClick={() => change({ courts: count })}
                >
                  <span
                    className="zettel"
                    style={{ transform: `rotate(${tilt(count)}deg)` }}
                  >
                    {count}
                  </span>
                </button>
              ),
            )}
          </div>
        </Sheet>
        <div className="unten">
          <MainButton onClick={() => setStep("time")}>Weiter</MainButton>
          <p className="notiz" aria-live="polite">
            {`${people.length} Teilnehmer füllen ${counted(fillable, "Platz", "Plätze")}.`}
          </p>
          <div className="zweit">
            <QuietButton onClick={() => setStep("people")}>Zurück</QuietButton>
          </div>
        </div>
      </Board>
    );

  const times = chosen && bothTimes(chosen);
  return (
    <Board>
      <Sheet
        title={
          <h1 className="titel">{own ? "Selbst einstellen" : "Wie lange?"}</h1>
        }
      >
        {own ? (
          <>
            <Stepper
              label="Runden"
              value={own.rounds}
              min={1}
              max={MAX_ROUNDS}
              disabled={pending}
              onChange={(rounds) => setOwn({ ...own, rounds })}
            />
            <Stepper
              label="Min. je Runde"
              value={own.roundMinutes}
              min={1}
              max={240}
              disabled={pending}
              onChange={(roundMinutes) => setOwn({ ...own, roundMinutes })}
            />
            <p className="liste text" aria-live="polite">
              {ownPlanText(input, own.rounds, MAX_ROUNDS)}
            </p>
          </>
        ) : (
          <>
            <Stepper
              label="Spielzeit"
              value={input.totalMinutes}
              text={halfHours(input.totalMinutes)}
              width={90}
              step={30}
              min={60}
              max={480}
              disabled={pending}
              onChange={(totalMinutes) => change({ totalMinutes })}
            />
            <h2 className="balken" id="vorschlaege">
              {plan
                ? "Alle spielen gleich oft: ankreuzen"
                : "Das geht nicht auf"}
            </h2>
            <div className="liste" role="group" aria-labelledby="vorschlaege">
              {plans.map((option, index) => {
                const cost = planCost(option, input);
                return (
                  <button
                    key={option.rounds}
                    type="button"
                    className="vorschlag"
                    aria-pressed={option === plan}
                    disabled={pending}
                    onClick={() => setChoice(index)}
                  >
                    <span className="kasten">
                      {option === plan && (
                        <svg
                          aria-hidden="true"
                          width="42"
                          height="44"
                          viewBox="0 0 42 44"
                        >
                          <path
                            className="strich"
                            pathLength="1"
                            d="M7 9C15 17 26 29 36 38"
                          />
                          <path
                            className="strich"
                            pathLength="1"
                            d="M36 5C27 15 14 29 5 39"
                          />
                        </svg>
                      )}
                    </span>
                    <span>
                      <b>
                        {counted(option.rounds, "Runde", "Runden")} mit{" "}
                        {option.roundMinutes} Min.
                      </b>
                      <i>
                        {gamesText(
                          option.gamesPerPlayer,
                          option.sitOutsPerPlayer,
                        )}
                      </i>
                      <em style={{ fontSize: Math.min(20, 760 / cost.length) }}>
                        {cost}
                      </em>
                    </span>
                  </button>
                );
              })}
              {!plan && (
                <p className="text">
                  In dieser Zeit kommen nicht alle gleich oft dran. Plane mehr
                  Zeit ein oder stell Runden und Minuten selbst ein.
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
          {`${people.length} Teilnehmer, ${counted(input.courts, "Platz", "Plätze")}`}
        </p>
        <div className="zweit">
          <QuietButton
            disabled={pending}
            onClick={() =>
              setOwn(own ? null : (plan ?? { rounds: 6, roundMinutes: 20 }))
            }
          >
            {own ? "Vorschläge" : "Selbst einstellen"}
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
