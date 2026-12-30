export type MatchPlayer = {
  id: string;
  /** Bisherige Einsätze, ohne die Runde, die gerade neu ausgelost wird. */
  plays: number;
  /** Hat in der vorigen Runde ausgesetzt. */
  satOutLast?: boolean;
};

export type MatchHistory = {
  partners: Map<string, number>;
  opponents: Map<string, number>;
};

type MatchAssignment = {
  court: number;
  teamA: [string, string];
  teamB: [string, string];
};

export type MatchmakingResult = {
  matches: MatchAssignment[];
  sittingOut: string[];
  repeatedPartners: number;
  repeatedOpponents: number;
};

export const pairKey = (a: string, b: string) =>
  a < b ? `${a}:${b}` : `${b}:${a}`;

function rng(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(values: T[], random: () => number) {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

/**
 * Gewichte der Rotation. Quadrate sorgen dafür, dass sich Wiederholungen
 * gleichmäßig verteilen, statt dieselben zwei Leute mehrfach zu treffen. Die
 * kleinen Werte bringen Leute zusammen, die sich noch gar nicht begegnet sind.
 */
const PARTNER_AGAIN = 30;
const OPPONENT_AGAIN = 4;
const MET_IN_OTHER_ROLE = 2;
const SAT_OUT_TWICE_RUNNING = 12;

const partnerCost = (partners: number, opponents: number) =>
  PARTNER_AGAIN * partners * partners + MET_IN_OTHER_ROLE * opponents;
const opponentCost = (partners: number, opponents: number) =>
  OPPONENT_AGAIN * opponents * opponents + MET_IN_OTHER_ROLE * partners;

/**
 * Lost eine Runde aus. Fest steht, dass die Leute mit den meisten Einsätzen
 * aussetzen. Alles Übrige verteilt eine Suche so, dass sich Partner und Gegner
 * möglichst wenig wiederholen. Die Spielstärke spielt keine Rolle.
 */
export function generateMatches(
  allPlayers: MatchPlayer[],
  courtCount: number,
  history: MatchHistory,
  seed: number,
  iterations = 20000,
): MatchmakingResult {
  const random = rng(seed);
  const seats = 4 * Math.min(courtCount, Math.floor(allPlayers.length / 4));
  // Reihenfolge = Sitzordnung: je vier Plätze ein Match (0+1 gegen 2+3), der Rest setzt aus.
  const order = shuffle(allPlayers, random).sort((a, b) => a.plays - b.plays);
  const size = order.length;

  const together = new Int32Array(size * size);
  const against = new Int32Array(size * size);
  for (let a = 0; a < size; a += 1)
    for (let b = a + 1; b < size; b += 1) {
      const key = pairKey(order[a].id, order[b].id);
      const partners = history.partners.get(key) ?? 0;
      const opponents = history.opponents.get(key) ?? 0;
      together[a * size + b] = together[b * size + a] = partnerCost(
        partners,
        opponents,
      );
      against[a * size + b] = against[b * size + a] = opponentCost(
        partners,
        opponents,
      );
    }

  const seat = order.map((_, index) => index);
  const matchCost = (match: number) => {
    const base = match * 4;
    const a = seat[base] * size;
    const b = seat[base + 1] * size;
    const c = seat[base + 2];
    const d = seat[base + 3];
    return (
      together[a + seat[base + 1]] +
      together[c * size + d] +
      against[a + c] +
      against[a + d] +
      against[b + c] +
      against[b + d]
    );
  };
  const benchCost = (index: number) =>
    order[seat[index]].satOutLast ? SAT_OUT_TWICE_RUNNING : 0;
  const costAt = (index: number) =>
    index < seats ? matchCost(index >> 2) : benchCost(index);
  const swap = (a: number, b: number) => {
    [seat[a], seat[b]] = [seat[b], seat[a]];
  };

  let cost = 0;
  for (let match = 0; match < seats / 4; match += 1) cost += matchCost(match);
  for (let index = seats; index < size; index += 1) cost += benchCost(index);
  let best = [...seat];
  let bestCost = cost;

  // Simuliertes Abkühlen: anfangs sind auch Verschlechterungen erlaubt.
  for (
    let step = 0;
    seats > 0 && bestCost > 0 && step < iterations;
    step += 1
  ) {
    const a = Math.floor(random() * seats);
    const b = Math.floor(random() * size);
    if (a === b) continue;
    // Spielen und Aussetzen tauschen darf nur, wer gleich oft gespielt hat.
    if (b >= seats && order[seat[a]].plays !== order[seat[b]].plays) continue;
    const sameMatch = b < seats && a >> 2 === b >> 2;
    const before = costAt(a) + (sameMatch ? 0 : costAt(b));
    swap(a, b);
    const change = costAt(a) + (sameMatch ? 0 : costAt(b)) - before;
    const temperature = 6 * (1 - step / iterations) + 0.01;
    if (change > 0 && random() >= Math.exp(-change / temperature)) {
      swap(a, b);
      continue;
    }
    cost += change;
    if (cost < bestCost) {
      bestCost = cost;
      best = [...seat];
    }
  }

  const ids = best.map((index) => order[index].id);
  const matches: MatchAssignment[] = [];
  let repeatedPartners = 0;
  let repeatedOpponents = 0;
  for (let base = 0; base < seats; base += 4) {
    const teamA: [string, string] = [ids[base], ids[base + 1]];
    const teamB: [string, string] = [ids[base + 2], ids[base + 3]];
    matches.push({ court: base / 4 + 1, teamA, teamB });
    for (const team of [teamA, teamB])
      repeatedPartners += history.partners.get(pairKey(...team)) ?? 0;
    for (const a of teamA)
      for (const b of teamB)
        repeatedOpponents += history.opponents.get(pairKey(a, b)) ?? 0;
  }
  return {
    matches,
    sittingOut: ids.slice(seats),
    repeatedPartners,
    repeatedOpponents,
  };
}
