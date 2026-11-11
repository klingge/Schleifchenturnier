import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Archive,
  Coffee,
  ArrowClockwise,
  Check,
  Timer,
  Trophy,
  Users,
} from "@phosphor-icons/react";
import { Button as UiButton } from "@/components/ui/button";
import { Input as UiInput } from "@/components/ui/input";
import { Empty, Loading, Shell } from "@/components/app-shell";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { courtName, type EventData, type Player } from "@/domain/tournament";
import { ribbonIndex, ribbonNames, wonRibbons } from "@/domain/ribbons";
import { Leaderboard } from "@/features/tournament/Leaderboard";
import { COURT_REVEAL_MS, useMoment } from "@/features/tournament/useMoment";
import { useTournamentAccent } from "@/features/tournament/useTournamentAccent";
import {
  getPublicRoundStatus,
  getVisiblePlayers,
} from "@/features/public/public-event-view";
import {
  getBrowserPlayerStorage,
  readPublicPlayerSelection,
  writePublicPlayerSelection,
} from "@/public-player-selection";

import { PublicCourt } from "./PublicCourt";
import { PublicRoundClock } from "./PublicRoundClock";
import { RibbonCollection, RoundRibbon } from "@/features/tournament/Ribbons";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";

export function PublicEvent() {
  const { slug = "" } = useParams();
  const [endChooserOpen, setEndChooserOpen] = useState(false);
  const [data, setData] = useState<EventData | null>(null),
    [fatalError, setFatalError] = useState(""),
    [connectionError, setConnectionError] = useState(false),
    [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null),
    [selected, setSelected] = useState(() =>
      readPublicPlayerSelection(getBrowserPlayerStorage(), slug),
    ),
    [chooserOpen, setChooserOpen] = useState(
      () => !readPublicPlayerSelection(getBrowserPlayerStorage(), slug),
    ),
    [refreshing, setRefreshing] = useState(false);
  const detailRef = useRef<HTMLElement>(null);
  const dataRef = useRef<EventData | null>(null);
  const refreshingRef = useRef(false);
  const scrollAfterSelectionRef = useRef(false);
  const assignmentReveal = useMoment();
  const tournamentAccent = useTournamentAccent(data);
  const previousAssignmentRef = useRef<{
    event: string;
    round: string | null;
    selected: string;
  } | null>(null);
  const load = useCallback(async () => {
    try {
      const next = await api<EventData>(`/public/events/${slug}`);
      dataRef.current = next;
      setData(next);
      setFatalError("");
      setConnectionError(false);
      setLastUpdatedAt(Date.now());
      return true;
    } catch (reason) {
      const requestError = reason as Error & { status?: number };
      const unavailable =
        requestError.status === 404 || requestError.status === 410;

      if (unavailable) {
        dataRef.current = null;
        setData(null);
        setConnectionError(false);
        setFatalError(requestError.message || "Veranstaltung nicht verfügbar.");
      } else if (dataRef.current) {
        setConnectionError(true);
      } else {
        setFatalError(
          requestError.message ||
            "Die Veranstaltung konnte nicht geladen werden.",
        );
      }
      return false;
    }
  }, [slug]);
  const refresh = async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setRefreshing(true);
    try {
      await load();
    } finally {
      refreshingRef.current = false;
      setRefreshing(false);
    }
  };
  useEffect(() => {
    dataRef.current = null;
    setData(null);
    setFatalError("");
    setConnectionError(false);
    setLastUpdatedAt(null);
    void load();
  }, [load]);
  useEffect(() => {
    const storedSelection = readPublicPlayerSelection(
      getBrowserPlayerStorage(),
      slug,
    );
    setSelected(storedSelection);
    setChooserOpen(!storedSelection);
  }, [slug]);
  const hasData = Boolean(data);
  useEffect(() => {
    if (!hasData) return;
    const timer = window.setInterval(() => {
      void load();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [hasData, load]);
  useEffect(() => {
    if (
      !data ||
      data.event.public_slug !== slug ||
      !selected ||
      data.players.some((player) => player.id === selected)
    )
      return;

    setSelected("");
    setChooserOpen(true);
    writePublicPlayerSelection(getBrowserPlayerStorage(), slug, "");
  }, [data, selected, slug]);
  useEffect(() => {
    if (!data) {
      previousAssignmentRef.current = null;
      assignmentReveal.stop();
      return;
    }
    const previous = previousAssignmentRef.current;
    const round = data.currentRound;
    previousAssignmentRef.current = {
      event: data.event.id,
      round: round?.id ?? null,
      selected,
    };
    if (
      !selected ||
      chooserOpen ||
      data.event.finished_at ||
      previous?.selected !== selected ||
      previous?.event !== data.event.id
    ) {
      assignmentReveal.stop();
      return;
    }
    if (
      round &&
      previous.round !== round.id &&
      ["published", "running", "paused"].includes(round.state)
    )
      assignmentReveal.play(`${round.id}:${selected}`, COURT_REVEAL_MS);
  }, [
    data,
    selected,
    chooserOpen,
    assignmentReveal.play,
    assignmentReveal.stop,
  ]);
  useEffect(() => {
    if (chooserOpen || !selected || !scrollAfterSelectionRef.current) return;
    scrollAfterSelectionRef.current = false;
    detailRef.current?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }, [selected, chooserOpen]);
  const match = useMemo(
    () =>
      data?.currentRound?.matches.find((m) =>
        [
          m.team_a_player_1_id,
          m.team_a_player_2_id,
          m.team_b_player_1_id,
          m.team_b_player_2_id,
        ].includes(selected),
      ),
    [data, selected],
  );
  if (fatalError)
    return (
      <Shell>
        <section className="public-fatal-error" aria-live="assertive">
          <h1 className="sr-only">Veranstaltung nicht verfügbar</h1>
          <Empty icon={<Archive />} title="Nicht verfügbar" text={fatalError} />
          <UiButton onClick={() => void refresh()} disabled={refreshing}>
            <ArrowClockwise aria-hidden="true" />
            {refreshing ? "Versuche erneut…" : "Erneut versuchen"}
          </UiButton>
        </section>
      </Shell>
    );
  if (!data)
    return (
      <Shell>
        <Loading />
      </Shell>
    );
  const currentRound = data.currentRound;
  const selectedPlayer = data.players.find((x) => x.id === selected);
  const p = (id: string) => data.players.find((x) => x.id === id)!;
  const selectPlayer = (playerId: string) => {
    scrollAfterSelectionRef.current = true;
    setSelected(playerId);
    setChooserOpen(false);
    writePublicPlayerSelection(getBrowserPlayerStorage(), slug, playerId);
  };
  let detail = null;
  if (selectedPlayer && !currentRound)
    detail = (
      <div className="public-state calm">
        <b>
          <Timer />
        </b>
        <h2>Noch keine Paarung</h2>
        <p>Die Turnierleitung bereitet die nächste Runde vor.</p>
      </div>
    );
  if (selectedPlayer && currentRound && !match)
    detail = (
      <div
        className={cn(
          "public-state rest",
          assignmentReveal.active === `${currentRound.id}:${selected}` &&
            "is-assignment-reveal",
        )}
      >
        <b>
          <Coffee />
        </b>
        <h2>Du setzt diese Runde aus</h2>
        <p>Kurz durchatmen. Bei der nächsten Runde wieder reinschauen.</p>
      </div>
    );
  if (match) {
    const ids = [
        match.team_a_player_1_id,
        match.team_a_player_2_id,
        match.team_b_player_1_id,
        match.team_b_player_2_id,
      ],
      a = ids.slice(0, 2).includes(selected),
      partner = p(
        (a ? ids.slice(0, 2) : ids.slice(2)).find((x) => x !== selected)!,
      ),
      opps = (a ? ids.slice(2) : ids.slice(0, 2)).map(p);
    const won = currentRound
      ? wonRibbons([currentRound], selected).find(
          (win) => win.matchId === match.id,
        )
      : undefined;
    const ownScore = a ? match.team_a_games : match.team_b_games;
    const opponentScore = a ? match.team_b_games : match.team_a_games;
    const hasResult =
      match.result_type === "played" &&
      ownScore !== null &&
      opponentScore !== null;
    detail = (
      <article
        className={cn(
          "assignment public-court-card",
          assignmentReveal.active === `${currentRound?.id}:${selected}` &&
            "is-assignment-reveal",
        )}
      >
        <header className="public-assignment-summary">
          <div className="public-assignment-court">
            <div className="public-assignment-court-copy">
              <strong>{courtName(match)}</strong>
            </div>
          </div>
        </header>
        <PublicCourt
          court={courtName(match)}
          skin={data.courts.find((c) => c.id === match.court_id)?.skin}
          own={p(selected)}
          partner={partner}
          opponents={opps}
          wonRoundNumber={won?.roundNumber}
        />
        {hasResult && (
          <div className="public-assignment-result">
            <div
              className="public-result-score"
              role="group"
              aria-label={`Dein Doppel ${ownScore}, Gegner ${opponentScore}, Ergebnis bestätigt`}
            >
              <span>Euer Doppel</span>
              <strong>
                {ownScore} : {opponentScore}
              </strong>
              <span>Gegner</span>
            </div>
            {won && (
              <p className="public-win-message">
                <strong>Euer Schleifchen!</strong>
                <span>
                  {ribbonNames[ribbonIndex(won.roundNumber)]} · Für euren Sieg
                  in Runde {won.roundNumber}.
                </span>
              </p>
            )}
          </div>
        )}
      </article>
    );
  }
  const publicStatus = getPublicRoundStatus(currentRound?.state);
  const lastUpdatedLabel = lastUpdatedAt
    ? new Intl.DateTimeFormat("de-DE", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(lastUpdatedAt)
    : "";
  const selectionPanel = chooserOpen || !selectedPlayer;
  const personalStatus = !selectionPanel && !data.event.finished_at;
  const roundStatus = (
    <div
      className="public-round-status"
      key={`${currentRound?.id ?? "lobby"}:${currentRound?.state ?? "preparing"}`}
    >
      <span>
        {currentRound &&
          `Runde ${currentRound.round_number}${data.event.planned_round_count !== null ? ` von ${data.event.planned_round_count}` : ""} · `}
        {publicStatus}
      </span>
      {currentRound && <PublicRoundClock round={currentRound} />}
    </div>
  );
  const detailPanel = (
    <section className="panel detail" ref={detailRef} aria-live="polite">
      {selectionPanel ? (
        <PlayerChooser
          players={data.players}
          selected={selected}
          onSelect={selectPlayer}
        />
      ) : (
        <>
          <div className="public-selected-player">
            <span>
              <i aria-hidden="true">{selectedPlayer.emoji}</i>
              <strong>{selectedPlayer.display_name}</strong>
            </span>
            <UiButton
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Name wechseln"
              onClick={() => setChooserOpen(true)}
            >
              Ändern
            </UiButton>
          </div>
          <div className="public-round-band">
            {roundStatus}
            <RoundRibbon round={currentRound} />
          </div>
          <div className="public-detail-transition">{detail}</div>
          <RibbonCollection
            rounds={data.rounds}
            players={data.players}
            playerId={selectedPlayer.id}
          />
        </>
      )}
      <Dialog>
        <DialogTrigger asChild>
          <UiButton className="mobile-leaderboard-trigger">
            <Trophy />
            Bestenliste
          </UiButton>
        </DialogTrigger>
        <DialogContent className="public-dialog viewport-dialog sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Bestenliste</DialogTitle>
            <DialogDescription>
              Schleifchen für Siege und die ergänzende Spieldifferenz.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Leaderboard players={data.leaderboard} selected={selected} />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </section>
  );
  return (
    <Shell>
      <div className="public-screen">
        <div className="public-page-bar">
          <div className="public-page-heading">
            <h1>{data.event.name}</h1>
            {!personalStatus && (
              <div className="public-round-band">{roundStatus}</div>
            )}
          </div>
        </div>
        {data.event.finished_at ? (
          <section className="panel public-rank-panel" aria-live="polite">
            <div className="title">
              <div>
                <h2>Turnier beendet</h2>
                <span className="title-note">
                  Endwertung · {data.event.name}
                </span>
              </div>
              <Trophy
                aria-hidden="true"
                className={cn(
                  tournamentAccent === "finish" && "tournament-finish-icon",
                )}
              />
            </div>
            <div className="public-selected-player">
              {selectedPlayer && <strong>{selectedPlayer.display_name}</strong>}
              <Dialog open={endChooserOpen} onOpenChange={setEndChooserOpen}>
                <DialogTrigger asChild>
                  <UiButton variant="ghost">
                    {selectedPlayer
                      ? "Name wechseln"
                      : "Eigene Schleifchen ansehen"}
                  </UiButton>
                </DialogTrigger>
                <DialogContent className="public-dialog viewport-dialog sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Deine Schleifchen finden</DialogTitle>
                    <DialogDescription>
                      Wähle deinen Namen für deine persönliche Sammlung.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogBody>
                    <PlayerChooser
                      embedded
                      players={data.players}
                      selected={selected}
                      onSelect={(playerId) => {
                        selectPlayer(playerId);
                        setEndChooserOpen(false);
                      }}
                    />
                  </DialogBody>
                </DialogContent>
              </Dialog>
            </div>
            {selectedPlayer && (
              <RibbonCollection
                rounds={data.rounds}
                players={data.players}
                playerId={selectedPlayer.id}
              />
            )}
            <Leaderboard players={data.leaderboard} selected={selected} />
          </section>
        ) : !currentRound ? (
          detailPanel
        ) : (
          <div className="public">
            {detailPanel}
            <section className="panel public-rank-panel public-desktop-ranking">
              <div className="title">
                <div>
                  <h2>Bestenliste</h2>
                  <span className="title-note">
                    Schleifchen · Spieldifferenz aus gewonnenen und verlorenen
                    Spielen
                  </span>
                </div>
                <Trophy />
              </div>
              <Leaderboard players={data.leaderboard} selected={selected} />
            </section>
          </div>
        )}
        <div className="public-refresh-dock">
          <span
            className={cn(
              "public-refresh-status",
              connectionError && "is-interrupted",
            )}
            role="status"
          >
            <i aria-hidden="true" />
            {connectionError
              ? `Aktualisierung unterbrochen${lastUpdatedLabel ? ` · Stand ${lastUpdatedLabel}` : ""}`
              : "Automatisch aktuell"}
          </span>
          <UiButton
            className={cn("public-refresh", refreshing && "is-refreshing")}
            variant="secondary"
            disabled={refreshing}
            aria-busy={refreshing}
            aria-label={refreshing ? "Aktualisierung läuft" : "Aktualisieren"}
            onClick={() => void refresh()}
          >
            <ArrowClockwise
              className="public-refresh-icon"
              aria-hidden="true"
            />
            {refreshing ? "Aktualisiere…" : "Aktualisieren"}
          </UiButton>
        </div>
      </div>
    </Shell>
  );
}

function PlayerChooser({
  players,
  selected,
  onSelect,
  embedded = false,
}: {
  players: Player[];
  selected: string;
  onSelect: (id: string) => void;
  embedded?: boolean;
}) {
  const [query, setQuery] = useState("");
  const visiblePlayers = useMemo(
    () => getVisiblePlayers(players, query),
    [players, query],
  );

  return (
    <div className="public-player-picker">
      {!embedded && (
        <div className="public-player-picker-heading">
          <div>
            <h2>Wer bist du?</h2>
            <p>Wähle deinen Namen für deine persönliche Spielzuordnung.</p>
          </div>
          <span>{players.length} Namen</span>
        </div>
      )}
      <label className="public-player-search" htmlFor="public-player-search">
        <span>Name suchen</span>
        <UiInput
          id="public-player-search"
          type="search"
          value={query}
          placeholder="Name eingeben"
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {visiblePlayers.length ? (
        <ul className="public-player-list">
          {visiblePlayers.map((player) => (
            <li key={player.id}>
              <button
                type="button"
                className={selected === player.id ? "selected" : ""}
                aria-pressed={selected === player.id}
                onClick={() => onSelect(player.id)}
              >
                <i aria-hidden="true">{player.emoji}</i>
                <strong>{player.display_name}</strong>
                {selected === player.id && <Check aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      ) : players.length ? (
        <p className="public-player-empty">
          Kein Name passt zu „{query.trim()}“. Prüfe die Schreibweise oder
          lösche die Suche.
        </p>
      ) : (
        <div className="public-lobby-empty">
          <Users aria-hidden="true" />
          <strong>Noch niemand eingetragen</strong>
          <p>Neue Teilnehmer erscheinen hier automatisch.</p>
        </div>
      )}
    </div>
  );
}
