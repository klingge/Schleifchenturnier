export const STAGE_WIDTH = 390;
/** Scroll distance between two rounds. */
export const STEP = 110;
/** Slant of the ribbon edges, half of the height difference left to right. */
const SLANT = 10;
const GAP = 14;
const SMALL = 48;
const BIG = 196;
/** Above this line the ribbon folds into the pile below the bow. */
const PILE = 148;
/** Satin bends softly where it folds; only cut ends stay pointed. */
const FOLD_RADIUS = 14;

export const clamp = (value: number) => Math.max(0, Math.min(1, value));
export const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
/** Progress of one phase within the 0..1 transition to the ranking. */
export const phase = (z: number, from: number, to: number) =>
  smooth((z - from) / (to - from));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Point = readonly [x: number, y: number];
const coordinates = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Walks along a line and returns what is left after `length`. */
function trimStart(line: Point[], length: number): Point[] {
  let left = length;
  for (let i = 1; i < line.length; i++) {
    const step = distance(line[i - 1], line[i]);
    if (step > left) {
      const t = left / step;
      return [
        [
          mix(line[i - 1][0], line[i][0], t),
          mix(line[i - 1][1], line[i][1], t),
        ],
        ...line.slice(i),
      ];
    }
    left -= step;
  }
  return line.slice(-1);
}

