import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type UIEvent,
} from "react";
import type { EventData, Player } from "@/domain/tournament";
import {
  Bow,
  BowIcon,
  COLORS,
  Disc,
  PersonIcon,
  PodiumIcon,
  WonBow,
} from "./art";
import { clamp, layoutBand, phase, STEP, type BandRow } from "./band-geometry";
import { rankSentence, ribbonCount, ribbonEntries } from "./entries";
import type { RibbonEntry } from "./entries";
import { fitSize, textWidth } from "./measure";
import { Tower } from "./Tower";
import { layoutTower, TOWER_TOP, towerGroups } from "./tower-layout";
import { useStage } from "./use-stage";

const TRANSITION_MS = 1500;
const prefersCalm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Drives the 0..1 way from the ribbon to the ranking and back. */
function useTransition(start: 0 | 1) {
  const [goal, setGoal] = useState<0 | 1>(start);
  const [progress, setProgress] = useState<number>(start);
  const current = useRef<number>(start);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const go = (to: 0 | 1) => {
    cancelAnimationFrame(frame.current);
    setGoal(to);
    const from = current.current;
    const set = (value: number) => {
      current.current = value;
      setProgress(value);
    };
    if (prefersCalm()) {
      set(to);
      return;
    }
    const startedAt = performance.now();
    const duration = TRANSITION_MS * Math.abs(to - from);
    const step = (now: number) => {
      const t = duration ? clamp((now - startedAt) / duration) : 1;
      set(from + (to - from) * t);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };
  return { goal, progress, go };
}

/** Text widths change once the web font has arrived. */
function useFontReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    const done = () => active && setReady(true);
    if (!document.fonts?.load) return;
    void Promise.all(
      [700, 800].map((weight) =>
        document.fonts.load(`${weight} 20px "Gabarito Variable"`),
      ),
    ).then(done, done);
    return () => {
      active = false;
    };
  }, []);
  return ready;
}

const TEXT_WIDTH = 296;

/** Slightly smaller if that avoids a second line, otherwise full size. */
const detailSize = (text: string) => {
  const oneLine = fitSize(text, TEXT_WIDTH - 2, 18, 0, 500);
  return oneLine >= 16 ? oneLine : 17;
};

function RoundText({
  entry,
  row,
  onOpen,
}: {
  entry: RibbonEntry;
  row: BandRow;
  onOpen: () => void;
}) {
  const bigShown = row.bigOpacity >= 0.5;
  const smallShown = row.smallOpacity >= 0.5;
  const isRound = entry.label.startsWith("Runde ");
  return (
    <div className="round" style={{ top: row.top }}>
      <div
        className="round-big"
        aria-hidden={!bigShown}
        style={{
          opacity: row.bigOpacity,
          transform: `skewY(-3.3deg) translateX(${((-TEXT_WIDTH / 2) * (1 - row.scale)).toFixed(1)}px) scale(${row.scale.toFixed(3)})`,
        }}
      >
        <div key={`${entry.key}:${entry.title}`} className="round-content">
          <div className="round-label">
            <span>{entry.label}</span>
            {entry.won && <WonBow width={76} />}
          </div>
          <p
            className="round-title"
            style={{
              fontSize: fitSize(
                entry.title,
                TEXT_WIDTH - 4,
                entry.titleSize,
                24,
                800,
              ),
            }}
          >
            {entry.title}
          </p>
          <p
            className="round-line"
            style={{ fontSize: fitSize(entry.line, TEXT_WIDTH, 25, 17) }}
          >
            {entry.line}
          </p>
          <p
            className="round-detail"
            style={{ fontSize: detailSize(entry.detail) }}
          >
            {entry.detail}
          </p>
        </div>
      </div>
      <button
        type="button"
        className="round-small"
        onClick={onOpen}
        aria-hidden={!smallShown}
        tabIndex={smallShown ? 0 : -1}
        style={{
          opacity: row.smallOpacity,
          pointerEvents: smallShown ? "auto" : "none",
        }}
      >
        {isRound && <span className="round-number">{entry.label}</span>}
        <span className="round-short">{entry.short}</span>
        {entry.status && <span className="round-status">{entry.status}</span>}
        {entry.won && <WonBow width={46} label="gewonnen, ein Schleifchen" />}
      </button>
    </div>
  );
}

