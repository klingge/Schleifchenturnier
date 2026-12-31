import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EventData, EventRow } from "@/domain/tournament";
import { api } from "@/lib/api";

export const POLL_MS = 10_000;

type Patch = (data: EventData) => EventData;
type Pending = {
  id: number;
  patch: Patch;
  /** Load that first contains the change; unknown until the server confirmed. */
  settledBy: number | null;
};
export type Change = {
  path: string;
  method: "POST" | "PUT" | "PATCH";
  body: object;
  /** Shows the change at once; it disappears again if the server refuses. */
  patch?: Patch;
};

const statusOf = (cause: unknown) => (cause as { status?: number }).status;

/**
 * The tournament as the server knows it, plus own changes that are still on
 * their way. All writes run one after another, so quick taps never collide.
 */
export function useTournament(eventId: string) {
  const [server, setServer] = useState<EventData | null>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const loads = useRef(0);
  const applied = useRef(0);
  const ids = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const waiting = useRef(0);
  /** For code that runs after a save and must not use an outdated render. */
  const latest = useRef<EventRow | null>(null);

  const accept = useCallback((load: number, data: EventData) => {
    // Requests may overtake each other; an older answer never replaces a newer.
    if (load <= applied.current) return;
    applied.current = load;
    latest.current = data.event;
    setServer(data);
    setOffline(false);
    setPending((entries) =>
      entries.filter(
        (entry) => entry.settledBy === null || entry.settledBy > load,
      ),
    );
  }, []);

  const load = useCallback(async () => {
    const number = ++loads.current;
    const data = await api<EventData>(`/admin/events/${eventId}`);
    accept(number, data);
    return data;
  }, [accept, eventId]);

  const refresh = useCallback(async () => {
    try {
      await load();
    } catch (cause) {
      setOffline(true);
      setServer((current) => {
        if (!current || statusOf(cause) === 404)
          setError((cause as Error).message);
        return current;
      });
    }
  }, [load]);

  useEffect(() => {
    applied.current = loads.current;
    setServer(null);
    setPending([]);
    setError("");
    void refresh();
    const poll = () => {
      if (document.visibilityState === "visible" && waiting.current === 0)
        void refresh();
    };
    const timer = window.setInterval(poll, POLL_MS);
    document.addEventListener("visibilitychange", poll);
    window.addEventListener("online", poll);
    return () => {
      applied.current = loads.current;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
      window.removeEventListener("online", poll);
    };
  }, [refresh]);

  /** Runs a task after all earlier writes; resolves to false if it failed. */
  const enqueue = useCallback(
    (task: () => Promise<unknown>) => {
      waiting.current += 1;
      const result = queue.current.then(async () => {
        try {
          await task();
          setError("");
          return true;
        } catch (cause) {
          setError((cause as Error).message);
          return false;
        } finally {
          waiting.current -= 1;
          if (waiting.current === 0) await refresh();
        }
      });
      queue.current = result;
      return result;
    },
    [refresh],
  );

  const change = useCallback(
    ({ path, method, body, patch }: Change) => {
      const id = ++ids.current;
      if (patch)
        setPending((entries) => [...entries, { id, patch, settledBy: null }]);
      return enqueue(async () => {
        const send = () => api(path, { method, body: JSON.stringify(body) });
        try {
          try {
            await send();
          } catch (cause) {
            // Someone else saved at the same moment. Changes that do not name
            // a revision do not depend on it and may simply be repeated.
            if (statusOf(cause) !== 409 || "expectedRevision" in body)
              throw cause;
            await send();
          }
          setPending((entries) =>
            entries.map((entry) =>
              entry.id === id
                ? { ...entry, settledBy: loads.current + 1 }
                : entry,
            ),
          );
        } catch (cause) {
          setPending((entries) => entries.filter((entry) => entry.id !== id));
          throw cause;
        }
      });
    },
    [enqueue],
  );

  const data = useMemo(
    () =>
      server &&
      pending.reduce((current, entry) => entry.patch(current), server),
    [server, pending],
  );
  const clearError = useCallback(() => setError(""), []);
  return {
    data,
    error,
    offline,
    clearError,
    setError,
    change,
    enqueue,
    load,
    refresh,
    latest,
  };
}

export type Tournament = Omit<ReturnType<typeof useTournament>, "data"> & {
  data: EventData;
};