/** A closed shape from its sides, with softened corners between them. */
function softShape(sides: Point[][]) {
  const lengths = sides.map((side) =>
    side.slice(1).reduce((sum, p, i) => sum + distance(side[i], p), 0),
  );
  const direction = (a: Point, b: Point): Point => {
    const length = distance(a, b) || 1;
    return [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  };
  const radii = sides.map((side, i) => {
    const before = (i + sides.length - 1) % sides.length;
    const arriving = [...sides[before]].reverse();
    // Cosine between the directions, right at the corner and a bit around it.
    const straightness = (from: Point, to: Point) => {
      const [ax, ay] = direction(from, side[0]);
      const [bx, by] = direction(side[0], to);
      return ax * bx + ay * by;
    };
    const near = straightness(arriving[1], side[1]);
    const wide = straightness(
      trimStart(arriving, FOLD_RADIUS)[0],
      trimStart(side, FOLD_RADIUS)[0],
    );
    // Where the curve already runs on smoothly there is nothing to soften.
    const turn = Math.max(clamp(2 * (1 - near)), clamp(5 * (0.5 - wide)));
    return Math.min(FOLD_RADIUS * turn, lengths[i] / 2, lengths[before] / 2);
  });
  const path = sides.map((side, i) => {
    const started = trimStart(side, radii[i]);
    const line = trimStart(
      started.reverse(),
      radii[(i + 1) % sides.length],
    ).reverse();
    const drawn = line.map(coordinates).join("L");
    return i ? `Q${coordinates(side[0])} ${drawn}` : `M${drawn}`;
  });
  const first = trimStart(sides[0], radii[0])[0];
  return `${path.join("")}Q${coordinates(sides[0][0])} ${coordinates(first)}Z`;
}
const softPolygon = (points: Point[]) =>
  softShape(points.map((p, i) => [p, points[(i + 1) % points.length]]));

export type BandRow = {
  top: number;
  scale: number;
  bigOpacity: number;
  smallOpacity: number;
};

export type Band = {
  front: string;
  back: string;
  seam: string;
  winding: string;
  rows: BandRow[];
};

/**
 * Draws the ribbon from the bow through all rounds down to the spool.
 * `position` is the round in the middle, `reel` how far it is wound up.
 */
export function layoutBand(
  count: number,
  position: number,
  reel: number,
  height: number,
): Band {
  const last = count - 1;
  const p = Math.max(0, Math.min(last, position));
  const spoolTop = height - 160;
  const taperStart = height - 204;
  const centre = (PILE + spoolTop) / 2;

  const weights = Array.from({ length: count }, (_, i) =>
    smooth(1 - Math.abs(i - p)),
  );
  const heights = weights.map((weight) => mix(SMALL, BIG, weight));
  const tops: number[] = [];
  let sum = 0;
  for (const value of heights) {
    tops.push(sum);
    sum += value + GAP;
  }
  const mids = tops.map((top, i) => top + heights[i] / 2);
  const k = Math.floor(p);
  const rest = centre - mix(mids[k], mids[Math.min(last, k + 1)], p - k);
  const pulled = reel * Math.max(taperStart, height - 114 - rest);
  const offset = rest + pulled;

  const pile = (y: number) =>
    y < PILE ? PILE - 20 * (1 - Math.exp(-(PILE - y) / 20)) : y;
  const taper = (y: number) => smooth((y - taperStart) / 55);
  const point = (right: boolean, y: number): Point => {
    const m = pile(y);
    const t = taper(m);
    return [right ? 368 - 198 * t : 22 + 58 * t, m];
  };
  const at = (right: boolean, y: number, inset = 0) => {
    const [x, m] = point(right, y);
    return coordinates([x + (right ? -inset : inset), m]);
  };

  let front = "";
  let back = "";
  let seam = "";

  // Loose ribbon hangs in soft loops instead of being pulled tight.
  const drape = (
    xs: number[],
    y0: number,
    y1: number,
    startWidth: number,
    midWidth: number,
    endWidth: number,
    slack: number,
  ) => {
    const samples = 40;
    const segments = xs.length - 1;
    const points: [x: number, y: number, width: number][] = [];
    for (let q = 0; q < segments; q++)
      for (let j = q ? 1 : 0; j <= samples; j++) {
        const s = j / samples;
        const eased = (1 - Math.cos(Math.PI * s)) / 2;
        const t = (q + s) / segments;
        const width =
          t < 0.3
            ? mix(startWidth, midWidth, t / 0.3)
            : t > 0.8
              ? mix(midWidth, endWidth, (t - 0.8) / 0.2)
              : midWidth;
        const x = mix(xs[q], xs[q + 1], mix(s, eased, slack));
        const y = mix(y0, y1, t) + Math.sin(Math.PI * s) * 13 * slack;
        points.push([
          x + (125 - x) * taper(y) * 0.8 * Math.min(1, pulled / 80),
          y,
          width,
        ]);
      }
    const line = (list: Point[], shift = 0) =>
      list.map(([x, y]) => coordinates([x, y + shift])).join("L");
    // The seam ends before the softened corners.
    const inner = (list: Point[]) =>
      trimStart(trimStart(list, FOLD_RADIUS).reverse(), FOLD_RADIUS).reverse();
    let from = 0;
    for (let i = 1; i < points.length; i++) {
      const forward = points[i][0] >= points[i - 1][0];
      const next =
        i + 1 < points.length ? points[i + 1][0] >= points[i][0] : !forward;
      if (next === forward) continue;
      const part = points.slice(from, i + 1);
      const upper = part.map(([x, y]): Point => [x, y]);
      const lower = part.map(([x, y, width]): Point => [x, y + width]);
      const path = softShape([
        upper,
        [upper.at(-1)!, lower.at(-1)!],
        [...lower].reverse(),
        [lower[0], upper[0]],
      ]);
      if (forward) {
        front += path;
        seam += `M${line(inner(upper), 4)}M${line(inner(lower), -4)}`;
      } else back += path;
      from = i;
    }
  };

  const end = pile(tops[0] + offset + SLANT);
  const topSlack = clamp((end - pulled - 74 - 90) / 110);
  drape(
    [195, mix(137, 84, topSlack), mix(80, 262, topSlack), 22],
    pulled ? Math.min(74 + pulled, end - 20) : 74,
    end,
    24,
    46,
    46,
    topSlack,
  );

  tops.forEach((value, i) => {
    const top = value + offset;
    const bottom = top + heights[i];
    front += softPolygon([
      point(false, top + SLANT),
      point(true, top - SLANT),
      point(true, bottom - SLANT),
      point(false, bottom + SLANT),
    ]);
    seam += `M${at(false, top + SLANT + 4, 5)}L${at(true, top - SLANT + 4, 5)}M${at(false, bottom + SLANT - 4, 5)}L${at(true, bottom - SLANT - 4, 5)}`;
    if (i < last) {
      const nextTop = tops[i + 1] + offset;
      const nextBottom = nextTop + heights[i + 1];
      back += softPolygon([
        point(true, top - SLANT),
        point(true, bottom - SLANT),
        point(false, nextBottom + SLANT),
        point(false, nextTop + SLANT),
      ]);
    } else if (bottom < height - 154) {
      const from = bottom - SLANT - 44;
      const slack = clamp((height - 154 - from - 90) / 110);
      drape(
        [368, mix(287, 128, slack), mix(206, 286, slack), 125],
        from,
        spoolTop,
        44,
        46,
        22,
        slack,
      );
    }
  });

  let winding = "";
  for (let j = 0; j < 9; j++)
    winding += `M135 ${(712 + ((j * 11 + p * 33 + reel * 400) % 99)).toFixed(1)}h120`;

  const rows = tops.map((value, i) => {
    const top = pile(value + offset);
    const bottom = pile(value + offset + heights[i]);
    const middle = (top + bottom) / 2;
    const visible =
      clamp(((bottom - top) / heights[i] - 0.7) * 5) *
      clamp((height - 210 - middle) / 20);
    return {
      top: middle - BIG / 2,
      scale: heights[i] / BIG,
      bigOpacity: clamp((weights[i] - 0.42) / 0.25) * visible,
      smallOpacity: clamp((0.42 - weights[i]) / 0.25) * visible,
    };
  });
  return { front, back, seam, winding, rows };
}
