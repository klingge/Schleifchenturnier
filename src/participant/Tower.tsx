import { memo } from "react";
import { BowBadge, COLORS, Disc } from "./art";
import { clamp, phase } from "./band-geometry";
import { FONT_FAMILY } from "./measure";
import type { TowerGroup, TowerLayout, TowerSpool } from "./tower-layout";

const Spool = memo(function Spool({ spool }: { spool: TowerSpool }) {
  const { left, width, top, bottom, rows, wins, fontSize } = spool;
  const right = left + width;
  const bare = wins === 0;
  const edge = bare ? COLORS.goldDark : COLORS.ribbonDark;
  return (
    <>
      <rect x={left} y={top + 2} width={width} height="18" fill={edge} />
      <Disc cy={bottom + 1} rx={171} ry={12} />
      {rows.map((row, i) => {
        const end = row.y + row.height;
        return (
          <g key={i}>
            <rect
              x={left}
              y={row.y}
              width={width}
              height={row.height}
              rx="7"
              fill={bare ? COLORS.wood : COLORS.ribbon}
            />
            <path
              d={`M${left + 3} ${end}H${right - 3}`}
              stroke={edge}
              strokeWidth="2"
            />
            {!bare && (
              <path
                d={`M${left + 5} ${row.y + 4}H${right - 5}M${left + 5} ${end - 4}H${right - 5}`}
                stroke="#FFFFFF"
                strokeOpacity=".3"
              />
            )}
            {row.cells.map((cell, column) => {
              const middle = row.y + row.height / 2;
              return (
                <g key={column}>
                  {cell.me && (
                    <rect
                      x={cell.x - fontSize * 1.2}
                      y={middle - fontSize * 0.675}
                      width={fontSize * 2.4}
                      height={fontSize * 1.35}
                      rx={fontSize * 0.675}
                      fill={COLORS.gold}
                    />
                  )}
                  <text
                    x={cell.x}
                    y={middle + fontSize * 0.345}
                    textAnchor="middle"
                    fill={cell.me || bare ? COLORS.navy : "#FFFFFF"}
                    fontSize={fontSize}
                    fontWeight="700"
                    fontFamily={FONT_FAMILY}
                  >
                    {cell.text}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
      <Disc cy={top} rx={171} ry={12} />
      <g transform={`translate(${left + 6} ${(top + bottom + 13) / 2})`}>
        <BowBadge wins={wins} />
      </g>
    </>
  );
});

/** All standings as spools of thread, the most ribbons on top. */
export function Tower({
  layout,
  groups,
  progress,
}: {
  layout: TowerLayout;
  groups: TowerGroup[];
  progress: number;
}) {
  const last = layout.spools.length - 1;
  const stagger = last > 0 ? 0.2 / last : 0;
  return (
    <svg
      role="img"
      aria-label={`Rangliste. ${groups
        .map(
          ({ wins, people }) =>
            `${wins} Schleifchen: ${people.map(({ full }) => full).join(", ")}`,
        )
        .join("; ")}`}
      width="390"
      height={layout.height}
      viewBox={`0 0 390 ${layout.height}`}
    >
      {layout.spools.map((spool, i) => {
        // The own spool arrives through the ribbon, the others slide in.
        const s = clamp((progress - 0.5 - (last - i) * stagger) / 0.3);
        const v = s - 1;
        const settled = 1 + 2.2 * v ** 3 + 1.2 * v ** 2;
        const x = spool.own ? 0 : (i % 2 ? -1 : 1) * 420 * (1 - settled);
        const opacity = spool.own ? phase(progress, 0.74, 0.82) : s > 0 ? 1 : 0;
        return (
          <g
            key={spool.wins}
            transform={`translate(${x.toFixed(1)} 0)`}
            opacity={opacity}
          >
            <Spool spool={spool} />
          </g>
        );
      })}
    </svg>
  );
}
