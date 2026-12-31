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

export type PlanInput = {
  courts: number;
  players: number;
  /** Gewünschte reine Spielzeit in Minuten, ohne die Wechsel zwischen den Runden. */
  totalMinutes: number;
};

export type PlanOptions = {
  /** Grenzen der reinen Spielzeit je Runde. */
  minRoundMinutes: number;
  maxRoundMinutes: number;
  /** Rundenlängen sind Vielfache davon, damit sie sich gut merken lassen. */
  roundMinutesStep: number;
};

export const defaultPlanOptions: PlanOptions = {
  minRoundMinutes: 15,
  maxRoundMinutes: 25,
  roundMinutesStep: 5,
};

export type TournamentPlan = {
  /** Was vom Wunsch abweicht. Bei "players" darf auch die Dauer etwas abweichen. */
  fit: "exact" | "duration" | "players";
  players: number;
  rounds: number;
  /** Reine Spielzeit je Runde. */
  roundMinutes: number;
  /** Runden mal Spielzeit je Runde. */
  totalMinutes: number;
  courtsPerRound: number[];
  gamesPerPlayer: number;
  sitOutsPerPlayer: number;
  /** Was der Plan gegenüber den Wünschen kostet. */
  tradeoffs: {
    /** Minuten länger (positiv) oder kürzer (negativ) als gewünscht. */
    durationDelta: number;
    /** Leute mehr oder weniger als angegeben. */
    playersDelta: number;
    /** Matches, die entfallen, damit alle gleich oft spielen. */
    idleMatches: number;
  };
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

/** Einbußen eines Plans, jeweils 0 (keine) bis etwa 1. */
type Losses = {
  duration: number;
  idleCourts: number;
  /** Anteil der anderen, die man im besten Fall nicht trifft. */
  unmet: number;
  /** Abstand der Rundenlänge von der Mitte des erlaubten Bereichs. */
  roundLength: number;
};

/** Bei anderer Personenzahl höchstens dieser Anteil der Spielzeit daneben. */
const MAX_PLAYERS_DEVIATION = 0.1;

const lossWeights: Losses = {
  duration: 1,
  idleCourts: 1,
  unmet: 0.5,
  roundLength: 0.5,
};

const lossKeys = Object.keys(lossWeights) as (keyof Losses)[];

type Candidate = { plan: TournamentPlan; losses: Losses };

/** Gleich viele Spiele, aber weiter weg von der Wunschdauer oder mit mehr freien Plätzen. */
const isPointless = (own: Candidate, other: Candidate) =>
  own.plan.gamesPerPlayer === other.plan.gamesPerPlayer &&
  other.losses.duration <= own.losses.duration &&
  other.losses.idleCourts <= own.losses.idleCourts &&
  (other.losses.duration < own.losses.duration ||
    other.losses.idleCourts < own.losses.idleCourts);

/** Alle fairen Pläne für genau diese Personenzahl, der mit den kleinsten Einbußen zuerst. */
function plansFor(
  { courts, players, totalMinutes }: PlanInput,
  options: PlanOptions,
): TournamentPlan[] {
  const middle = (options.minRoundMinutes + options.maxRoundMinutes) / 2;
  const maxDeviation = Math.max(45, Math.floor(totalMinutes / 3));
  const maxRounds = Math.floor(
    (totalMinutes + maxDeviation) / options.minRoundMinutes,
  );
  const candidates: Candidate[] = [];
  for (let rounds = 1; rounds <= maxRounds; rounds += 1) {
    // Die glatte Rundenlänge, die der Wunschdauer am nächsten kommt.
    const { roundMinutesStep: step } = options;
    const nearest = Math.ceil(totalMinutes / rounds / step - 0.5) * step;
    const roundMinutes = Math.min(
      options.maxRoundMinutes,
      Math.max(options.minRoundMinutes, nearest),
    );
    const total = rounds * roundMinutes;
    const durationDelta = total - totalMinutes;
    if (Math.abs(durationDelta) > maxDeviation) continue;
    const schedule = fairSchedule(Array(players).fill(0), courts, rounds);
    if (!schedule) continue;

    const slots = rounds * usableCourts(players, courts);
    const idleMatches =
      slots - schedule.courtsPerRound.reduce((sum, used) => sum + used);
    candidates.push({
      plan: {
        fit: durationDelta === 0 ? "exact" : "duration",
        players,
        rounds,
        roundMinutes,
        totalMinutes: total,
        courtsPerRound: schedule.courtsPerRound,
        gamesPerPlayer: schedule.gamesPerPlayer,
        sitOutsPerPlayer: rounds - schedule.gamesPerPlayer,
        tradeoffs: { durationDelta, playersDelta: 0, idleMatches },
      },
      losses: {
        duration: Math.abs(durationDelta) / totalMinutes,
        idleCourts: idleMatches / slots,
        // Jedes Spiel bringt höchstens drei neue Leute.
        unmet: Math.max(0, 1 - (3 * schedule.gamesPerPlayer) / (players - 1)),
        roundLength: Math.abs(roundMinutes - middle) / middle,
      },
    });
  }
  const score = (losses: Losses) =>
    lossKeys.reduce((sum, key) => sum + lossWeights[key] * losses[key], 0);
  return candidates
    .filter((own) => !candidates.some((other) => isPointless(own, other)))
    .sort((a, b) => score(a.losses) - score(b.losses))
    .map(({ plan }) => plan);
}

/**
 * Bis zu drei Turnierpläne, bei denen alle gleich oft spielen, der mit den
 * kleinsten Einbußen zuerst. Plätze und Leute gelten als gesetzt, die
 * Spielzeit ist ein Wunsch. Erst wenn das keine drei Pläne ergibt, folgen am Ende solche mit
 * ein oder zwei Leuten mehr oder weniger. `tradeoffs` nennt die Einbußen.
 */
export function suggestPlans(
  input: PlanInput,
  overrides: Partial<PlanOptions> = {},
): TournamentPlan[] {
  const { courts, players, totalMinutes } = input;
  if (
    ![courts, players, totalMinutes].every(Number.isSafeInteger) ||
    courts < 1 ||
    players < 4 ||
    totalMinutes < 1
  )
    return [];
  const options = { ...defaultPlanOptions, ...overrides };
  const plans = plansFor(input, options);
  for (const playersDelta of [-1, 1, -2, 2]) {
    if (plans.length >= 3) break;
    if (players + playersDelta < 4) continue;
    const best = plansFor(
      { ...input, players: players + playersDelta },
      options,
    ).find(
      ({ tradeoffs }) =>
        Math.abs(tradeoffs.durationDelta) <=
        totalMinutes * MAX_PLAYERS_DEVIATION,
    );
    if (best)
      plans.push({
        ...best,
        fit: "players",
        tradeoffs: { ...best.tradeoffs, playersDelta },
      });
  }
  return plans.slice(0, 3);
}
