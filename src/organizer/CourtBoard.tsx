import { useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";
import {
  confirmedWinner,
  courtName,
  type Match,
  type Winner,
} from "@/domain/tournament";
import {
  glassPlace,
  layoutBoard,
  nameSize,
  type SlipPlace,
} from "./board-layout";
import { BlankBow, cx, PenCircle, Stamp } from "./parts";
import { SHEET, useStage } from "./stage";
import type { DrawPhase } from "./use-draw";

/** "Platz 7" fits as a number; any other name is written upright. */
const courtNumber = (name: string) => /^\D*?(\d{1,2})$/.exec(name.trim())?.[1];

/** A round on paper: courts with two pairs each, and whoever has a break. */
export function CourtBoard({
  matches,
  bench,
  names,
  fullNames,
  phase = "",
  turn = 0,
  drawn = true,
  onPair,
  stamped,
  picked,
  onSlip,
}: {
  matches: Match[];
  bench: string[];
  names: Map<string, string>;
  fullNames: Map<string, string>;
  phase?: DrawPhase;
  /** Papers lie differently in every round. */
  turn?: number;
  /** Without a drawn round the rows stay empty. */
  drawn?: boolean;
  onPair?(match: Match, side: Winner): void;
  /** Stamps just set by hand, which land on the paper visibly. */
  stamped?: Set<string>;
  picked?: string | null;
  onSlip?(playerId: string): void;
}) {
  const stage = useStage();
  const layout = useMemo(
    () => layoutBoard(matches, bench, stage.sheetHeight, turn),
    [matches, bench, stage.sheetHeight, turn],
  );
  const flying = phase !== "";
  const visible = stage.sheetHeight - SHEET.head;
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (flying && list.current) list.current.scrollTop = 0;
  }, [flying]);
  const glass = glassPlace(stage);
  const step = Math.min(60, 546 / Math.max(1, layout.slips.length));
  const nameOf = (id: string) => fullNames.get(id) ?? "?";

  const flight = (place: SlipPlace, index: number) =>
    ({
      left: place.x,
      top: place.y,
      "--dx": `${glass.left + glass.size / 2 - SHEET.left - place.x - place.width / 2}px`,
      "--dy": `${glass.top + glass.size * 0.16 - SHEET.top - SHEET.head - place.y - place.height / 2}px`,
      "--wirbel": `${index % 2 ? 200 : -160}deg`,
      "--warten": `${Math.round(index * (phase === "out" ? step : Math.min(5, 130 / layout.slips.length)))}ms`,
    }) as CSSProperties;

  const pair = (
    match: Match,
    side: Winner,
    winner: Winner | null,
    row: number,
  ) => {
    const place = side === "teamA" ? "links" : "rechts";
    const players =
      side === "teamA"
        ? [match.team_a_player_1_id, match.team_a_player_2_id]
        : [match.team_b_player_1_id, match.team_b_player_2_id];
    const mark = (
      <>
        {drawn && !flying && !winner && <BlankBow side={place} />}
        {winner === side && (
          <Stamp
            className={place}
            turn={row + turn + (side === "teamB" ? 2 : 0)}
            fresh={stamped?.has(match.id)}
          />
        )}
      </>
    );
    if (!onPair || flying || !drawn)
      return <span className="seite">{mark}</span>;
    return (
      <button
        type="button"
        className="seite"
        aria-pressed={winner === side}
        aria-label={`${players.map(nameOf).join(" und ")} ${winner === side ? "haben gewonnen" : "als Sieger stempeln"}`}
        onClick={() => onPair(match, side)}
      >
        {mark}
      </button>
    );
  };

  return (
    <div
      ref={list}
      className={cx("liste tafel", flying && `ist-fliegend ist-${phase}`)}
    >
      <div className="tafel-innen" style={{ height: layout.height }}>
        <div
          style={
            flying && layout.height > visible
              ? {
                  clipPath: `inset(0 0 ${layout.height - visible}px 0)`,
                }
              : undefined
          }
        >
          {matches.map((match, row) => {
            const winner = flying ? null : confirmedWinner(match);
            const name = courtName(match);
            const number = courtNumber(name);
            return (
              <div
                key={match.id}
                role="group"
                aria-label={name}
                className={cx("platz", winner && "ist-fertig")}
                style={{ height: layout.rowHeight }}
              >
                <span
                  aria-hidden="true"
                  className={cx("platz-nr", !number && "ist-name")}
                >
                  {number ?? name}
                </span>
                {pair(match, "teamA", winner, row)}
                <span aria-hidden="true" className="gegen">
                  gegen
                </span>
                {pair(match, "teamB", winner, row)}
              </div>
            );
          })}
          <div className="pause" style={{ height: layout.pauseHeight }}>
            <b>Pause</b>
            {drawn && !flying && !bench.length && <span>niemand</span>}
            {drawn && !onSlip && (
              <span className="nur-vorgelesen">
                {bench.map(nameOf).join(", ")}
              </span>
            )}
          </div>
        </div>
        {drawn &&
          layout.slips.map((place, index) => {
            const match = matches[place.row];
            const winner = match && !flying ? confirmedWinner(match) : null;
            const name = names.get(place.playerId) ?? "?";
            const slip = (
              <span style={{ display: "block" }}>
                <span
                  className={cx(
                    "zettel",
                    winner && winner !== place.side && "ist-blass",
                  )}
                  style={{
                    width: place.width,
                    height: place.height,
                    lineHeight: `${place.height}px`,
                    fontSize: nameSize(name, place.size, place.width),
                    transform: `rotate(${place.tilt}deg)`,
                  }}
                >
                  {name}
                </span>
                {picked === place.playerId && <PenCircle />}
              </span>
            );
            const className = cx(
              "platzzettel",
              flying && place.y + place.height > visible && "ist-verdeckt",
            );
            return onSlip ? (
              <button
                key={place.playerId}
                type="button"
                className={className}
                style={flight(place, index)}
                aria-pressed={picked === place.playerId}
                aria-label={`${nameOf(place.playerId)}, ${match ? courtName(match) : "Pause"}`}
                onClick={() => onSlip(place.playerId)}
              >
                {slip}
              </button>
            ) : (
              <span
                key={place.playerId}
                aria-hidden="true"
                className={className}
                style={flight(place, index)}
              >
                {slip}
              </span>
            );
          })}
      </div>
    </div>
  );
}
