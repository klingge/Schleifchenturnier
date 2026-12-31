import { matchPlayerIds, type Match } from "@/domain/tournament";
import { SHEET, STAGE_WIDTH, type Stage } from "./stage";

const TILTS = [-1.5, 1, 1.8, -1, 0.6, -2, 1.4];
/** Papers are never quite straight, but always lie the same way. */
export const tilt = (index: number) => TILTS[(index * 3) % 7];

/** Names shrink instead of being cut off. */
export const nameSize = (name: string, largest: number, width: number) =>
  Math.max(11, Math.min(largest, (width * 2.1) / Math.max(1, name.length)));

export type SlipPlace = {
  playerId: string;
  /** Relative to the first line below the head of the sheet. */
  x: number;
  y: number;
  width: number;
  height: number;
  size: number;
  tilt: number;
  /** Index of the match, or -1 for people having a break. */
  row: number;
  side: "teamA" | "teamB" | null;
};

export type BoardLayout = {
  rowHeight: number;
  pauseHeight: number;
  height: number;
  slips: SlipPlace[];
};

const SLIP = 84;
/** Smallest row that still lets a whole round fit without scrolling. */
const MIN_ROW = 50;
const SCROLL_ROW = 56;

function rowSize(courts: number) {
  if (courts < 3) return { row: 150, slip: 62, size: 31 };
  if (courts < 5) return { row: 108, slip: 46, size: 29 };
  return { row: 72, slip: 32, size: 25 };
}

/** Places every name slip of a round on the sheet; courts shrink before they scroll. */
export function layoutBoard(
  matches: Match[],
  bench: string[],
  sheetHeight: number,
  turn = 0,
): BoardLayout {
  const columns = bench.length > 6 ? 4 : bench.length > 2 ? 3 : 2;
  const benchLines = Math.max(1, Math.ceil(bench.length / columns));
  const benchWidth = columns === 4 ? 62 : SLIP;
  const benchStep = columns === 4 ? 65 : columns === 3 ? 87 : 96;
  const benchSlip = benchLines > 1 ? 28 : 32;
  const pauseHeight = Math.max(50, benchLines * (benchSlip + 4) + 12);

  const wanted = rowSize(matches.length);
  const available =
    (sheetHeight - SHEET.head - 2 - pauseHeight) / Math.max(1, matches.length);
  const rowHeight = Math.floor(
    Math.min(wanted.row, available < MIN_ROW ? SCROLL_ROW : available),
  );
  const slip = Math.min(wanted.slip, Math.floor((rowHeight - 6) / 2));
  const size = Math.min(wanted.size, slip * 0.8);
  const gap = Math.max(0, (rowHeight - 4 - 2 * slip) / 2);

  const slips = matches.flatMap((match, row) =>
    matchPlayerIds(match).map((playerId, index): SlipPlace => {
      const right = index > 1;
      return {
        playerId,
        x: right ? 226 : 94,
        y: row * rowHeight + 2 + gap + (index % 2) * (slip + 2),
        width: SLIP,
        height: slip,
        size,
        tilt: tilt(row * 4 + index + turn),
        row,
        side: right ? "teamB" : "teamA",
      };
    }),
  );
  bench.forEach((playerId, index) => {
    slips.push({
      playerId,
      x: 94 + (index % columns) * benchStep,
      y:
        matches.length * rowHeight +
        2 +
        (pauseHeight - 2 - benchLines * (benchSlip + 4) + 4) / 2 +
        Math.floor(index / columns) * (benchSlip + 4),
      width: benchWidth,
      height: benchSlip,
      size: benchLines > 1 ? 22 : 25,
      tilt: tilt(matches.length * 4 + index + turn),
      row: -1,
      side: null,
    });
  });
  return {
    rowHeight,
    pauseHeight,
    height: matches.length * rowHeight + pauseHeight,
    slips,
  };
}

/** The glass is drawn 236 units wide and sits in the lower right corner. */
export function glassPlace(stage: Stage) {
  const size = Math.min(236, stage.bottom - 14);
  return {
    size,
    left: STAGE_WIDTH - 8 - size,
    top: stage.height - 4 - size,
  };
}
