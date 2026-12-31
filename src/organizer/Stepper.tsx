import { TapedNumber } from "./parts";

/** A value one changes with plus and minus instead of typing it. */
export function Stepper({
  label,
  value,
  text,
  width = 50,
  step = 1,
  min,
  max,
  disabled = false,
  onChange,
}: {
  label: string;
  value: number;
  text?: string;
  width?: number;
  step?: number;
  min: number;
  max: number;
  disabled?: boolean;
  onChange(value: number): void;
}) {
  const move = (delta: number) =>
    onChange(Math.max(min, Math.min(max, value + delta)));
  return (
    <div className="wert-reihe" role="group" aria-label={label}>
      <b>{label}</b>
      <button
        type="button"
        className="mehr"
        aria-label={`${label} verringern`}
        disabled={disabled || value <= min}
        onClick={() => move(-step)}
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
          <path d="M3 10H17" />
        </svg>
      </button>
      <span className="wert" aria-live="polite">
        <TapedNumber
          value={value / step}
          text={text ?? String(value)}
          width={width}
        />
      </span>
      <button
        type="button"
        className="mehr"
        aria-label={`${label} erhöhen`}
        disabled={disabled || value >= max}
        onClick={() => move(step)}
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
          <path d="M3 10H17M10 3V17" />
        </svg>
      </button>
    </div>
  );
}
