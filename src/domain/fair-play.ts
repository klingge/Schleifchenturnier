/**
 * Gleich viele Spiele für alle: reine Berechnung ohne Datenbank und Oberfläche.
 *
 * Grundidee: Im Doppel braucht jedes Match vier Leute. Alle spielen genau dann
 * gleich oft, wenn sich alle Einsätze ohne Rest auf die Leute verteilen lassen.
 * Bleibt dafür in einzelnen Runden ein Platz frei, geht es viel öfter auf als mit
 * immer vollen Plätzen: 23 Leute auf 5 Plätzen brauchen sonst 23 Runden, mit
 * 5, 5, 5, 4 und 4 belegten Plätzen nur 5.
 */

/** Höchstens dieser Anteil der möglichen Matches darf für die Fairness entfallen. */
const MAX_IDLE_SHARE = 0.25;

export type FairSchedule = {
  /** Belegte Plätze je Runde, beginnend mit der nächsten Runde. */
  courtsPerRound: number[];
  /** Spiele, die am Ende jede Person insgesamt hat. */
  gamesPerPlayer: number;
};

export type FairRounds = FairSchedule & {
  rounds: number;
  /** Runden, in denen Plätze frei bleiben, damit alle gleich oft spielen. */
  roundsWithIdleCourts: number;
  /** Höchstens so viele Plätze bleiben in einer Runde frei. */
  mostIdleCourts: number;
};

export const usableCourts = (players: number, courts: number) =>
  Math.min(courts, Math.floor(players / 4));

/** Setzt wie die Auslosung immer die Leute mit den wenigsten Spielen ein. */
function playRound(plays: number[], courts: number) {
  return [...plays]
    .sort((a, b) => a - b)
    .map((count, index) => (index < courts * 4 ? count + 1 : count));
}

const allEqual = (plays: number[]) =>
  plays.every((count) => count === plays[0]);

/**
 * Plätze je Runde, mit denen nach genau `rounds` weiteren Runden alle gleich oft
 * gespielt haben, oder `null`. Unter mehreren Lösungen gewinnt die mit den
 * meisten Spielen. `plannedRounds` ist die Rundenzahl des ganzen Turniers; daran
 * bemisst sich, wie viele Matches insgesamt entfallen dürfen.
 */
export function fairSchedule(
  plays: number[],
  courts: number,
  rounds: number,
  plannedRounds = rounds,
): FairSchedule | null {
  const capacity = usableCourts(plays.length, courts);
  if (capacity < 1 || rounds < 1) return null;
  const played = plays.reduce((sum, count) => sum + count, 0);
  const slots = capacity * rounds;
  const maxIdle = MAX_IDLE_SHARE * capacity * plannedRounds;

  for (
    let target = Math.floor((played + slots * 4) / plays.length);
    target >= Math.max(...plays);
    target -= 1
  ) {
    const needed = target * plays.length - played;
    if (needed % 4 !== 0) continue;
    let matches = needed / 4;
    if (matches < rounds || slots - matches > maxIdle) break;

    const courtsPerRound: number[] = [];
    let counts = plays;
    for (let left = rounds; left > 0; left -= 1) {
      const used = Math.ceil(matches / left);
      courtsPerRound.push(used);
      counts = playRound(counts, used);
      matches -= used;
    }
    if (allEqual(counts)) return { courtsPerRound, gamesPerPlayer: target };
  }
  return null;
}

/**
 * Wie viele Plätze die nächste Runde belegen soll. Ohne feste Rundenzahl oder
 * ohne faire Lösung bleiben alle nutzbaren Plätze belegt; der Unterschied
 * zwischen den Leuten wächst dann trotzdem nicht unnötig.
 */
export function courtsForNextRound(
  plays: number[],
  courts: number,
  completedRounds: number,
  plannedRounds: number | null,
) {
  const schedule =
    plannedRounds === null
      ? null
      : fairSchedule(
          plays,
          courts,
          plannedRounds - completedRounds,
          plannedRounds,
        );
  return schedule?.courtsPerRound[0] ?? usableCourts(plays.length, courts);
}

/** Rundennummern, nach denen bei immer vollen Plätzen alle gleich oft gespielt haben. */
export function fairStops(
  plays: number[],
  courts: number,
  completedRounds: number,
  lookahead = 12,
) {
  const capacity = usableCourts(plays.length, courts);
  const stops: number[] = [];
  if (capacity < 1) return stops;
  let counts = plays;
  for (let step = 1; step <= lookahead; step += 1) {
    counts = playRound(counts, capacity);
    if (allEqual(counts)) stops.push(completedRounds + step);
  }
  return stops;
}

/** Gesamtrundenzahlen, die als feste Rundenzahl für alle aufgehen. */
export function fairRoundTotals(
  plays: number[],
  courts: number,
  completedRounds: number,
  lookahead = 12,
) {
  return Array.from(
    { length: lookahead },
    (_, index) => completedRounds + index + 1,
  ).filter((total) =>
    fairSchedule(plays, courts, total - completedRounds, total),
  );
}

type PlayedRound = {
  matches: {
    team_a_player_1_id: string;
    team_a_player_2_id: string;
    team_b_player_1_id: string;
    team_b_player_2_id: string;
  }[];
};

/** Einsätze je Person, unabhängig davon, ob ein Ergebnis erfasst wurde. */
export function countPlays(playerIds: string[], rounds: PlayedRound[]) {
  const counts = new Map(playerIds.map((id) => [id, 0]));
  for (const round of rounds)
    for (const match of round.matches)
      for (const id of [
        match.team_a_player_1_id,
        match.team_a_player_2_id,
        match.team_b_player_1_id,
        match.team_b_player_2_id,
      ])
        if (counts.has(id)) counts.set(id, counts.get(id)! + 1);
  return counts;
}

/** Alle Rundenzahlen, nach denen alle gleich oft gespielt und ausgesetzt haben. */
export function fairRounds(
  players: number,
  courts: number,
  minRounds: number,
  maxRounds: number,
): FairRounds[] {
  const plays = Array<number>(players).fill(0);
  const full = usableCourts(players, courts);
  const found: FairRounds[] = [];
  for (let rounds = minRounds; rounds <= maxRounds; rounds += 1) {
    const schedule = fairSchedule(plays, courts, rounds);
    if (!schedule) continue;
    const idle = schedule.courtsPerRound.map((used) => full - used);
    found.push({
      ...schedule,
      rounds,
      roundsWithIdleCourts: idle.filter((count) => count > 0).length,
      mostIdleCourts: Math.max(...idle),
    });
  }
  return found;
}
