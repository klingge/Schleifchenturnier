import { useLayoutEffect, useRef, useState } from "react";
import type { CourtSkin } from "@/domain/court-skins";
import type { Player } from "@/domain/tournament";
import { Ribbon } from "@/features/tournament/Ribbons";

export function PublicCourt({
  court,
  skin = "green",
  own,
  partner,
  opponents,
  wonRoundNumber,
}: {
  court: string;
  skin?: CourtSkin;
  own: Player;
  partner: Player;
  opponents: readonly Player[];
  wonRoundNumber?: number;
}) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 300, height: 300 });
  useLayoutEffect(() => {
    const board = boardRef.current!;
    const measure = () => {
      const width = board.clientWidth,
        height = board.clientHeight;
      if (width && height)
        setSize((previous) =>
          previous.width === width && previous.height === height
            ? previous
            : { width, height },
        );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(board);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={boardRef}
      className={`public-court-board public-court-${skin}`}
      aria-label={`${court}: ${own.display_name} und ${partner.display_name} gegen ${opponents.map((p) => p.display_name).join(" und ")}`}
    >
      <CourtLines {...size} />
      {wonRoundNumber !== undefined && (
        <div className="public-earned-ribbon">
          <Ribbon roundNumber={wonRoundNumber} />
        </div>
      )}
      <section
        className="public-court-team public-court-team-opponents"
        aria-label="Gegner"
      >
        <div className="public-court-players">
          {opponents.map((opponent) => (
            <div className="public-court-player" key={opponent.id}>
              <small>Gegner</small>
              <strong>{opponent.display_name}</strong>
            </div>
          ))}
        </div>
      </section>
      <div className="public-court-net-strip" aria-hidden="true" />
      <section
        className="public-court-team public-court-team-own"
        aria-label="Dein Team"
      >
        <div className="public-court-players">
          <div className="public-court-player is-you">
            <small>Du</small>
            <strong>{own.display_name}</strong>
          </div>
          <div className="public-court-player is-partner">
            <small>Dein Partner</small>
            <strong>{partner.display_name}</strong>
          </div>
        </div>
      </section>
    </div>
  );
}

function CourtLines({
  width: w,
  height: h,
}: {
  width: number;
  height: number;
}) {
  const top = 14,
    bottom = h - 14,
    net = h / 2;
  // The approved 63% width scales the prototype's original 75% field around its center.
  const scale = 63 / 75;
  // Screenshot reference: wider cards add surround, keeping the narrow phone field centered.
  const fieldWidth = Math.min(w, 334);
  const left = (y: number) =>
    w / 2 -
    (fieldWidth / 2 -
      fieldWidth * (0.14 - 0.03 * ((y - top) / (bottom - top)))) *
      scale;
  const right = (y: number) => w - left(y);
  const inset = fieldWidth * 0.025 * scale;
  const farService = net - 28,
    nearService = net + 28;
  const frame = `M${left(top)} ${top}H${right(top)}L${right(bottom)} ${bottom}H${left(bottom)}Z`;
  const lines = `${frame} M${left(top) + inset} ${top}L${left(bottom) + inset} ${bottom} M${right(top) - inset} ${top}L${right(bottom) - inset} ${bottom} M${left(farService) + inset} ${farService}H${right(farService) - inset} M${left(nearService) + inset} ${nearService}H${right(nearService) - inset} M${w / 2} ${farService}V${nearService}`;
  const netLeft = left(net) - 5,
    netRight = right(net) + 5;
  const mesh: string[] = [];
  for (let x = netLeft + 6; x < netRight; x += 7)
    mesh.push(`M${x} ${net - 4}v8`);
  return (
    <svg
      className="public-court-lines"
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      focusable="false"
    >
      <path className="public-court-surface" d={frame} />
      <path className="public-court-markings" d={lines} />
      <path
        className="public-net-mesh"
        d={`M${netLeft} ${net - 4}H${netRight} M${netLeft} ${net + 4}H${netRight} ${mesh.join(" ")}`}
      />
      <path
        className="public-net-tape"
        d={`M${netLeft} ${net - 5}H${netRight}`}
      />
      <path
        className="public-net-posts"
        d={`M${netLeft} ${net - 8}v18 M${netRight} ${net - 8}v18`}
      />
    </svg>
  );
}
