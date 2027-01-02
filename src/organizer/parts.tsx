import {
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from "react";
import { tilt } from "./board-layout";
import { fitStage, StageContext } from "./stage";

export const cx = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(" ");

/** The green clipboard that fills the screen, whatever its size. */
export function Board({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(() => fitStage(390, 844));
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", "#2f6b5c");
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
  return (
    <StageContext value={stage}>
      <div className="brett" ref={ref}>
        <main
          className={cx("schirm", stage.bottom < 240 && "ist-knapp")}
          style={
            {
              height: stage.height,
              transform: `translateX(${stage.left}px) scale(${stage.scale})`,
              "--unten": `${stage.bottom}px`,
            } as CSSProperties
          }
        >
          {children}
        </main>
      </div>
    </StageContext>
  );
}

function Clip() {
  return (
    <svg
      className="klammer"
      aria-hidden="true"
      width="200"
      height="54"
      viewBox="0 0 200 54"
    >
      <path
        className="f-metall"
        d="M0 54V34Q0 26 8 26H62Q70 26 72 16L74 0H126L128 16Q130 26 138 26H192Q200 26 200 34V54Z"
      />
      <path className="f-metall-tief" d="M0 46H200V54H0Z" />
    </svg>
  );
}

export function Sheet({
  title,
  hint,
  alarm = false,
  raised = false,
  children,
}: {
  title: ReactNode;
  hint?: ReactNode;
  alarm?: boolean;
  /** Above the glass while slips are flying. */
  raised?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={cx("blatt", raised && "ist-oben")}>
      <Clip />
      <div className="kopf">
        {title}
        <span className={cx("hinweis", alarm && "ist-rot")} aria-live="polite">
          {hint}
        </span>
      </div>
      {children}
    </section>
  );
}

/** The one yellow button of a page: whatever comes next. */
export function MainButton({
  children,
  sub,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { sub?: string }) {
  return (
    <button type="button" className="etikett ist-breit" {...props}>
      {children}
      {sub && <small>{sub}</small>}
    </button>
  );
}

export function QuietButton({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cx("knopf", className)} {...props} />;
}

/** An entry of a list: what it is, a note by hand and how it stands. */
export function TwoLineRow({
  title,
  note,
  state,
  pressed,
  disabled,
  onClick,
}: {
  title: string;
  note: string;
  state: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick(): void;
}) {
  return (
    <button
      type="button"
      className="zeile ist-doppelt"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      <span>
        <b>{title}</b>
        <i>{note}</i>
      </span>
      <span className="stand">{state}</span>
    </button>
  );
}

/** A refused change or a lost connection, stuck onto the clipboard. */
export function Notice({ text, onClose }: { text: string; onClose(): void }) {
  if (!text) return null;
  return (
    <div className="meldung" role="alert">
      <span>{text}</span>
      <button type="button" className="knopf" onClick={onClose}>
        Gut
      </button>
    </div>
  );
}

const BOW =
  "M31 18C25 7 11 1 5 5C0 9 1 31 6 35C11 39 25 32 31 25ZM41 18C47 7 61 1 67 5C72 9 71 31 66 35C61 39 47 32 41 25ZM29.5 29C27 38 20 45 11 50L21 52L23 61C31 53 35 42 35.5 31.5ZM42.5 29C45 38 52 45 61 50L51 52L49 61C41 53 37 42 36.5 31.5Z";
const KNOT =
  "M33 15H39Q42 15 42 18V26Q42 29 39 29H33Q30 29 30 26V18Q30 15 33 15Z";
const TURNS = [-9, 7, -5, 11, -12, 5, 8, -7, 3];

/** The red bow stands for a win and for nothing else. */
export function Stamp({
  turn,
  fresh = false,
  className,
  size = 64,
  style,
}: {
  turn: number;
  fresh?: boolean;
  className?: string;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <svg
      className={cx("stempel", className, fresh && "ist-neu")}
      aria-hidden="true"
      width={size}
      height={(size * 57) / 64}
      viewBox="0 0 72 64"
      style={
        {
          ...style,
          "--dreh": `${TURNS[turn % TURNS.length]}deg`,
        } as CSSProperties
      }
    >
      <path className="stempel-farbe" d={BOW + KNOT} />
      <path
        className="stempel-falten"
        d="M27 20C21 15 14 13 10 15M27 23.5C21 27 15 28 11 27M45 20C51 15 58 13 62 15M45 23.5C51 27 57 28 61 27M30 17.5V26.5M42 17.5V26.5M31.5 29H40.5"
      />
      {size > 40 && (
        <path
          className="stempel-luecken"
          d="M15 6.5l1.8 .6-.7 1.5-1.6-.6ZM6 21l1.3 1-1 1.4-1-1.2ZM55 32l2 .3-.8 1.5-1.7-.5ZM64 9l1.3 1.2-1.4 .8-.8-1.3ZM22 45l1.6 .8-1 1.3-1.3-.9ZM50 46l1.3 1.4-1.7 .5-.6-1.2ZM35 20l1.2 .5-.4 1.2-1.3-.4ZM20 30l1 .8-1 .8-.8-.9Z"
        />
      )}
    </svg>
  );
}

export function BlankBow({ side }: { side: "links" | "rechts" }) {
  return (
    <svg
      className={cx("schleife-leer", side)}
      aria-hidden="true"
      width="50"
      height="44"
      viewBox="0 0 72 64"
    >
      <path d={BOW} />
      <path d={KNOT} />
    </svg>
  );
}

/** A number on squared paper; each new one is stuck over the last ones. */
export function TapedNumber({
  value,
  text = String(value),
  previous = [],
  width,
}: {
  value: number;
  text?: string;
  previous?: string[];
  width?: number;
}) {
  const [first] = useState(value);
  const papers = [...previous, text];
  return papers.map((paper, index) => {
    const turn = value + index - papers.length + 13;
    const top = index === papers.length - 1;
    return (
      <span
        key={`${turn}-${paper}`}
        aria-hidden={!top || undefined}
        className={cx(
          "rundenzettel",
          top && value !== first && "ist-neu",
          paper.length > 6 && "ist-lang",
        )}
        style={
          {
            "--breite": width && `${width}px`,
            "--dreh": `${[-5, 4, -2, 6, -4, 3][turn % 6] / (width ? 2 : 1)}deg`,
            "--dx": `${[0, 2, -2, 1, -1][turn % 5]}px`,
          } as CSSProperties
        }
      >
        {paper}
      </span>
    );
  });
}

/** Chosen things are circled by pen, slightly askew like by hand. */
export function PenCircle() {
  return (
    <svg
      className="kringel"
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <path d="M62 7C38 -1 9 8 4 40C-1 76 24 97 54 96C84 95 99 72 96 42C93 14 70 3 41 9" />
    </svg>
  );
}

/** A box to tick on a form. */
export function TickBox({ ticked }: { ticked: boolean }) {
  return (
    <span className="kasten">
      {ticked && (
        <svg aria-hidden="true" width="42" height="44" viewBox="0 0 42 44">
          <path className="strich" pathLength="1" d="M7 9C15 17 26 29 36 38" />
          <path className="strich" pathLength="1" d="M36 5C27 15 14 29 5 39" />
        </svg>
      )}
    </span>
  );
}

/** A name on a piece of paper, struck through when it does not take part. */
export function NameSlip({
  name,
  index,
  crossed = false,
  fresh = false,
  picked = false,
  label,
  pressed,
  onClick,
  disabled,
}: {
  name: string;
  index: number;
  crossed?: boolean;
  fresh?: boolean;
  picked?: boolean;
  label: string;
  pressed?: boolean;
  onClick(): void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="person"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      <span className={cx(fresh && "drauf")}>
        <span
          className={cx("zettel", crossed && "ist-blass")}
          style={{
            transform: `rotate(${tilt(index)}deg)`,
            fontSize: Math.max(12, Math.min(25, 228 / name.length)),
          }}
        >
          {name}
        </span>
      </span>
      {picked && <PenCircle />}
      {crossed && (
        <svg aria-hidden="true" width="104" height="46" viewBox="0 0 100 46">
          <path className="strich" pathLength="1" d="M6 27C28 21 48 26 94 18" />
        </svg>
      )}
    </button>
  );
}
