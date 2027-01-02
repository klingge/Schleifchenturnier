import { slipsInGlass, sandInGlass } from "./glass-content";
import { glassPlace } from "./board-layout";
import { useStage } from "./stage";
import type { Step } from "./round-status";
import type { DrawPhase } from "./use-draw";
import { cx } from "./parts";

const JAR =
  "M52 30V44C52 54 14 58 14 84V192Q14 216 38 216H182Q206 216 206 192V84C206 58 168 54 168 44V30";

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const LABELS: Record<Step, string> = {
  people: "Teilnehmer",
  courts: "Plätze",
  draw: "Losen",
  start: "Starten",
  running: "",
  paused: "",
  over: "Abpfiff",
  stamp: "Losen",
  ranking: "Rangliste",
};

/**
 * The one big button of the main page. Its label is always the next step;
 * during a round court sand trickles in until the time is up.
 */
export function Glass({
  step,
  phase,
  names,
  full,
  left,
  duration,
  busy,
  onPress,
}: {
  step: Step;
  phase: DrawPhase;
  names: string[];
  /** All names are in the glass because no round has been drawn yet. */
  full: boolean;
  left: number;
  duration: number;
  busy: boolean;
  onPress(): void;
}) {
  const place = glassPlace(useStage());
  const drawing = phase !== "";
  const ticking = !drawing && (step === "running" || step === "paused");
  const over = !drawing && step === "over";
  const locked = !drawing && step === "stamp";
  const sandy = ticking || over;
  const seconds = Math.max(0, Math.ceil(left));
  const last = ticking && seconds <= 60;
  const open = drawing || sandy || !locked;
  const sand = sandy ? sandInGlass(1 - left / duration) : null;
  const running = step === "running" && ticking;
  const text = drawing ? "Losen" : ticking ? clock(seconds) : LABELS[step];
  const sub = drawing
    ? ""
    : ticking
      ? running
        ? "Anhalten"
        : "Weiter"
      : over
        ? `+${clock(Math.floor(-left))}`
        : step === "start"
          ? `${Math.round(duration / 60)} Min.`
          : "";
  return (
    <button
      type="button"
      className={cx(
        "losglas",
        sandy && "ist-dunkel",
        over && "ist-um",
        locked && "ist-zu",
        last && "ist-eilig",
        running && "ist-laufend",
        phase === "spin" && "ist-geschuettelt",
        text.length > 7 && "ist-lang",
        Boolean(sub) && "mit-unterzeile",
      )}
      style={{
        left: place.left,
        top: place.top,
        width: place.size,
        height: place.size,
      }}
      disabled={locked || drawing}
      aria-busy={busy}
      aria-label={
        ticking
          ? running
            ? "Zeit anhalten"
            : "Zeit weiterlaufen lassen"
          : text
      }
      onClick={onPress}
    >
      <span className="losglas-innen">
        <svg aria-hidden="true" viewBox="-8 -8 236 236">
          <ellipse className="glas-schatten" cx="110" cy="217" rx="98" ry="7" />
          <path className="glas-bauch" d={`${JAR}Z`} />
          <ellipse className="glas-schatten" cx="110" cy="30" rx="58" ry="10" />
          {(full ||
            phase === "back" ||
            phase === "spin" ||
            phase === "out") && (
            <g className={cx("glas-zettel", phase && `ist-${phase}`)}>
              {slipsInGlass(names).map((slip, index) => (
                <g key={index} transform={slip.transform}>
                  <rect
                    className={`ton-${slip.tone}`}
                    x={-slip.width / 2}
                    y={-slip.height / 2}
                    width={slip.width}
                    height={slip.height}
                  />
                  <text
                    y="6"
                    textAnchor="middle"
                    fontSize={Math.min(17, 100 / Math.max(1, slip.name.length))}
                  >
                    {slip.name}
                  </text>
                </g>
              ))}
            </g>
          )}
          {sand && (
            <g className="glas-sand">
              <path className="sand" d={sand.outline} />
              <path className="sand-hell" d={sand.light} />
              <path className="sand-dunkel" d={sand.dark} />
              {running && (
                <>
                  <path
                    className="sand-strahl"
                    d={`M110 -19V${sand.peak.toFixed(1)}`}
                  />
                  <path
                    className="sand-spritzer"
                    d={`M101 ${sand.peak - 3}h.1M119 ${sand.peak - 4}h.1M95 ${sand.peak + 1}h.1M126 ${sand.peak + 1}h.1`}
                  />
                </>
              )}
            </g>
          )}
          <path className="glas-rand" d={JAR} />
          {open && (
            <ellipse className="glas-rand" cx="110" cy="30" rx="58" ry="10" />
          )}
          {!ticking && <path className="glas-glanz" d="M33 74Q40 66 52 62" />}
          <g className={cx("glas-deckel", open && "ist-offen")}>
            <rect
              className="f-metall"
              x="42"
              y="2"
              width="136"
              height="36"
              rx="7"
            />
            <path
              className="f-metall-tief"
              d="M42 28H178V31Q178 38 171 38H49Q42 38 42 31Z"
            />
            <path
              className="deckel-rillen"
              d="M60 10V24M76 10V24M92 10V24M108 10V24M124 10V24M140 10V24M156 10V24"
            />
          </g>
          {!ticking && (
            <>
              <rect
                className="schild-kante"
                x="24"
                y="92"
                width="172"
                height="82"
                rx="12"
              />
              <rect
                className="schild"
                x="24"
                y="84"
                width="172"
                height="82"
                rx="12"
              />
            </>
          )}
          <g className="glas-schrift" textAnchor="middle">
            <text className="gross" x="110" y={sub ? 122 : 140}>
              {text}
            </text>
            {sub && (
              <text className="klein" x={ticking ? 121 : 110} y="152">
                {sub}
              </text>
            )}
            {ticking && (
              <path
                transform={`translate(${running ? 53 : 67} 138)`}
                d={running ? "M2 1H6V15H2ZM10 1H14V15H10Z" : "M3 1L14 8L3 15Z"}
              />
            )}
          </g>
        </svg>
      </span>
    </button>
  );
}
