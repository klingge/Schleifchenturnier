import type { Player } from "@/domain/tournament";

const MAX_LENGTH = 16;

const clip = (name: string) =>
  name.length > MAX_LENGTH ? `${name.slice(0, MAX_LENGTH - 1)}…` : name;

/**
 * First names, extended only as far as needed to tell people apart:
 * "Anna", then "Anna K.", then the full name.
 */
export function shortNames(players: Pick<Player, "id" | "display_name">[]) {
  const parts = players.map((player) => {
    const full = player.display_name.trim().replace(/\s+/g, " ");
    const [first, ...rest] = full.split(" ");
    const last = rest.at(-1);
    return {
      id: player.id,
      options: [first, last ? `${first} ${last[0]}.` : full, full],
    };
  });
  const isUnique = (option: number, value: string) =>
    parts.filter(
      (other) =>
        other.options[option].toLocaleLowerCase("de") ===
        value.toLocaleLowerCase("de"),
    ).length === 1;

  return new Map(
    parts.map(({ id, options }) => {
      const level = [0, 1].find((option) => isUnique(option, options[option]));
      // Distinguishing endings must survive, so only first names are clipped.
      return [id, level === 0 ? clip(options[0]) : options[level ?? 2]];
    }),
  );
}
