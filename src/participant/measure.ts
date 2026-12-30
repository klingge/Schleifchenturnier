export const FONT_FAMILY =
  '"Gabarito Variable", "Trebuchet MS", system-ui, sans-serif';

let context: CanvasRenderingContext2D | null | undefined;

/** Width of a text at 1px font size. Falls back to an estimate without canvas. */
export function textWidth(text: string, weight = 700) {
  if (context === undefined) {
    try {
      context = document.createElement("canvas").getContext("2d");
    } catch {
      context = null;
    }
  }
  if (!context) return text.length * 0.55;
  context.font = `${weight} 100px ${FONT_FAMILY}`;
  return context.measureText(text).width / 100;
}

/** Largest font size up to `max` at which the text still fits the width. */
export const fitSize = (
  text: string,
  width: number,
  max: number,
  min: number,
  weight = 700,
) =>
  Math.max(min, Math.min(max, width / Math.max(0.01, textWidth(text, weight))));
