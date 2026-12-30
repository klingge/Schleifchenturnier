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
  /** Gewünschte Gesamtdauer in Minuten. */
  totalMinutes: number;
};

export type PlanOptions = {
  /** Wechselzeit zwischen zwei Runden. */
  changeoverMinutes: number;
  /** Angestrebte Spielzeit je Runde. */
  preferredRoundMinutes: number;
  minRoundMinutes: number;
  maxRoundMinutes: number;
};

export const defaultPlanOptions: PlanOptions = {
  changeoverMinutes: 5,
  preferredRoundMinutes: 20,
  minRoundMinutes: 12,
  maxRoundMinutes: 40,
};

export type TournamentPlan = {
  /** "exact" erfüllt alle Eingaben, sonst weicht genau dieser Wert ab. */
  fit: "exact" | "duration" | "players";
  players: number;
  rounds: number;
  /** Reine Spielzeit je Runde. */
  roundMinutes: number;
  /** Gesamtdauer einschließlich Wechselzeiten. */
  totalMinutes: number;
  courtsPerRound: number[];
  gamesPerPlayer: number;
  sitOutsPerPlayer: number;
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

function plansFor(
  { courts, players, totalMinutes }: PlanInput,
  options: PlanOptions,
  allowedDeviation: number,
) {
  const { changeoverMinutes: changeover } = options;
  const plans: { plan: TournamentPlan; score: number }[] = [];
  const maxRounds = Math.floor(
    (totalMinutes + allowedDeviation + changeover) /
      (options.minRoundMinutes + changeover),
  );
  for (let rounds = 1; rounds <= maxRounds; rounds += 1) {
    const available = Math.floor(
      (totalMinutes + changeover) / rounds - changeover,
    );
    const roundMinutes = Math.min(
      options.maxRoundMinutes,
      Math.max(options.minRoundMinutes, available),
    );
    const total = rounds * (roundMinutes + changeover) - changeover;
    const exact = roundMinutes === available;
    if (!exact && Math.abs(total - totalMinutes) > allowedDeviation) continue;
    const schedule = fairSchedule(Array(players).fill(0), courts, rounds);
    if (!schedule) continue;

    // Anteil der Platzzeit, in der wirklich gespielt wird. Freie Plätze, Wechsel
    // und eine zu kurze Gesamtdauer senken ihn.
    const matches = schedule.courtsPerRound.reduce((sum, used) => sum + used);
    const playShare =
      (matches * roundMinutes) /
      (usableCourts(players, courts) * Math.max(total, totalMinutes));
    plans.push({
      plan: {
        fit: exact ? "exact" : "duration",
        players,
        rounds,
        roundMinutes,
        totalMinutes: total,
        courtsPerRound: schedule.courtsPerRound,
        gamesPerPlayer: schedule.gamesPerPlayer,
        sitOutsPerPlayer: rounds - schedule.gamesPerPlayer,
      },
      // Runden nahe der Wunschlänge und viel Spielzeit sind am besten.
      score:
        Math.abs(Math.log(roundMinutes / options.preferredRoundMinutes)) +
        2 * (1 - playShare) +
        (exact ? 0 : Math.abs(total - totalMinutes) / totalMinutes),
    });
  }
  return plans.sort((a, b) => a.score - b.score).map(({ plan }) => plan);
}

/**
 * Bis zu drei Turnierpläne, bei denen alle gleich oft spielen, der beste zuerst.
 * Reichen die exakten Lösungen nicht, folgen Pläne mit etwas anderer Dauer und
 * danach solche mit ein oder zwei Leuten mehr oder weniger. `fit` nennt die
 * Abweichung.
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
  const deviation = Math.min(30, Math.floor(totalMinutes / 3));
  const own = plansFor(input, options, deviation);
  const plans = [
    ...own.filter((plan) => plan.fit === "exact"),
    ...own.filter((plan) => plan.fit === "duration"),
  ];
  for (const delta of [-1, 1, -2, 2]) {
    if (plans.length >= 3) break;
    if (players + delta < 4) continue;
    const [best] = plansFor(
      { ...input, players: players + delta },
      options,
      0,
    ).filter((plan) => plan.fit === "exact");
    if (best) plans.push({ ...best, fit: "players" });
  }
  return plans.slice(0, 3);
}
