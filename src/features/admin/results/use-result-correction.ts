import { useCallback, useEffect, useReducer, useRef } from "react";
import type { Match } from "@/domain/tournament";
import {
  beginSave,
  createEntryState,
  entryPersistence,
  finishSave,
  persistedCorrectionScore,
  reconcileEntry,
  validateScore,
  type EntryState,
  type ScoreDraft,
} from "./result-model";
import type { ResultMutation } from "./use-round-results";

type Action =
  | { type: "source-changed"; match: Match }
  | {
      type: "save-started";
      matchId: string;
      token: number;
      snapshot: ScoreDraft;
    }
  | {
      type: "save-finished";
      matchId: string;
      token: number;
      succeeded: boolean;
    };
const initial = (match: Match) =>
  createEntryState(match, persistedCorrectionScore(match));
function reducer(state: EntryState, action: Action) {
  if (action.type === "source-changed")
    return state.matchId === action.match.id
      ? reconcileEntry(state, persistedCorrectionScore(action.match))
      : initial(action.match);
  if (state.matchId !== action.matchId) return state;
  return action.type === "save-started"
    ? beginSave(state, action.token, action.snapshot)
    : finishSave(state, action.token, action.succeeded);
}

export function useResultCorrection({
  match,
  mutate,
}: {
  match: Match;
  mutate: ResultMutation;
}) {
  const [entry, dispatch] = useReducer(reducer, match, initial);
  const token = useRef(0);
  const inFlight = useRef(new Set<string>());
  useEffect(() => {
    dispatch({ type: "source-changed", match });
  }, [match]);
  const save = useCallback(
    async (snapshot: ScoreDraft) => {
      if (validateScore(snapshot) !== "valid")
        throw new Error(
          "Bitte zwei unterschiedliche ganze Spielstände wählen.",
        );
      if (inFlight.current.has(match.id))
        throw new Error("Das Ergebnis wird bereits gespeichert.");
      inFlight.current.add(match.id);
      const requestToken = ++token.current;
      dispatch({
        type: "save-started",
        matchId: match.id,
        token: requestToken,
        snapshot,
      });
      try {
        await mutate("/admin/matches/" + match.id + "/result", {
          method: "PUT",
          body: JSON.stringify({
            teamAGames: snapshot.teamA,
            teamBGames: snapshot.teamB,
          }),
        });
        dispatch({
          type: "save-finished",
          matchId: match.id,
          token: requestToken,
          succeeded: true,
        });
      } catch (cause) {
        dispatch({
          type: "save-finished",
          matchId: match.id,
          token: requestToken,
          succeeded: false,
        });
        throw cause;
      } finally {
        inFlight.current.delete(match.id);
      }
    },
    [match.id, mutate],
  );
  return {
    draft: entry.draft,
    persistence: entryPersistence(entry),
    committed: entry.committedInSession,
    save,
  };
}
