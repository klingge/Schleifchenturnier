import { memo } from "react";
import { FONT_FAMILY } from "./measure";

export const COLORS = {
  sky: "#BFE0F2",
  navy: "#152B52",
  ribbon: "#D81E4A",
  ribbonDark: "#930F31",
  gold: "#F2C230",
  goldDark: "#D9A514",
  wood: "#F6DE9A",
} as const;

const stitch = {
  stroke: "#FFFFFF",
  strokeOpacity: 0.45,
  strokeWidth: 1.5,
  fill: "none",
} as const;

function Loop({ outer, inner }: { outer: string; inner: string }) {
  return (
    <>
      <path
        d="M186 62C164 24 92 -2 56 20C28 38 40 96 74 104C112 110 160 94 186 82Z"
        fill={outer}
      />
      <path
        d="M168 66C140 40 96 26 74 38C58 50 66 78 86 82C112 86 144 78 168 72Z"
        fill={inner}
      />
      <path
        d="M182 58C160 28 94 4 60 24M182 86C156 96 112 104 78 99"
        {...stitch}
      />
    </>
  );
}

function LooseEnd() {
  return (
    <>
      <path
        d="M190 58C150 44 110 40 58 50L78 70L64 96C112 84 150 82 190 90Z"
        fill={COLORS.ribbon}
      />
      <path
        d="M186 63C150 50 112 45 66 53M186 85C150 78 114 80 72 89"
        {...stitch}
      />
    </>
  );
}

const MIRROR = "matrix(-1 0 0 1 390 0)";

/** The big bow. Without a win its ends still hang loose. */
export const Bow = memo(function Bow({
  tied,
  count,
}: {
  tied: boolean;
  count?: number | "?";
}) {
  const text = count === undefined ? "" : String(count);
  const size = text.length > 2 ? 27 : text.length > 1 ? 36 : 44;
  return (
    <>
      {tied && (
        <path
          d="M196 82L214 70L320 98L309 107L314 121Z"
          fill={COLORS.ribbonDark}
        />
      )}
      {tied ? (
        <>
          <Loop outer={COLORS.ribbon} inner={COLORS.ribbonDark} />
          <g transform={MIRROR}>
            <Loop outer={COLORS.ribbon} inner={COLORS.ribbonDark} />
          </g>
        </>
      ) : (
        <>
          <LooseEnd />
          <g transform={MIRROR}>
            <LooseEnd />
          </g>
        </>
      )}
      <circle
        cx="195"
        cy="72"
        r="29"
        fill={COLORS.gold}
        stroke={COLORS.ribbonDark}
        strokeWidth="3"
      />
      <text
        x="195"
        y={72 + size * 0.345}
        textAnchor="middle"
        fill={COLORS.navy}
        fontSize={size}
        fontWeight="800"
        fontFamily={FONT_FAMILY}
      >
        {text}
      </text>
    </>
  );
});

/** The small white bow with the number of ribbons on a spool of the tower. */
export function BowBadge({ wins }: { wins: number }) {
  const size = wins > 99 ? 14 : wins > 9 ? 18 : 21;
  return (
    <>
      <g transform="scale(.25 .4) translate(-195 -62)">
        <Loop outer="#FFFFFF" inner="#F0A3B5" />
        <g transform={MIRROR}>
          <Loop outer="#FFFFFF" inner="#F0A3B5" />
        </g>
      </g>
      <circle
        r="15"
        fill={COLORS.gold}
        stroke={COLORS.ribbonDark}
        strokeWidth="2"
      />
      <text
        y={size / 3}
        textAnchor="middle"
        fill={COLORS.navy}
        fontSize={size}
        fontWeight="800"
        fontFamily={FONT_FAMILY}
      >
        {wins}
      </text>
    </>
  );
}

/** A won ribbon pinned to a round. */
export function WonBow({ width, label }: { width: number; label?: string }) {
  return (
    <svg
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
      width={width}
      height={width * 0.8}
      viewBox="0 0 60 48"
    >
      <path
        d="M27 20L12 45L21 42L25 47L31 22ZM33 20L48 45L39 42L35 47L29 22Z"
        fill={COLORS.gold}
      />
      <path
        d="M30 17C20 1 2 0 3 15C4 31 20 29 30 19ZM30 17C40 1 58 0 57 15C56 31 40 29 30 19Z"
        fill="#FFFFFF"
      />
      <path
        d="M26 17C19 11 11 9 9 14M34 17C41 11 49 9 51 14"
        stroke={COLORS.gold}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <rect
        x="24.5"
        y="11.5"
        width="11"
        height="13"
        rx="4"
        fill={COLORS.gold}
      />
    </svg>
  );
}

export function Disc({ cy, rx, ry }: { cy: number; rx: number; ry: number }) {
  return (
    <>
      <ellipse cx="195" cy={cy + 6} rx={rx} ry={ry} fill={COLORS.goldDark} />
      <ellipse cx="195" cy={cy} rx={rx} ry={ry} fill={COLORS.gold} />
    </>
  );
}

const icon = {
  "aria-hidden": true,
  height: 26,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.5,
  strokeLinejoin: "round",
} as const;

export const PodiumIcon = () => (
  <svg {...icon} width="30" viewBox="0 0 30 26">
    <path d="M2 24V14H10.5V24M10.5 24V3H19.5V24M19.5 24V10H28V24ZM2 24H28" />
  </svg>
);
export const BowIcon = () => (
  <svg {...icon} width="34" viewBox="0 0 34 26">
    <path d="M14 12C10 4 3 2 3 9C3 17 10 18 14 14M20 12C24 4 31 2 31 9C31 17 24 18 20 14M14 10H20V16H14ZM15 16L10 24M19 16L24 24" />
  </svg>
);
export const PersonIcon = () => (
  <svg {...icon} width="30" viewBox="0 0 30 26">
    <path d="M15 13A5.5 5.5 0 1 0 15 2A5.5 5.5 0 0 0 15 13ZM4 24C4 18 9 16.500 15 16.500C21 16.500 26 18 26 24Z" />
  </svg>
);
