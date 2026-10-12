import { matchPlayerIds, type Round } from "./tournament";

export const ribbonNames = [
  "Terrakotta",
  "Salbei",
  "Sonnengelb",
  "Ozeanblau",
  "Flieder",
  "Koralle",
  "Waldgrün",
  "Streifen",
  "Türkis",
  "Rosa",
  "Nachtblau",
  "Bordeaux",
] as const;
export const ribbonIndex = (roundNumber: number) =>
  (((roundNumber - 1) % ribbonNames.length) + ribbonNames.length) %
  ribbonNames.length;
export function wonRibbons(rounds: Round[], playerId: string) {
  return rounds
    .flatMap((round) =>
      round.matches.flatMap((match) => {
        const a = match.team_a_games,
          b = match.team_b_games;
        if (
          match.result_type !== "played" ||
          a === null ||
          b === null ||
          a === b ||
          !matchPlayerIds(match).includes(playerId)
        )
          return [];
        const ownA = [
          match.team_a_player_1_id,
          match.team_a_player_2_id,
        ].includes(playerId);
        if ((ownA && a < b) || (!ownA && b < a)) return [];
        const partnerId = (
          ownA
            ? [match.team_a_player_1_id, match.team_a_player_2_id]
            : [match.team_b_player_1_id, match.team_b_player_2_id]
        ).find((id) => id !== playerId)!;
        return [
          {
            roundNumber: round.round_number,
            matchId: match.id,
            partnerId,
            ownScore: ownA ? a : b,
            opponentScore: ownA ? b : a,
          },
        ];
      }),
    )
    .sort((a, b) => a.roundNumber - b.roundNumber);
}
