export const courtSkins = ["green", "clay", "hard"] as const;
export type CourtSkin = (typeof courtSkins)[number];
export const courtSkinNames: Record<CourtSkin, string> = {
  green: "Grün",
  clay: "Sand",
  hard: "Hartplatz",
};
