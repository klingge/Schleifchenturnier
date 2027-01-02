import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { usableCourts } from "@/domain/fair-play";
import {
  confirmedWinner,
  type EventData,
  type Match,
  type Winner,
} from "@/domain/tournament";
import { useApp } from "./app-context";
import { stampChange } from "./changes";
import { CourtBoard } from "./CourtBoard";
import { Glass } from "./Glass";
import { Sheet, TapedNumber } from "./parts";
import { roundStatus, secondsLeft, statusText } from "./round-status";

/** Rows of the first round before anybody has been drawn. */
const emptyRows = (data: EventData): Match[] => {
  const active = data.courts.filter((court) => court.active);
  const people = data.players.filter((player) => player.active).length;
  return active
    .slice(0, Math.max(1, usableCourts(people, active.length)))
    .map((court) => ({
      id: court.id,
      court_number: court.position,
      court_id: court.id,
      court_name_snapshot: court.name,
      team_a_player_1_id: "",
      team_a_player_2_id: "",
      team_b_player_1_id: "",
      team_b_player_2_id: "",
      winner: null,
      result_type: "pending",
    }));
};

function useSecondsLeft(round: EventData["currentRound"]) {
  const [, tick] = useState(0);
  const running = round?.state === "running";
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => tick((count) => count + 1), 250);
    return () => window.clearInterval(timer);
  }, [running]);
  return round ? secondsLeft(round) : 0;
}

export function RoundPage() {
  const { tournament, draw, names, fullNames, base } = useApp();
  const navigate = useNavigate();
  const data = draw.before ?? tournament.data;
  const round = data.currentRound;
  const { event } = data;
  const left = useSecondsLeft(round);
  const status = roundStatus(data, left);
  const { step } = status;
  const [stamped] = useState(() => new Set<string>());
  const [refusal, setRefusal] = useState("");
  const acting = useRef(false);
  const rows = useMemo(
    () => round?.matches ?? emptyRows(data),
    [round?.matches, data],
  );

  useEffect(() => {
    if (!refusal) return;
    const timer = window.setTimeout(() => setRefusal(""), 1800);
    return () => window.clearTimeout(timer);
  }, [refusal]);

  // During the draw the next number is glued on before the slips return.
  const number =
    draw.phase === "spin" && draw.before && round?.state !== "published"
      ? (round?.round_number ?? 0) + 1
      : (round?.round_number ?? 1);
  const planned = event.planned_round_count;

  function stamp(match: Match, side: Winner) {
    if (!round) return;
    if (step === "start") return setRefusal("Erst starten");
    if (status.policy.configurationLocked || round.state === "completed")
      return setRefusal("Runde ist vorbei");
    const winner = confirmedWinner(match) === side ? null : side;
    stamped.add(match.id);
    void tournament.change(stampChange(match, winner));
  }

  async function act(action: "start" | "pause" | "resume" | "end") {
    if (!round || acting.current) return;
    acting.current = true;
    // Shown at once; the exact end follows with the server's answer.
    const now = Date.now();
    const next = {
      start: {
        state: "running",
        expires_at: now + round.duration_seconds * 1000,
      },
      resume: { state: "running", expires_at: now + left * 1000 },
      pause: { state: "paused" },
      end: { state: "results" },
    } as const;
    const target = next[action];
    await tournament.change({
      path: `/admin/rounds/${round.id}/action`,
      method: "POST",
      body: { action },
      patch: (current) =>
        current.currentRound?.id === round.id
          ? {
              ...current,
              currentRound: {
                ...current.currentRound,
                state: target.state,
                paused_at: new Date(now).toISOString(),
                expires_at:
                  "expires_at" in target
                    ? new Date(target.expires_at).toISOString()
                    : current.currentRound.expires_at,
              },
            }
          : current,
    });
    acting.current = false;
  }

  function press() {
    if (step === "people") void navigate(`${base}/leute`);
    else if (step === "courts") void navigate(`${base}/mehr/plaetze`);
    else if (step === "ranking") void navigate(`${base}/rangliste`);
    else if (step === "draw") void draw.draw();
    else if (step === "start") void act("start");
    else if (step === "running") void act("pause");
    else if (step === "paused") void act("resume");
    else if (step === "over") void act("end");
  }

  return (
    <>
      <Sheet
        raised={draw.phase !== ""}
        title={
          <h1
            className="titel"
            aria-label={`Runde ${number}${planned ? ` von ${planned}` : ""}`}
          >
            Runde
            <span aria-hidden="true" className="runde">
              <TapedNumber
                value={number}
                previous={[number - 2, number - 1]
                  .filter((earlier) => earlier > 0)
                  .map(String)}
              />
            </span>
            {planned !== null && (
              <span aria-hidden="true" className="zusatz">
                von {planned}
              </span>
            )}
          </h1>
        }
        hint={
          refusal ||
          (draw.drawing ? "Es wird gelost" : statusText(data, status))
        }
        alarm={Boolean(refusal) || (!draw.drawing && step === "over")}
      >
        <CourtBoard
          matches={rows}
          bench={round?.sitting_out_player_ids ?? []}
          names={names}
          fullNames={fullNames}
          phase={draw.phase}
          turn={round?.round_number ?? 0}
          drawn={round !== null}
          onPair={stamp}
          stamped={stamped}
        />
      </Sheet>
      <nav className="knoepfe" aria-label="Turnier">
        <Link className="knopf" to={`${base}/rangliste`}>
          Rangliste
        </Link>
        <Link className="knopf" to={`${base}/leute`}>
          Teilnehmer
        </Link>
        <Link className="knopf ist-umriss" to={`${base}/mehr`}>
          Mehr
        </Link>
      </nav>
      <Glass
        step={step}
        phase={draw.phase}
        names={data.players
          .filter((player) => player.active)
          .map((player) => names.get(player.id) ?? player.display_name)}
        full={!round}
        left={left}
        duration={
          round?.duration_seconds ?? event.default_round_duration_seconds
        }
        busy={draw.drawing}
        onPress={press}
      />
      {draw.phase !== "" && (
        <button
          type="button"
          className="ueberspringen"
          aria-label="Animation überspringen"
          onClick={draw.skip}
        />
      )}
    </>
  );
}
