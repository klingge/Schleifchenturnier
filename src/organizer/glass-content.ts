/** One slip per person: large and readable for a few, small and many for a crowd. */
export function slipsInGlass(names: string[]) {
  const shown = names.slice(0, 54);
  const count = shown.length;
  const [width, height] =
    count < 9 ? [46, 27] : count < 17 ? [48, 22] : [36, 17];
  const perRow = count < 9 ? 4 : count < 17 ? 5 : 6;
  // With many people the last seven lie loosely on top of the pile.
  const piled = count < 17 ? count : count - 7;
  const half = count < 9 ? 92 : 92 - width / 2;
  return shown.map((name, index) => {
    const loose = index >= piled;
    const place = loose ? index - piled : index;
    const row = Math.floor(place / perRow);
    const inRow = Math.min(perRow, piled - row * perRow);
    const wobble = [4, -5, 6, -3, 2, -6, 5][(index * 3) % 7];
    const x = loose
      ? [52, 80, 107, 134, 163, 94, 122][place]
      : 110 - half + (2 * half * ((place % perRow) + 0.5)) / inRow;
    const y = loose
      ? (place > 4 ? 63 : 76) + wobble / 2
      : (count < 9 ? 193 : count < 17 ? 194 : 199) -
        Math.abs(wobble) / 2 -
        row * (count < 9 ? 24 : height * 0.85);
    const turn =
      [-24, 17, -9, 31, -34, 12, 25][(index * 2) % 7] *
      (count < 9 ? 0.35 : 0.75);
    return {
      name: count < 9 ? name : "",
      width,
      height,
      tone: (index % 3) + 1,
      transform: `translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${turn})`,
    };
  });
}

/** Floor of the glass at a given x, including its rounded corners. */
const floorAt = (x: number) => {
  const corner = Math.max(0, 38 - x, x - 182);
  return 192 + Math.sqrt(Math.max(0, 441 - corner * corner));
};

const GRAINS =
  "104,135 176,127 81,180 78,129 152,204 111,85 27,149 140,144 69,166 134,167 113,98 76,104 78,198 70,164 72,201 179,78 142,166 184,99 189,108 119,129 142,123 131,163 42,179 138,180 41,118 63,110 27,116 171,197 187,115 176,199 188,167 59,111 25,81 186,104 154,113 131,127 74,85 84,132 94,206 81,161 86,185 53,93 110,195 189,185 148,111 156,116 154,208 24,190 66,79 58,122 56,199 178,108 162,93 103,201 47,92 83,126 90,88 45,207 135,85 36,191 103,207 175,209 71,148 135,208 156,200 149,141 198,144 163,129 134,113 126,109 120,191 100,96 191,139 129,96 74,155 51,117 184,171 56,142 55,197 76,102 121,202 61,135 61,188 151,181 106,185 70,169 101,101 113,82 106,195 132,82"
    .split(" ")
    .map((grain) => grain.split(",").map(Number));

/**
 * Court sand for the elapsed share of the round, from 0 to 1. It forms a heap
 * below the stream, and the full glass means that the time is up.
 */
export function sandInGlass(elapsed: number) {
  const share = Math.min(1, Math.max(0, elapsed));
  const heap = 6 + share * 136;
  const surfaceAt = (x: number) =>
    Math.min(floorAt(x), 213 - Math.max(0, heap - 0.26 * Math.abs(x - 110)));
  const columns = Array.from({ length: 32 }, (_, index) => 17 + index * 6);
  const top = columns.map((x) => `${x} ${surfaceAt(x).toFixed(1)}`);
  const floor = columns.map((x) => `${x} ${floorAt(x).toFixed(1)}`).reverse();
  const covered = GRAINS.filter(([x, y]) => y > surfaceAt(x) + 5 && y < 208);
  const dots = (rest: number) =>
    covered
      .filter((_, index) => index % 2 === rest)
      .map(([x, y]) => `M${x} ${y}h.1`)
      .join("");
  return {
    outline: `M${top.join("L")}L${floor.join("L")}Z`,
    light: dots(1),
    dark: dots(0),
    /** Where the stream meets the heap. */
    peak: 213 - heap,
  };
}
