import { useLayoutEffect, useRef, useState } from "react";
import { STAGE_WIDTH } from "./band-geometry";

/** Below this height the big round would run into the taper at the spool. */
const MIN_HEIGHT = 612;
const MAX_SCALE = 1.25;

export function fitStage(width: number, height: number) {
  const scale =
    Math.min(width / STAGE_WIDTH, height / MIN_HEIGHT, MAX_SCALE) || 1;
  return {
    scale,
    height: Math.max(MIN_HEIGHT, height / scale),
    left: (width - STAGE_WIDTH * scale) / 2,
  };
}

/** The scene is drawn 390 units wide and scaled to the actual screen. */
export function useStage() {
  const ref = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(() => fitStage(390, 844));
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => {
      if (element.clientWidth && element.clientHeight)
        setStage(fitStage(element.clientWidth, element.clientHeight));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, stage };
}
