import { createContext, useContext } from "react";

/** Everything is drawn 390 units wide and scaled to the actual screen. */
export const STAGE_WIDTH = 390;
export const SHEET = { left: 12, top: 32, width: 366, head: 76 };
const MIN_HEIGHT = 600;
/** Tablets keep the proportions of a phone instead of stretching the sheet. */
const WIDE_MIN_HEIGHT = 780;
const MAX_SCALE = 1.6;

export type Stage = {
  scale: number;
  left: number;
  height: number;
  /** Space below the sheet, where everything is that one presses. */
  bottom: number;
  sheetHeight: number;
};

export function fitStage(width: number, height: number): Stage {
  const minHeight = width > 500 ? WIDE_MIN_HEIGHT : MIN_HEIGHT;
  const scale =
    Math.min(width / STAGE_WIDTH, height / minHeight, MAX_SCALE) || 1;
  const stageHeight = Math.max(minHeight, height / scale);
  const bottom = Math.min(252, Math.max(196, stageHeight * 0.3));
  return {
    scale,
    left: (width - STAGE_WIDTH * scale) / 2,
    height: stageHeight,
    bottom,
    sheetHeight: stageHeight - SHEET.top - bottom,
  };
}

export const StageContext = createContext<Stage>(fitStage(390, 844));
export const useStage = () => useContext(StageContext);
