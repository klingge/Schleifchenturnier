import type { Slip } from "./SlipPicker";

/** What one has entered so far for a tournament that does not exist yet. */
export type Draft = {
  people: Slip[];
  /** Null until chosen: then as many as the people can fill. */
  courts: number | null;
  totalMinutes: number;
};

const KEY = "neues-turnier";
export const emptyDraft: Draft = {
  people: [],
  courts: null,
  totalMinutes: 180,
};

/** Survives a reload, because writing down all the names takes a while. */
export function loadDraft(): Draft {
  try {
    const saved = JSON.parse(
      localStorage.getItem(KEY) ?? "null",
    ) as Draft | null;
    return saved && Array.isArray(saved.people)
      ? { ...emptyDraft, ...saved }
      : emptyDraft;
  } catch {
    return emptyDraft;
  }
}

export function saveDraft(draft: Draft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Without storage the draft lives as long as the page.
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored either.
  }
}
