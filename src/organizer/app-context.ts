import { createContext, useContext } from "react";
import type { Draw } from "./use-draw";
import type { Tournament } from "./use-tournament";

export type AppContext = {
  tournament: Tournament;
  draw: Draw;
  /** Shortest form of each name that tells people apart. */
  names: Map<string, string>;
  fullNames: Map<string, string>;
  /** Address of the tournament's main page. */
  base: string;
  operator: boolean;
  logout(): void;
};

export const OrganizerContext = createContext<AppContext | null>(null);

export function useApp() {
  const app = useContext(OrganizerContext);
  if (!app) throw new Error("Outside of the organizer app");
  return app;
}
