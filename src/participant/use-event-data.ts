import { useCallback, useEffect, useRef, useState } from "react";
import type { EventData } from "@/domain/tournament";
import { api } from "@/lib/api";

export const POLL_MS = 10_000;

export type EventState = {
  data: EventData | null;
  /** Set while there is nothing to show at all. */
  error: string;
  /** The shown data may be outdated because the last request failed. */
  offline: boolean;
};

/** Loads the public event and keeps it current while the page is visible. */
export function useEventData(slug: string) {
  const [state, setState] = useState<EventState>({
    data: null,
    error: "",
    offline: false,
  });
  // Requests may overtake each other; an older answer never replaces a newer.
  const started = useRef(0);
  const applied = useRef(0);

  const load = useCallback(async () => {
    const request = ++started.current;
    const accept = () => {
      if (request <= applied.current) return false;
      applied.current = request;
      return true;
    };
    try {
      const data = await api<EventData>(
        `/public/events/${encodeURIComponent(slug)}`,
      );
      if (accept()) setState({ data, error: "", offline: false });
    } catch (reason) {
      if (!accept()) return;
      const { status, message } = reason as Error & { status?: number };
      const gone = status === 404 || status === 410;
      setState((previous) =>
        previous.data && !gone
          ? { ...previous, offline: true }
          : {
              data: null,
              error: message || "Das Turnier konnte nicht geladen werden.",
              offline: false,
            },
      );
    }
  }, [slug]);

  useEffect(() => {
    void load();
    const refresh = () => {
      if (document.visibilityState === "visible") void load();
    };
    const timer = window.setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      applied.current = started.current;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [load]);

  return { ...state, reload: load };
}
