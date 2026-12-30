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
