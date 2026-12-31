import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { suggestPlans, type PlanInput } from "@/domain/fair-play";
import type { EventData } from "@/domain/tournament";
import type { RefreshSession } from "@/features/access/types";
import { api } from "@/lib/api";
import { expectPeople } from "./expected-people";
import { Board, MainButton, Notice, QuietButton, Sheet } from "./parts";
import {
  bothTimes,
  counted,
  gamesText,
  halfHours,
  ownPlanText,
  planCost,
  type RoundsAndTime,
} from "./plan-text";
import { Stepper } from "./Stepper";

const today = () =>
  new Intl.DateTimeFormat("de-DE", { dateStyle: "long" }).format(new Date());

const MAX_ROUNDS = 30;

/**
 * A new tournament: three numbers, then one of the plans that are fair to all.
 * Or rounds and minutes set by hand.
 */
export function CreatePage({
  refreshSession,
  onCreated,
  logout,
}: {
  /** Only organizers: their key is bound to the tournament they create. */
  refreshSession?: RefreshSession;
  /** Called before the new session arrives. */
  onCreated?(): void;
  logout?(): Promise<boolean>;
}) {
  const navigate = useNavigate();
  const [input, setInput] = useState<PlanInput>({
    courts: 3,
    players: 14,
    totalMinutes: 180,
  });
  const [choice, setChoice] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const plans = useMemo(() => suggestPlans(input), [input]);
  const plan = plans[choice] ?? plans[0];
  /** Set by hand instead of choosing a plan. */
  const [own, setOwn] = useState<RoundsAndTime | null>(null);
  const chosen = own ?? plan;
  const change = (values: Partial<PlanInput>) => {
    setInput({ ...input, ...values });
    setChoice(0);
  };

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
        }),
      });
      expectPeople(event.id, own ? input.players : plan.players);
      // The new session leads an organizer to the tournament by itself.
      if (refreshSession) {
        onCreated?.();
        await refreshSession();
      } else void navigate(`/admin/events/${event.id}/leute`);
    } catch (cause) {
      // Another device may already have used the key, or the answer may have
      // been lost. Look for the tournament before offering another attempt.
      if (refreshSession) {
        try {
          const session = await refreshSession();
          if (!session.authenticated) return;
          if (session.role === "organizer" && session.eventId) {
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

  const times = chosen && bothTimes(chosen);

  return (
    <Board>
      <Sheet title={<h1 className="titel">Neues Turnier</h1>}>
        <Stepper
          label="Plätze"
          value={input.courts}
          min={1}
          max={13}
          disabled={pending}
          onChange={(courts) => change({ courts })}
        />
        <Stepper
          label="Teilnehmer"
          value={input.players}
          min={4}
          max={60}
          disabled={pending}
          onChange={(players) => change({ players })}
        />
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
              {!plan
                ? "Das geht nicht auf"
                : plans.some((option) => option.fit !== "players")
                  ? "Alle spielen gleich oft: ankreuzen"
                  : "So spielen alle gleich oft:"}
            </h2>
            <div className="liste" role="group" aria-labelledby="vorschlaege">
              {plans.map((option, index) => {
                const cost = planCost(option, input);
                return (
                  <button
                    key={`${option.players}-${option.rounds}`}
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
                  Bei dieser Spielzeit kommen nicht alle gleich oft dran. Plane
                  mehr Zeit ein oder ändere die Zahl der Teilnehmer.
                </p>
              )}
            </div>
          </>
        )}
      </Sheet>
      <div className="unten">
        <MainButton disabled={!chosen || pending} onClick={() => void create()}>
          <span>{pending ? "Moment …" : "Weiter"}</span>
          {times && (
            <span className="zeiten">
              <b>{times.playing} Spielzeit</b>
              <small>mit Pausen ca. {times.overall}</small>
            </span>
          )}
        </MainButton>
        <div className="zweit">
          <QuietButton
            disabled={pending}
            onClick={() =>
              setOwn(own ? null : (plan ?? { rounds: 6, roundMinutes: 20 }))
            }
          >
            {own ? "Vorschläge" : "Selbst einstellen"}
          </QuietButton>
          {refreshSession ? (
            <QuietButton disabled={pending} onClick={() => void logout?.()}>
              Abmelden
            </QuietButton>
          ) : (
            <a className="knopf" href="/admin">
              Alle Turniere
            </a>
          )}
        </div>
      </div>
      <Notice text={error} onClose={() => setError("")} />
    </Board>
  );
}
