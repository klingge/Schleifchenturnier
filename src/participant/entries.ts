import {
  confirmedWinner,
  courtName,
  matchPlayerIds,
  type EventData,
  type Player,
  type Round,
} from "@/domain/tournament";
import { shortNames } from "./names";

/** One stretch of the ribbon: a round, the wait for the next one, or the end. */
export type RibbonEntry = {
  key: string;
  label: string;
  short: string;
  status: string;
  won: boolean;
  title: string;
  titleSize: number;
  line: string;
  detail: string;
  announcement: string;
};

const NUMBER_WORDS =
  "null eine zwei drei vier fünf sechs sieben acht neun zehn elf zwölf".split(
    " ",
  );

export const ribbonCount = (wins: number) =>
  wins === 0 ? "Noch 0 Schleifchen." : `Du hast ${wins} Schleifchen.`;

export function rankSentence(leaderboard: Player[], playerId: string) {
  const own = leaderboard.find((player) => player.id === playerId);
  if (!own) return "";
  if (leaderboard[0].wins === 0) return "Noch hat niemand ein Schleifchen.";
  const others =
    leaderboard.filter((player) => player.rank === own.rank).length - 1;
  if (others === 0) return `Du bist auf Rang ${own.rank}.`;
  if (others === 1) return `Du teilst dir Rang ${own.rank} zu zweit.`;
  return `Du teilst dir Rang ${own.rank} mit ${NUMBER_WORDS[others] ?? others} anderen.`;
}

function roundEntry(
  round: Round,
  playerId: string,
  fullName: (id: string) => string,
  shortName: (id: string) => string,
): RibbonEntry {
  const number = round.round_number;
  const base = { key: round.id, label: `Runde ${number}`, won: false };
  const match = round.matches.find((entry) =>
    matchPlayerIds(entry).includes(playerId),
  );
  const closed = round.state === "completed";

  if (!match) {
    const satOut = round.sitting_out_player_ids.includes(playerId);
    const title = satOut ? "Pause" : "Nicht dabei";
    return {
      ...base,
      short: satOut ? "Pause" : "nicht dabei",
      status: "",
      title,
      titleSize: satOut ? 64 : 45,
      line: satOut
        ? closed
          ? "Du hast ausgesetzt."
          : "Du setzt diese Runde aus."
        : closed
          ? "Du hast nicht mitgespielt."
          : "Du spielst diese Runde nicht mit.",
      detail: closed ? "" : "Hol dir was zu trinken.",
      announcement: `Runde ${number}: ${satOut ? "Du setzt aus." : "Du bist nicht dabei."}`,
    };
  }

  const teamA = [match.team_a_player_1_id, match.team_a_player_2_id];
  const teamB = [match.team_b_player_1_id, match.team_b_player_2_id];
  const inTeamA = teamA.includes(playerId);
  const partner = (inTeamA ? teamA : teamB).find((id) => id !== playerId)!;
  const opponents = inTeamA ? teamB : teamA;
  const people = {
    short: `mit ${shortName(partner)}`,
    line: `mit ${fullName(partner)}`,
    detail: `gegen ${opponents.map(fullName).join(" und ")}`,
  };
  const winner = confirmedWinner(match);

  if (winner) {
    const won = (winner === "teamA") === inTeamA;
    const title = won ? "Gewonnen!" : "Verloren";
    return {
      ...base,
      ...people,
      won,
      status: won ? "" : "verloren",
      title,
      titleSize: 45,
      announcement: `Runde ${number}: ${title}`,
    };
  }
  if (closed)
    return {
      ...base,
      ...people,
      status: "ohne Sieger",
      title: "Ohne Sieger",
      titleSize: 45,
      announcement: `Runde ${number} ging ohne Sieger zu Ende.`,
    };
  const court = courtName(match);
  return {
    ...base,
    ...people,
    status: court,
    title: court,
    titleSize: 64,
    announcement: `Runde ${number} ist gelost, du spielst auf ${court}.`,
  };
}

/** Turns the public event data into the ribbon of one person. */
export function ribbonEntries(
  data: EventData,
  playerId: string,
): RibbonEntry[] {
  const names = shortNames(data.players);
  const fullName = (id: string) =>
    data.players.find((player) => player.id === id)?.display_name ??
    "Unbekannt";
  const shortName = (id: string) => names.get(id) ?? "Unbekannt";
  const entries = data.rounds.map((round) =>
    roundEntry(round, playerId, fullName, shortName),
  );
  const last = data.rounds.at(-1);

  if (data.event.finished_at) {
    const wins =
      data.leaderboard.find((player) => player.id === playerId)?.wins ?? 0;
    entries.push({
      key: "finished",
      label: "Turnier beendet",
      short: "Turnier beendet",
      status: "",
      won: false,
      title: "Das war’s!",
      titleSize: 58,
      line:
        wins === 0
          ? "Danke fürs Mitspielen."
          : `Du hast ${wins} Schleifchen geholt.`,
      detail: rankSentence(data.leaderboard, playerId),
      announcement: "Das Turnier ist beendet.",
    });
    return entries;
  }
  if (last && last.state !== "completed") return entries;

  const next = (last?.round_number ?? 0) + 1;
  const planned = data.event.planned_round_count;
  const allPlayed = planned !== null && next > planned;
  entries.push({
    key: "waiting",
    won: false,
    status: "",
    ...(!last
      ? {
          label: "Runde 1",
          short: "wird gleich gelost",
          title: `Hallo ${shortName(playerId)}!`,
          titleSize: 45,
          line: "Gleich wird Runde 1 gelost.",
          detail: "Dein Platz erscheint genau hier.",
          announcement: `Hallo ${shortName(playerId)}, gleich geht es los.`,
        }
      : allPlayed
        ? {
            label: "Geschafft",
            short: "alle Runden gespielt",
            title: "Alles gespielt",
            titleSize: 45,
            line: "Das war die letzte Runde.",
            detail: "Gleich steht das Endergebnis fest.",
            announcement: "Alle Runden sind gespielt.",
          }
        : {
            label: `Runde ${next}`,
            short: "wird gleich gelost",
            title: "Gleich wird gelost",
            titleSize: 37,
            line: "Hol dir was zu trinken.",
            detail: "Dein Platz erscheint dann genau hier.",
            announcement: `Runde ${next} wird gleich gelost.`,
          }),
  });
  return entries;
}
