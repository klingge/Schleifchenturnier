import { useCallback, useEffect, useRef, useState } from "react";
import type { EventData } from "@/domain/tournament";
import { api } from "@/lib/api";
import { roundStatus, secondsLeft } from "./round-status";
import type { Tournament } from "./use-tournament";

/** Slips fly back into the glass, the glass is shaken, slips fly to the courts. */
export type DrawPhase = "" | "back" | "spin" | "out";

export const BACK_MS = 430;
const SPIN_MS = 480;
const OUT_MS = 1020;

export const prefersCalm = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Closes the current round if necessary and draws the next one. The server
 * starts working at once, the animation only bridges the wait.
 */
export function useDraw(tournament: Tournament | null) {
  const [phase, setPhase] = useState<DrawPhase>("");
  const [drawing, setDrawing] = useState(false);
  const [before, setBefore] = useState<EventData | null>(null);
  const active = useRef(false);
  const alive = useRef(true);
  const wake = useRef<() => void>(() => {});
  const skipped = useRef(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      wake.current();
    };
  }, []);

  const pause = (ms: number) =>
    new Promise<void>((resolve) => {
      if (skipped.current || !alive.current) return resolve();
      const timer = window.setTimeout(resolve, ms);
      wake.current = () => {
        window.clearTimeout(timer);
        resolve();
      };
    });

  const draw = useCallback(async () => {
    if (!tournament || active.current) return;
    active.current = true;
    const shown = tournament.data;
    const { id } = shown.event;
    skipped.current = prefersCalm() || document.hidden;
    setBefore(shown);
    setDrawing(true);

    const work = tournament.enqueue(async () => {
      const fresh = await tournament.load();
      const round = fresh.currentRound;
      let { revision } = fresh.event;
      // Another device was faster: show its round instead of drawing again.
      if (
        round?.id !== shown.currentRound?.id ||
        (round &&
          round.state !== "published" &&
          round.state !== "completed" &&
          !roundStatus(fresh, secondsLeft(round)).scored)
      )
        return;
      if (round && round.state !== "published" && round.state !== "completed") {
        await api(`/admin/rounds/${round.id}/complete`, {
          method: "POST",
          body: JSON.stringify({ expectedRevision: revision }),
        });
        revision += 1;
      }
      await api(`/admin/events/${id}/generate`, {
        method: "POST",
        body: JSON.stringify({ expectedRevision: revision }),
      });
    });

    if (!skipped.current) {
      if (shown.currentRound) {
        setPhase("back");
        await pause(BACK_MS);
      }
      if (!skipped.current && alive.current) {
        setPhase("spin");
        await pause(SPIN_MS);
      }
    }
    const succeeded = await work;
    if (alive.current) {
      setBefore(null);
      if (succeeded && !skipped.current) {
        setPhase("out");
        await pause(OUT_MS);
      }
    }
    active.current = false;
    if (!alive.current) return;
    setPhase("");
    setDrawing(false);
  }, [tournament]);

  const skip = useCallback(() => {
    skipped.current = true;
    wake.current();
  }, []);

  return { phase, drawing, before, draw, skip };
}

export type Draw = ReturnType<typeof useDraw>;