export function EventScene({
  data,
  player,
  offline,
  onChangeName,
}: {
  data: EventData;
  /** Without a player only the ranking is shown. */
  player?: Player;
  offline: boolean;
  onChangeName: () => void;
}) {
  const { ref: stageRef, stage } = useStage();
  const fontReady = useFontReady();
  const { goal, progress: z, go } = useTransition(player ? 0 : 1);
  const playerId = player?.id ?? "";
  const H = stage.height;

  const entries = useMemo(
    () => (player ? ribbonEntries(data, playerId) : []),
    [data, playerId],
  );
  const last = Math.max(0, entries.length - 1);
  const wins =
    data.leaderboard.find((entry) => entry.id === playerId)?.wins ?? 0;

  const bandRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(last);
  const openRound = (index: number, smooth = true) =>
    bandRef.current?.scrollTo({
      top: index * STEP,
      behavior: smooth && !prefersCalm() ? "smooth" : "instant",
    });

  // Follow the newest round, unless someone is looking back at older ones.
  const previousLast = useRef<number | null>(null);
  useLayoutEffect(() => {
    const before = previousLast.current;
    previousLast.current = last;
    if (before === null) openRound(last, false);
    else if (before !== last && position > before - 0.6) openRound(last);
  }, [last]);

  const groups = useMemo(
    () => towerGroups(data.leaderboard, playerId),
    [data.leaderboard, playerId],
  );
  const tower = useMemo(
    () => layoutTower(groups, H, (text) => textWidth(text)),
    [groups, H, fontReady],
  );
  const towerRef = useRef<HTMLDivElement>(null);
  const [towerScroll, setTowerScroll] = useState(0);
  const own = tower.spools.find((spool) => spool.own);

  const beforeStart = data.rounds.length === 0 && !data.event.finished_at;
  const toggle = () => {
    if (goal === 0 && towerRef.current) {
      const middle = own ? (own.top + own.bottom) / 2 : 0;
      towerRef.current.scrollTop = tower.scrolls
        ? middle - (TOWER_TOP + H - 166) / 2
        : 0;
      setTowerScroll(towerRef.current.scrollTop);
    }
    go(goal ? 0 : 1);
  };

  const reel = phase(z, 0, 0.5);
  const band = useMemo(
    () =>
      entries.length ? layoutBand(entries.length, position, reel, H) : null,
    [entries.length, position, reel, H],
  );

  // The wound-up spool travels from the corner to its place in the tower.
  const travel = own ? phase(z, 0.45, 0.8) : 0;
  const spoolStyle: CSSProperties = { top: H - 164 };
  if (own) {
    const targetY = (own.top + own.bottom) / 2 + 3.5 - towerScroll;
    const stretch = (own.bottom - own.top + 25) / 155;
    spoolStyle.transform = `translate(${(70 * travel).toFixed(1)}px, ${((targetY - (H - 79)) * travel).toFixed(1)}px) scale(${(1 + 1.036 * travel).toFixed(3)}, ${(1 + (stretch - 1) * travel).toFixed(3)})`;
    spoolStyle.opacity = 1 - phase(z, 0.78, 0.86);
  }
  const bowY = ((tower.spools[0]?.top ?? TOWER_TOP) - 139) * phase(z, 0.6, 0.9);
  const tilt = (position - last) * Math.min(1.2, 3.6 / Math.max(1, last));

  const current = entries.at(-1);
  const sentence = player
    ? rankSentence(data.leaderboard, playerId)
    : `${data.leaderboard.length} Teilnehmer spielen mit.`;

  const onBandScroll = useCallback((event: UIEvent<HTMLDivElement>) => {
    setPosition(event.currentTarget.scrollTop / STEP);
  }, []);

  return (
    <main className="screen" ref={stageRef}>
      <h1 className="sr-only">{data.event.name}</h1>
      <p className="sr-only" role="status">
        {current ? `${current.announcement} ${ribbonCount(wins)}` : "Rangliste"}
      </p>
      <div
        className="stage"
        style={{
          height: H,
          left: stage.left,
          transform: `scale(${stage.scale})`,
        }}
      >
        {band && (
          <div
            className="band"
            ref={bandRef}
            onScroll={onBandScroll}
            inert={goal === 1}
            tabIndex={0}
            role="group"
            aria-label="Deine Runden"
          >
            <div style={{ position: "relative", height: H + last * STEP }}>
              {entries.map((entry, i) => (
                <div
                  key={entry.key}
                  aria-hidden="true"
                  className="snap"
                  style={{ top: i * STEP, height: H }}
                />
              ))}
              <div className="band-view" style={{ height: H }}>
                <svg
                  aria-hidden="true"
                  width="390"
                  height={H - 140}
                  viewBox={`0 0 390 ${H - 140}`}
                >
                  <path d={band.back} fill={COLORS.ribbonDark} />
                  <path d={band.front} fill={COLORS.ribbon} />
                  <path
                    d={band.seam}
                    stroke="#FFFFFF"
                    strokeOpacity=".45"
                    strokeWidth="1.5"
                    fill="none"
                  />
                </svg>
                {entries.map((entry, i) => (
                  <RoundText
                    key={entry.key}
                    entry={entry}
                    row={band.rows[i]}
                    onOpen={() => openRound(i)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div
          className="tower"
          ref={towerRef}
          inert={goal === 0}
          data-scrolls={tower.scrolls || undefined}
          onScroll={(event) => setTowerScroll(event.currentTarget.scrollTop)}
          tabIndex={tower.scrolls ? 0 : undefined}
          style={{
            height: H - 144,
            visibility: z > 0 ? "visible" : "hidden",
          }}
        >
          <Tower layout={tower} groups={groups} progress={z} />
        </div>
        <div
          className="rank"
          inert={goal === 0}
          style={{
            top: H - 140,
            opacity: phase(z, 0.85, 1),
            visibility: z > 0.85 ? "visible" : "hidden",
          }}
        >
          <p>{sentence}</p>
          {player && (
            <button type="button" onClick={onChangeName}>
              Name ändern
            </button>
          )}
        </div>

        <svg
          className="bow"
          aria-hidden="true"
          width="390"
          height="150"
          viewBox="0 0 390 150"
        >
          <g
            transform={`translate(0 ${bowY.toFixed(1)}) rotate(${tilt.toFixed(2)} 195 72)`}
          >
            <Bow tied={!player || wins > 0} count={player ? wins : undefined} />
          </g>
        </svg>

        {player && (
          <svg
            className="spool"
            aria-hidden="true"
            width="390"
            height="164"
            viewBox="0 680 390 164"
            style={spoolStyle}
          >
            <Disc cy={824} rx={84} ry={17} />
            <path d="M135 704H255V818Q195 834 135 818Z" fill={COLORS.ribbon} />
            <path
              d={band?.winding}
              stroke={COLORS.ribbonDark}
              strokeWidth="2"
              fill="none"
            />
            <Disc cy={700} rx={84} ry={17} />
            <ellipse cx="195" cy="700" rx="20" ry="5" fill={COLORS.navy} />
          </svg>
        )}

        {!player ? (
          <button
            type="button"
            className="switch"
            style={{ top: H - 118 }}
            onClick={onChangeName}
          >
            <PersonIcon />
            Namen wählen
          </button>
        ) : beforeStart ? (
          <button
            type="button"
            className="switch is-quiet"
            style={{ top: H - 118 }}
            onClick={onChangeName}
          >
            <PersonIcon />
            Name ändern
          </button>
        ) : (
          <button
            type="button"
            className="switch"
            style={{ top: H - 118 }}
            onClick={toggle}
          >
            {goal ? <BowIcon /> : <PodiumIcon />}
            {goal ? "Mein Band" : "Rangliste"}
          </button>
        )}
      </div>
      {offline && (
        <p className="offline" role="status">
          Keine Verbindung. Du siehst den letzten Stand.
        </p>
      )}
    </main>
  );
}
