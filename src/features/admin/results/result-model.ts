import { confirmedWinner, type Match, type Winner } from "@/domain/tournament";

export type WinnerDraft = Winner | null;
export type ResultPersistence =
  "open" | "dirty" | "saving" | "saved" | "failed";

export type EntryState = {
  matchId: string;
  draft: WinnerDraft;
  persisted: WinnerDraft;
  saving: { token: number; snapshot: Winner } | null;
  failed: WinnerDraft;
  committedInSession: boolean;
};

export function createEntryState(match: Match): EntryState {
  const persisted = confirmedWinner(match);
  return {
    matchId: match.id,
    draft: persisted,
    persisted,
    saving: null,
    failed: null,
    committedInSession: false,
  };
}

export function entryPersistence(state: EntryState): ResultPersistence {
  if (state.saving) return "saving";
  if (state.draft === null) return "open";
  if (state.failed === state.draft) return "failed";
  return state.draft === state.persisted ? "saved" : "dirty";
}

export function beginSave(
  state: EntryState,
  token: number,
  snapshot: Winner,
): EntryState {
  if (state.saving) return state;
  return {
    ...state,
    draft: snapshot,
    failed: null,
    committedInSession: false,
    saving: { token, snapshot },
  };
}

export function finishSave(
  state: EntryState,
  token: number,
  succeeded: boolean,
): EntryState {
  if (!state.saving || state.saving.token !== token) return state;
  const sent = state.saving.snapshot;
  return {
    ...state,
    persisted: succeeded ? sent : state.persisted,
    saving: null,
    failed: succeeded ? null : sent,
    committedInSession: succeeded,
  };
}

export function reconcileEntry(state: EntryState, match: Match): EntryState {
  const persisted = confirmedWinner(match);
  if (state.committedInSession && persisted === null) return state;
  if (state.persisted === persisted) return state;
  const clean =
    !state.saving && state.failed === null && state.draft === state.persisted;
  return clean
    ? { ...state, draft: persisted ?? state.draft, persisted }
    : { ...state, persisted };
}
