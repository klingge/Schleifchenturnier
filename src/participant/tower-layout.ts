import type { Player } from "@/domain/tournament";
import { shortNames } from "./names";

export type TowerPerson = { short: string; full: string; me: boolean };
export type TowerGroup = { wins: number; people: TowerPerson[] };

export type TowerRow = {
  y: number;
  height: number;
  cells: { x: number; text: string; me: boolean }[];
};
export type TowerSpool = {
  wins: number;
  /** Centre of the upper and lower wooden disc. */
  top: number;
  bottom: number;
  left: number;
  width: number;
  fontSize: number;
  rows: TowerRow[];
  own: boolean;
};
export type TowerLayout = {
  spools: TowerSpool[];
  /** Full drawing height; larger than the visible area when it must scroll. */
  height: number;
  scrolls: boolean;
};

export function towerGroups(leaderboard: Player[], playerId: string) {
  const short = shortNames(leaderboard);
  const byWins = new Map<number, TowerPerson[]>();
  for (const player of leaderboard) {
    const me = player.id === playerId;
    const people = byWins.get(player.wins) ?? [];
    const person = {
      short: me ? "Du" : short.get(player.id)!,
      full: me ? "Du" : player.display_name,
      me,
    };
    if (me) people.unshift(person);
    else people.push(person);
    byWins.set(player.wins, people);
  }
  return [...byWins]
    .sort(([a], [b]) => b - a)
    .map(([wins, people]): TowerGroup => ({ wins, people }));
}

const CENTRE = 195;
/** Topmost position of the first disc, right below the bow. */
export const TOWER_TOP = 153;
const HEAD = 14;
const BETWEEN = 25;
const ROW_MIN = 27;
const ROW_SCROLLING = 32;
const ROW_MAX = 44;
const SINGLE = 1.45;
const READABLE = 15;

const chunk = <T>(list: T[], size: number) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
    list.slice(i * size, (i + 1) * size),
  );

export function layoutTower(
  groups: TowerGroup[],
  stageHeight: number,
  measure: (text: string) => number,
): TowerLayout {
  const floor = stageHeight - 166;
  const drafts = groups.map(({ wins, people }, index) => {
    const wide =
      296 - (groups.length > 1 ? (46 * index) / (groups.length - 1) : 0);
    const widest = Math.max(...people.map(({ short }) => measure(short)));
    // An almost bare spool is a slim one, as long as the name still fits.
    const width =
      wins === 0 && people.length === 1 && widest * 17 <= 94 ? 150 : wide;
    const area = width - 56;
    const columns =
      [3, 2].find(
        (count) =>
          people.length >= count &&
          widest * READABLE <= area / count - (count === 3 ? 6 : 10),
      ) ?? 1;
    const lines = chunk(people, columns);
    const single = people.length === 1;
    const full =
      single && measure(people[0].full) * 17 <= area
        ? people[0].full
        : people[0].short;
    return {
      wins,
      people,
      width,
      area,
      columns,
      lines,
      single,
      full,
      widest: single ? measure(full) : widest,
    };
  });

  const fixed = groups.length * (HEAD + 1) + (groups.length - 1) * BETWEEN;
  const units = drafts.reduce(
    (sum, draft) => sum + (draft.single ? SINGLE : draft.lines.length),
    0,
  );
  const fitting = (floor - TOWER_TOP - fixed) / units;
  const scrolls = fitting < ROW_MIN;
  const unit = scrolls ? ROW_SCROLLING : Math.min(ROW_MAX, fitting);

  const total = fixed + units * unit;
  let y = scrolls ? TOWER_TOP : floor - total;
  const spools = drafts.map((draft): TowerSpool => {
    const top = y;
    const rowHeight = draft.single ? unit * SINGLE : unit;
    const left = CENTRE - draft.width / 2;
    const cell = draft.area / draft.columns;
    const rows = draft.lines.map((line, i) => ({
      y: top + HEAD + i * rowHeight,
      height: rowHeight,
      cells: line.map((person, column) => ({
        x: left + 48 + cell * (column + 0.5),
        text: draft.single ? draft.full : person.short,
        me: person.me,
      })),
    }));
    const bottom = top + HEAD + rows.length * rowHeight + 1;
    y = bottom + BETWEEN;
    return {
      wins: draft.wins,
      top,
      bottom,
      left,
      width: draft.width,
      fontSize: Math.min(
        draft.single ? 34 : draft.columns === 3 ? 20 : 24,
        rowHeight * 0.62,
        (cell - 6) / Math.max(0.01, draft.widest),
      ),
      rows,
      own: draft.people.some(({ me }) => me),
    };
  });
  return {
    spools,
    height: scrolls ? TOWER_TOP + total + 30 : stageHeight - 144,
    scrolls,
  };
}
