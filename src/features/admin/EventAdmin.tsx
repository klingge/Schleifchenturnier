import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { NavLink, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Archive,
  Coffee,
  GridFour,
  List,
  TennisBall,
  ClockCounterClockwise,
  ArrowLeft,
  ArrowRight,
  CaretDown,
  Check,
  CheckCircle,
  DotsThreeVertical,
  GearSix,
  LockKey,
  PencilSimple,
  Pause,
  Play,
  Plus,
  Shuffle,
  Trophy,
  Users,
  X,
} from "@phosphor-icons/react";

import {
  Alert as UiAlert,
  AlertDescription as UiAlertDescription,
  AlertTitle as UiAlertTitle,
} from "@/components/ui/alert";
import {
  AlertDialog as UiAlertDialog,
  AlertDialogAction as UiAlertDialogAction,
  AlertDialogCancel as UiAlertDialogCancel,
  AlertDialogContent as UiAlertDialogContent,
  AlertDialogDescription as UiAlertDialogDescription,
  AlertDialogFooter as UiAlertDialogFooter,
  AlertDialogHeader as UiAlertDialogHeader,
  AlertDialogTitle as UiAlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge as UiBadge } from "@/components/ui/badge";
import { Button as UiButton } from "@/components/ui/button";
import {
  Card as UiCard,
  CardAction as UiCardAction,
  CardContent as UiCardContent,
  CardDescription as UiCardDescription,
  CardFooter as UiCardFooter,
  CardHeader as UiCardHeader,
  CardTitle as UiCardTitle,
} from "@/components/ui/card";
import {
  Dialog as UiDialog,
  DialogClose as UiDialogClose,
  DialogContent as UiDialogContent,
  DialogBody as UiDialogBody,
  DialogFooter as UiDialogFooter,
  DialogHeader as UiDialogHeader,
  DialogTitle as UiDialogTitle,
  DialogDescription as UiDialogDescription,
  DialogTrigger as UiDialogTrigger,
} from "@/components/ui/dialog";
import {
  Field as UiField,
  FieldLabel as UiFieldLabel,
} from "@/components/ui/field";
import { TextLengthHint } from "@/components/input-hints";
import { Input as UiInput } from "@/components/ui/input";
import {
  DropdownMenu as UiDropdownMenu,
  DropdownMenuContent as UiDropdownMenuContent,
  DropdownMenuGroup as UiDropdownMenuGroup,
  DropdownMenuItem as UiDropdownMenuItem,
  DropdownMenuSeparator as UiDropdownMenuSeparator,
  DropdownMenuTrigger as UiDropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea as UiScrollArea } from "@/components/ui/scroll-area";
import { Skeleton as UiSkeleton } from "@/components/ui/skeleton";
import { TooltipProvider as UiTooltipProvider } from "@/components/ui/tooltip";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { getEventPolicy } from "@/domain/event-rules";
import {
  EventLifecycleDialog,
  type LifecycleDialogMode,
} from "./EventLifecycleDialog";
import { getRoundPolicy } from "@/domain/round-rules";
import {
  matchPlayerIds,
  type EventData,
  type Player,
} from "@/domain/tournament";
import {
  comparePlayersByName,
  getInitialSetupTab,
  getSittingOutCount,
} from "@/admin-dashboard-state";
import { LogoutMenuItem, type LogoutHandler } from "@/components/app-shell";
import { DeleteEventDialog } from "@/features/admin/DeleteEventDialog";
import { Leaderboard } from "@/features/tournament/Leaderboard";
import { useRoundResults } from "@/features/admin/results";
import { ManualRoundEditor } from "./ManualRoundEditor";
import {
  COURT_REVEAL_MS,
  COURT_REVEAL_STAGGER_MS,
  useMoment,
} from "@/features/tournament/useMoment";
import { useTournamentAccent } from "@/features/tournament/useTournamentAccent";

import sgaLogo from "@/assets/sga-logo.png";
import { RoundRibbon } from "@/features/tournament/Ribbons";
import { ResultProgress } from "./ResultProgress";

const eventTabs = [
  "dashboard",
  "teilnehmer",
  "plaetze",
  "bestenliste",
] as const;
type EventTab = (typeof eventTabs)[number];
const isEventTab = (value: string): value is EventTab =>
  eventTabs.includes(value as EventTab);

import {
  Clock,
  CourtManager,
  InitialSetupGuide,
  MatchCard,
  PlayerEditorHeader,
  QR,
  ScoreCorrection,
} from "@/features/admin/TournamentComponents";

export function EventAdmin({
  logout,
  operator = true,
}: {
  logout: LogoutHandler;
  operator?: boolean;
}) {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const routeLocation = useLocation();
  const requestedTab =
    routeLocation.pathname.split("/").filter(Boolean).at(-1) ?? "";
  const [data, setData] = useState<EventData | null>(null),
    [error, setError] = useState("");
  const dataRef = useRef<EventData | null>(null);
  const setupActivePlayers =
    data?.players.filter((player) => player.active).length ?? 0;
  const setupActiveCourts =
    data?.courts.filter((court) => court.active).length ?? 0;
  const defaultTab: EventTab =
    data && data.rounds.length === 0
      ? getInitialSetupTab(setupActivePlayers, setupActiveCourts)
      : "dashboard";
  const activeTab: EventTab = isEventTab(requestedTab)
    ? requestedTab
    : defaultTab;
  const [lifecycleDialog, setLifecycleDialog] =
    useState<LifecycleDialogMode | null>(null);
  const [generating, setGenerating] = useState(false);
  const generatingRef = useRef(false);
  const drawMix = useMoment();
  const drawReveal = useMoment();
  const tournamentAccent = useTournamentAccent(
    data?.event.id === id ? data : null,
  );
  useEffect(() => {
    if (
      drawReveal.active &&
      (activeTab !== "dashboard" ||
        data?.event.id !== id ||
        data.currentRound?.id !== drawReveal.active ||
        data.currentRound.state !== "published")
    )
      drawReveal.stop();
  }, [activeTab, id, data, drawReveal.active, drawReveal.stop]);
  const [redrawConfirmOpen, setRedrawConfirmOpen] = useState(false);
  const [manualEditorOpen, setManualEditorOpen] = useState(false);
  const [participantAddOpen, setParticipantAddOpen] = useState(false);
  const [participantNameLength, setParticipantNameLength] = useState(0);
  useEffect(() => {
    setParticipantNameLength(0);
  }, [activeTab]);
  const [participantAdding, setParticipantAdding] = useState(false);
  const [correctionPlayerId, setCorrectionPlayerId] = useState("");
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const participantNameRef = useRef<HTMLInputElement>(null);
  const roundPolicy = getRoundPolicy(data?.currentRound?.state);
  const eventPolicy = data
    ? getEventPolicy(data.event, data.currentRound)
    : null;
  const configurationLocked = eventPolicy?.configurationLocked ?? true;
  const load = useCallback(async () => {
    try {
      const next = await api<EventData>(`/admin/events/${id}`);
      dataRef.current = next;
      setData(next);
    } catch (cause) {
      const failure = cause as Error;
      setError(failure.message);
      throw failure;
    }
  }, [id, setData, setError]);
  const mutate = useCallback(
    async (path: string, init: RequestInit) => {
      setError("");
      try {
        await api(path, init);
        await load();
      } catch (cause) {
        const failure = cause as Error;
        setError(failure.message);
        if ((cause as { status?: number }).status === 409)
          await load().catch(() => {});
        throw failure;
      }
    },
    [load, setError],
  );
  const roundResults = useRoundResults({
    round: data?.currentRound ?? null,
    mutate,
  });
  useEffect(() => {
    void load().catch(() => {});
  }, [load]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id]);
  useEffect(() => {
    if (data && data.event.id === id && !isEventTab(requestedTab)) {
      void nav(`/admin/events/${id}/${defaultTab}`, { replace: true });
      return;
    }
  }, [data, defaultTab, id, nav, requestedTab]);
  useEffect(() => {
    if (activeTab !== "teilnehmer" || configurationLocked) {
      setParticipantAddOpen(false);
      return;
    }
    if (participantAddOpen && !participantAdding)
      participantNameRef.current?.focus();
  }, [activeTab, configurationLocked, participantAddOpen, participantAdding]);
  if (!data)
    return error ? (
      <UiAlert variant="destructive">
        <UiAlertTitle>Veranstaltung konnte nicht geladen werden</UiAlertTitle>
        <UiAlertDescription>{error}</UiAlertDescription>
      </UiAlert>
    ) : (
      <div
        className="control-page control-loading"
        aria-label="Veranstaltung lädt"
      >
        <UiCard>
          <UiCardHeader>
            <UiSkeleton className="h-7 w-2/5" />
            <UiSkeleton className="h-4 w-3/5" />
          </UiCardHeader>
        </UiCard>
        <div className="control-desk">
          <UiSkeleton className="h-[560px] w-full rounded-xl" />
          <UiSkeleton className="h-[560px] w-full rounded-xl" />
        </div>
      </div>
    );
  const round = data.currentRound,
    pm = new Map(data.players.map((p) => [p.id, p])),
    correctionPlayer = correctionPlayerId
      ? pm.get(correctionPlayerId)
      : undefined,
    correctionMatches = correctionPlayer
      ? data.rounds
          .filter(
            (item) => getRoundPolicy(item.state).resultAccess === "correction",
          )
          .flatMap((item) =>
            item.matches
              .filter((match) =>
                matchPlayerIds(match).includes(correctionPlayer.id),
              )
              .map((match) => ({ round: item, match })),
          )
          .sort(
            (a, b) =>
              b.round.round_number - a.round.round_number ||
              a.match.court_number - b.match.court_number,
          )
      : [],
    sittingOutPlayers =
      round?.sitting_out_player_ids
        .map((playerId) => pm.get(playerId))
        .filter((player): player is Player => Boolean(player)) ?? [],
    participantCount = data.players.length,
    activePlayers = data.players.filter((p) => p.active).length,
    activeCourts = data.courts.filter((court) => court.active).length,
    nextSitOutCount = getSittingOutCount(activePlayers, activeCourts),
    perfectActiveCount =
      activePlayers >= 4 && activeCourts > 0 && nextSitOutCount === 0,
    initialSetup = data.rounds.length === 0 && !eventPolicy?.archived,
    initialSetupReady = activePlayers >= 4 && activeCourts > 0,
    alphabeticalPlayers = [...data.players].sort(comparePlayersByName),
    rankedPlayers = data.leaderboard,
    lobbyOpen = !configurationLocked,
    resultEntryOpen =
      roundResults.active && !eventPolicy?.archived && !eventPolicy?.finished,
    roundCanComplete = roundResults.progress.canComplete;
  const generate = async () => {
    if (generatingRef.current) return;
    generatingRef.current = true;
    setGenerating(true);
    drawReveal.stop();
    drawMix.play(id, 600);
    try {
      await mutate(`/admin/events/${id}/generate`, {
        method: "POST",
        body: JSON.stringify({ expectedRevision: data.event.revision }),
      });
      const next = dataRef.current;
      if (next?.event.id === id && next.currentRound?.state === "published")
        drawReveal.play(
          next.currentRound.id,
          COURT_REVEAL_MS +
            Math.max(0, next.currentRound.matches.length - 1) *
              COURT_REVEAL_STAGGER_MS,
        );
    } catch {
      /* The shared alert displays the error. */
    } finally {
      drawMix.stop();
      generatingRef.current = false;
      setGenerating(false);
    }
  };
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (participantAdding) return;
    const f = e.currentTarget;
    setParticipantAdding(true);
    try {
      await mutate(`/admin/events/${id}/players`, {
        method: "POST",
        body: JSON.stringify({ name: new FormData(f).get("name") }),
      });
      f.reset();
      setParticipantNameLength(0);
    } catch {
      // The shared error alert contains the actionable API message.
    } finally {
      setParticipantAdding(false);
    }
  }
  return (
    <UiTooltipProvider>
      <div
        className={cn(
          "control-page",
          activeTab !== "dashboard" && "is-utility-view",
        )}
      >
        <aside className="platzplan-sidebar">
          <div className="platzplan-brand">
            <img
              src={sgaLogo}
              alt="SG Arheilgen Tennis"
              width="64"
              height="64"
            />
            <span>
              <strong>SG Arheilgen</strong>
              <small>Schleifchenturnier</small>
            </span>
            <UiButton
              className="platzplan-nav-toggle"
              size="icon-lg"
              variant="ghost"
              aria-label="Navigation öffnen"
              aria-expanded={navigationOpen}
              aria-controls="platzplan-navigation"
              onClick={() => setNavigationOpen((o) => !o)}
            >
              <List />
            </UiButton>
          </div>
          <nav
            id="platzplan-navigation"
            className={cn("platzplan-navigation", navigationOpen && "is-open")}
            aria-label="Veranstaltungsbereiche"
          >
            <NavLink
              to={`/admin/events/${id}/dashboard`}
              onClick={() => setNavigationOpen(false)}
            >
              <TennisBall />
              Runde
            </NavLink>
            <NavLink
              to={`/admin/events/${id}/teilnehmer`}
              onClick={() => setNavigationOpen(false)}
            >
              <Users />
              Teilnehmer
            </NavLink>
            <NavLink
              to={`/admin/events/${id}/plaetze`}
              onClick={() => setNavigationOpen(false)}
            >
              <GridFour />
              Plätze
            </NavLink>
            <NavLink
              to={`/admin/events/${id}/bestenliste`}
              onClick={() => setNavigationOpen(false)}
            >
              <Trophy />
              Bestenliste
            </NavLink>
            <UiButton
              variant="ghost"
              onClick={() => {
                setHistoryOpen(true);
                setNavigationOpen(false);
              }}
            >
              <ClockCounterClockwise />
              Verlauf
            </UiButton>
            <UiButton
              variant="ghost"
              onClick={() => {
                setLifecycleDialog("settings");
                setNavigationOpen(false);
              }}
            >
              <GearSix />
              Einstellungen
            </UiButton>
            <div className="platzplan-sidebar-footer">
              <a
                href={`/event/${data.event.public_slug}`}
                target="_blank"
                rel="noreferrer"
              >
                <ArrowRight />
                Öffentliche Ansicht
              </a>
              <QR
                url={`${window.location.origin}/event/${data.event.public_slug}`}
              />
            </div>
          </nav>
        </aside>
        <UiCard className="control-header">
          <UiCardHeader>
            <UiCardTitle>
              <h1 className="control-event-name">{data.event.name}</h1>
              <span
                className={cn(
                  "control-round-title",
                  round?.state === "completed" && "is-completed",
                )}
              >
                {eventPolicy?.finished && !eventPolicy.archived ? (
                  <Trophy
                    aria-hidden="true"
                    weight="fill"
                    className={cn(
                      tournamentAccent === "finish" && "tournament-finish-icon",
                    )}
                  />
                ) : (
                  round?.state === "completed" && (
                    <CheckCircle aria-hidden="true" weight="fill" />
                  )
                )}
                <span>
                  {activeTab === "dashboard" &&
                  !eventPolicy?.finished &&
                  !eventPolicy?.archived
                    ? `${activePlayers} aktiv · ${activeCourts} ${activeCourts === 1 ? "Platz" : "Plätze"}`
                    : eventPolicy?.archived
                      ? "Archiviert"
                      : eventPolicy?.finished
                        ? "Turnier beendet"
                        : round
                          ? `Runde ${round.round_number}${data.event.planned_round_count !== null ? ` von ${data.event.planned_round_count}` : ""}${
                              round.state === "completed"
                                ? " abgeschlossen"
                                : ""
                            }`
                          : "Vorbereitung"}
                </span>
              </span>
            </UiCardTitle>
            <UiCardAction>
              <div className="control-header-actions">
                {activeTab !== "dashboard" &&
                  !eventPolicy?.finished &&
                  !eventPolicy?.archived &&
                  round &&
                  round?.state !== "completed" &&
                  round?.state !== "published" && (
                    <UiBadge variant="secondary">
                      {round.state === "results"
                        ? "Ergebnisse"
                        : round.state === "paused"
                          ? "Pausiert"
                          : "Läuft"}
                    </UiBadge>
                  )}
                <UiDropdownMenu>
                  <UiDropdownMenuTrigger asChild>
                    <UiButton
                      className="event-actions-trigger"
                      variant="ghost"
                      size="icon-lg"
                      aria-label="Veranstaltungsaktionen öffnen"
                    >
                      <DotsThreeVertical />
                    </UiButton>
                  </UiDropdownMenuTrigger>
                  <UiDropdownMenuContent
                    align="end"
                    className="control-action-menu admin-menu min-w-52"
                  >
                    {operator && (
                      <>
                        <UiDropdownMenuGroup>
                          <UiDropdownMenuItem onSelect={() => nav("/admin")}>
                            <ArrowLeft /> Zur Übersicht
                          </UiDropdownMenuItem>
                        </UiDropdownMenuGroup>
                        <UiDropdownMenuSeparator />
                      </>
                    )}
                    <UiDropdownMenuGroup>
                      <UiDropdownMenuItem
                        onSelect={() => setLifecycleDialog("settings")}
                      >
                        <GearSix /> Einstellungen
                      </UiDropdownMenuItem>
                    </UiDropdownMenuGroup>
                    {operator && (
                      <>
                        <UiDropdownMenuSeparator />
                        <UiDropdownMenuGroup>
                          <UiDropdownMenuItem
                            onSelect={() => setLifecycleDialog("archive")}
                          >
                            <Archive /> Archivieren
                          </UiDropdownMenuItem>
                          <DeleteEventDialog
                            event={data.event}
                            className="admin-dialog"
                            onDeleted={() => nav("/admin")}
                          />
                        </UiDropdownMenuGroup>
                      </>
                    )}
                    <UiDropdownMenuSeparator />
                    <UiDropdownMenuGroup>
                      <LogoutMenuItem logout={logout} />
                    </UiDropdownMenuGroup>
                  </UiDropdownMenuContent>
                </UiDropdownMenu>
              </div>
            </UiCardAction>
          </UiCardHeader>
        </UiCard>
        <UiDialog open={historyOpen} onOpenChange={setHistoryOpen}>
          <UiDialogContent className="admin-dialog viewport-dialog history-dialog sm:max-w-2xl">
            <UiDialogHeader>
              <UiDialogTitle>Rundenverlauf</UiDialogTitle>
              <UiDialogDescription>
                Abgeschlossene Spiele ansehen und Ergebnisse berichtigen.
              </UiDialogDescription>
            </UiDialogHeader>
            <UiDialogBody>
              {data.rounds.filter((r) => r.state === "completed").length ? (
                [...data.rounds]
                  .filter((r) => r.state === "completed")
                  .reverse()
                  .map((r) => (
                    <section key={r.id}>
                      {r.matches.map((m) => (
                        <ScoreCorrection
                          key={m.id}
                          round={r}
                          match={m}
                          players={pm}
                          playerId=""
                          mutate={mutate}
                        />
                      ))}
                    </section>
                  ))
              ) : (
                <p>Noch keine abgeschlossenen Runden.</p>
              )}
            </UiDialogBody>
            <UiDialogFooter>
              <UiDialogClose asChild>
                <UiButton variant="outline">Schließen</UiButton>
              </UiDialogClose>
            </UiDialogFooter>
          </UiDialogContent>
        </UiDialog>
        {lifecycleDialog && (
          <EventLifecycleDialog
            event={data.event}
            round={round}
            mode={lifecycleDialog}
            onClose={() => setLifecycleDialog(null)}
            save={(path, body) =>
              mutate(path, {
                method:
                  lifecycleDialog === "settings" ||
                  lifecycleDialog === "archive"
                    ? "PATCH"
                    : "POST",
                body: JSON.stringify(body),
              })
            }
          />
        )}
        <UiAlertDialog
          open={redrawConfirmOpen}
          onOpenChange={setRedrawConfirmOpen}
        >
          <UiAlertDialogContent className="admin-dialog w-[calc(100%-2rem)] sm:w-full sm:max-w-sm">
            <UiAlertDialogHeader>
              <UiAlertDialogTitle>Aufstellung neu auslosen?</UiAlertDialogTitle>
              <UiAlertDialogDescription>
                Die veröffentlichte Aufstellung wird ersetzt. Die neue Auslosung
                ist sofort für die Teilnehmenden sichtbar.
              </UiAlertDialogDescription>
            </UiAlertDialogHeader>
            <UiAlertDialogFooter>
              <UiAlertDialogCancel>Abbrechen</UiAlertDialogCancel>
              <UiAlertDialogAction
                disabled={generating}
                onClick={() => void generate()}
              >
                Neu auslosen und veröffentlichen
              </UiAlertDialogAction>
            </UiAlertDialogFooter>
          </UiAlertDialogContent>
        </UiAlertDialog>
        {manualEditorOpen && (
          <ManualRoundEditor
            data={data}
            onClose={() => setManualEditorOpen(false)}
            publish={(body) =>
              mutate(`/admin/events/${id}/rounds/manual`, {
                method: "POST",
                body: JSON.stringify(body),
              })
            }
          />
        )}

        {error && (
          <UiAlert variant="destructive">
            <UiAlertTitle>Anfrage fehlgeschlagen</UiAlertTitle>
            <UiAlertDescription>{error}</UiAlertDescription>
          </UiAlert>
        )}
        {initialSetup && (
          <InitialSetupGuide
            eventId={id}
            activeTab={activeTab}
            activePlayers={activePlayers}
            activeCourts={activeCourts}
          />
        )}
        <div
          className={cn(
            "control-desk",
            activeTab === "dashboard" && "control-dashboard",
          )}
        >
          {activeTab === "dashboard" && (
            <UiCard
              className={cn(
                "control-stage",
                lobbyOpen && "is-draw-stage",
                round?.state === "completed" && "is-recap-stage",
              )}
            >
              <UiCardHeader>
                <UiCardTitle as="h2">
                  {eventPolicy?.finished
                    ? "Endwertung"
                    : !round
                      ? "Erste Runde vorbereiten"
                      : round.state === "completed"
                        ? "Aktualisierte Bestenliste"
                        : resultEntryOpen
                          ? `Runde ${round.round_number}${data.event.planned_round_count !== null ? ` von ${data.event.planned_round_count}` : ""} · ${round.state === "paused" ? "Pausiert" : round.state === "results" ? "Ergebnisse" : "Läuft"}`
                          : round.state === "published"
                            ? "Doppel veröffentlicht"
                            : "Runde vorbereiten"}
                </UiCardTitle>
                <UiCardDescription>
                  {eventPolicy?.finished
                    ? "Das Turnier ist beendet. Ergebnisse können weiterhin berichtigt werden."
                    : !round
                      ? "Wer spielt in der ersten Runde zusammen?"
                      : round.state === "completed"
                        ? `Runde ${round.round_number} ist abgeschlossen.`
                        : resultEntryOpen
                          ? "Ergebnisse können eingetragen werden, sobald ein Platz fertig ist."
                          : "Die aktuelle Runde ist für die Teilnehmer sichtbar."}
                </UiCardDescription>
                <UiCardAction className="stage-actions">
                  {resultEntryOpen && (
                    <UiButton
                      size="lg"
                      disabled={!roundCanComplete}
                      onClick={roundResults.completion.run}
                    >
                      <Check data-icon="inline-start" />{" "}
                      {eventPolicy?.finalRound
                        ? "Runde und Turnier abschließen"
                        : "Runde abschließen"}
                    </UiButton>
                  )}
                  {round?.state === "published" &&
                    !eventPolicy?.archived &&
                    !eventPolicy?.finished &&
                    roundPolicy.allowedActions.includes("start") && (
                      <div className="control-actions">
                        <UiButton
                          size="lg"
                          data-primary-round-action
                          onClick={() =>
                            mutate(`/admin/rounds/${round.id}/action`, {
                              method: "POST",
                              body: JSON.stringify({ action: "start" }),
                            })
                          }
                        >
                          <Play data-icon="inline-start" weight="fill" />
                          {round.round_number === 1
                            ? "Erste Runde starten"
                            : "Runde starten"}
                        </UiButton>
                        <UiDropdownMenu>
                          <UiDropdownMenuTrigger asChild>
                            <UiButton
                              className="setup-change-trigger"
                              variant="outline"
                              disabled={generating}
                            >
                              <PencilSimple data-icon="inline-start" />
                              Aufstellung ändern
                              <CaretDown data-icon="inline-end" />
                            </UiButton>
                          </UiDropdownMenuTrigger>
                          <UiDropdownMenuContent
                            align="end"
                            className="control-action-menu admin-menu min-w-52"
                          >
                            <UiDropdownMenuItem
                              onSelect={() => setManualEditorOpen(true)}
                            >
                              <PencilSimple /> Manuell bearbeiten
                            </UiDropdownMenuItem>
                            <UiDropdownMenuItem
                              onSelect={() => setRedrawConfirmOpen(true)}
                            >
                              <Shuffle /> Neu auslosen und veröffentlichen
                            </UiDropdownMenuItem>
                          </UiDropdownMenuContent>
                        </UiDropdownMenu>
                      </div>
                    )}
                  {eventPolicy?.canGenerate && round?.state !== "published" && (
                    <div className="round-creation-actions">
                      <UiButton
                        className="draw-action"
                        size="lg"
                        disabled={
                          generating || activePlayers < 4 || activeCourts === 0
                        }
                        onClick={generate}
                      >
                        <Shuffle data-icon="inline-start" />
                        <span className="draw-action-label">
                          {round?.state === "completed"
                            ? "Nächste Runde auslosen und veröffentlichen"
                            : "Erste Runde auslosen und veröffentlichen"}
                        </span>
                      </UiButton>
                      <UiButton
                        className="manual-creation-action"
                        size="lg"
                        variant="outline"
                        disabled={
                          generating || activePlayers < 4 || activeCourts === 0
                        }
                        onClick={() => setManualEditorOpen(true)}
                      >
                        <PencilSimple data-icon="inline-start" />
                        Manuell zusammenstellen
                      </UiButton>
                      <p className="publication-hint">
                        Die ausgelosten Doppel sind sofort für die Teilnehmer
                        sichtbar.
                      </p>
                    </div>
                  )}
                  {eventPolicy?.canResume && (
                    <UiButton
                      size="lg"
                      onClick={() => setLifecycleDialog("resume")}
                    >
                      <Play data-icon="inline-start" /> Turnier fortsetzen
                    </UiButton>
                  )}
                  {round &&
                    !eventPolicy?.archived &&
                    !eventPolicy?.finished &&
                    roundPolicy.clock !== "hidden" && (
                      <Clock
                        round={round}
                        mutate={mutate}
                        startAccent={tournamentAccent === "start"}
                      />
                    )}
                  {eventPolicy?.canFinish && (
                    <UiButton
                      className="finish-action"
                      variant="ghost"
                      onClick={() => setLifecycleDialog("finish")}
                    >
                      <Trophy data-icon="inline-start" /> Turnier beenden
                    </UiButton>
                  )}
                </UiCardAction>
              </UiCardHeader>
              <UiCardContent>
                {generating && (
                  <div className="draw-feedback" role="status">
                    <div
                      className={cn(
                        "draw-tokens",
                        drawMix.active === id && "is-mixing",
                      )}
                      aria-hidden="true"
                    >
                      {data.players
                        .filter((player) => player.active)
                        .slice(0, 4)
                        .map((player) => (
                          <i key={player.id}>{player.emoji}</i>
                        ))}
                    </div>
                    <span>Doppel werden ausgelost…</span>
                  </div>
                )}
                {round?.state === "completed" && (
                  <div className="round-recap-leaderboard">
                    <Leaderboard players={rankedPlayers} />
                  </div>
                )}
                {round && roundPolicy.configurationLocked && (
                  <>
                    <div className="round-extras">
                      <RoundRibbon round={round} />
                      {sittingOutPlayers.length > 0 && (
                        <UiDialog>
                          <UiDialogTrigger asChild>
                            <UiButton
                              variant="outline"
                              className="sitout-trigger"
                            >
                              <Coffee weight="fill" aria-hidden="true" />
                              {sittingOutPlayers.length}{" "}
                              {sittingOutPlayers.length === 1
                                ? "setzt"
                                : "setzen"}{" "}
                              aus
                            </UiButton>
                          </UiDialogTrigger>
                          <UiDialogContent className="admin-dialog viewport-dialog sm:max-w-md">
                            <UiDialogHeader>
                              <UiDialogTitle>
                                Pause in Runde {round.round_number}
                              </UiDialogTitle>
                              <UiDialogDescription>
                                Diese Teilnehmer setzen aus, alphabetisch nach
                                Namen.
                              </UiDialogDescription>
                            </UiDialogHeader>
                            <UiDialogBody>
                              <ul className="sitout-list">
                                {[...sittingOutPlayers]
                                  .sort(comparePlayersByName)
                                  .map((p) => (
                                    <li key={p.id}>
                                      <span>{p.emoji}</span>
                                      {p.display_name}
                                    </li>
                                  ))}
                              </ul>
                            </UiDialogBody>
                            <UiDialogFooter>
                              <UiDialogClose asChild>
                                <UiButton variant="outline">Schließen</UiButton>
                              </UiDialogClose>
                            </UiDialogFooter>
                          </UiDialogContent>
                        </UiDialog>
                      )}
                    </div>
                    {resultEntryOpen && (
                      <ResultProgress
                        entries={roundResults.entries}
                        total={round.matches.length}
                      />
                    )}
                    <div className="matches dashboard-matches">
                      {round.matches.map((m, index) => (
                        <MatchCard
                          key={m.id}
                          m={m}
                          skin={
                            data.courts.find((c) => c.id === m.court_id)?.skin
                          }
                          players={pm}
                          entry={roundResults.entries.get(m.id)!}
                          reveal={
                            drawReveal.active === round.id &&
                            round.state === "published"
                          }
                          revealDelay={index * COURT_REVEAL_STAGGER_MS}
                        />
                      ))}
                    </div>
                  </>
                )}
              </UiCardContent>
            </UiCard>
          )}
          <section className="control-tab-panel">
            {activeTab === "plaetze" && (
              <CourtManager
                eventId={id}
                courts={data.courts}
                mutate={mutate}
                editable={!configurationLocked}
                showSetupAction={initialSetup}
                setupReady={initialSetupReady}
                onSetupContinue={() => nav(`/admin/events/${id}/dashboard`)}
              />
            )}
            {activeTab === "teilnehmer" && (
              <UiCard className="control-participants">
                <UiCardHeader>
                  <UiCardTitle as="h2">Teilnehmer</UiCardTitle>
                  {activePlayers !== participantCount && (
                    <UiCardDescription>
                      {activePlayers} von {participantCount} aktiv
                    </UiCardDescription>
                  )}
                  {!configurationLocked && (
                    <UiCardAction>
                      <UiButton
                        className="participant-add-trigger"
                        type="button"
                        variant={participantAddOpen ? "secondary" : "default"}
                        aria-expanded={participantAddOpen}
                        aria-controls="participant-add-form"
                        onClick={() => {
                          setParticipantAddOpen((open) => !open);
                          setParticipantNameLength(0);
                        }}
                      >
                        {participantAddOpen ? (
                          <>
                            <X data-icon="inline-start" /> Schließen
                          </>
                        ) : (
                          <>
                            <Plus data-icon="inline-start" /> Hinzufügen
                          </>
                        )}
                      </UiButton>
                    </UiCardAction>
                  )}
                </UiCardHeader>
                <UiCardContent>
                  {configurationLocked && (
                    <UiAlert className="configuration-lock" role="status">
                      <LockKey />
                      <UiAlertTitle>Teilnehmer im Lesemodus</UiAlertTitle>
                      <UiAlertDescription>
                        {eventPolicy?.finished || eventPolicy?.archived
                          ? "Das Turnier ist geschlossen."
                          : "Änderungen sind nach dem Rundenabschluss wieder möglich."}
                      </UiAlertDescription>
                    </UiAlert>
                  )}
                  {!configurationLocked && participantAddOpen && (
                    <form
                      id="participant-add-form"
                      className="participant-add-form"
                      onSubmit={add}
                      onKeyDown={(event) => {
                        if (event.key === "Escape" && !participantAdding) {
                          event.preventDefault();
                          setParticipantAddOpen(false);
                        }
                      }}
                    >
                      <UiField>
                        <UiFieldLabel
                          className="sr-only"
                          htmlFor="participant-name"
                        >
                          Vorname oder Spitzname
                        </UiFieldLabel>
                        <UiInput
                          ref={participantNameRef}
                          id="participant-name"
                          aria-describedby="participant-name-limit"
                          onChange={(e) =>
                            setParticipantNameLength(e.target.value.length)
                          }
                          name="name"
                          maxLength={40}
                          placeholder="Vorname oder Spitzname"
                          disabled={participantAdding}
                          aria-busy={participantAdding}
                          required
                        />
                        <TextLengthHint
                          id="participant-name-limit"
                          length={participantNameLength}
                        />
                      </UiField>
                      <div className="participant-add-actions">
                        <UiButton
                          type="button"
                          variant="outline"
                          disabled={participantAdding}
                          onClick={() => setParticipantAddOpen(false)}
                        >
                          Abbrechen
                        </UiButton>
                        <UiButton type="submit" disabled={participantAdding}>
                          {participantAdding
                            ? "Wird hinzugefügt…"
                            : "Hinzufügen"}
                        </UiButton>
                      </div>
                    </form>
                  )}
                  {alphabeticalPlayers.length > 0 &&
                    (!perfectActiveCount ||
                      activePlayers < 4 ||
                      activeCourts === 0) && (
                      <div className="participant-balance">
                        <Users />
                        <span>
                          {activePlayers === 0
                            ? "Keine aktive Person für die nächste Runde."
                            : activePlayers < 4
                              ? `${activePlayers} aktiv: mindestens 4 für eine Runde.`
                              : activeCourts === 0
                                ? `${activePlayers} aktiv: Aktiviere mindestens einen Platz.`
                                : `${nextSitOutCount} ${
                                    nextSitOutCount === 1
                                      ? "Person setzt"
                                      : "Personen setzen"
                                  } bei automatischer Auslosung aus.`}
                        </span>
                      </div>
                    )}
                  {alphabeticalPlayers.length ? (
                    <UiScrollArea className="participant-scroll">
                      <div className="players control-players">
                        {alphabeticalPlayers.map((p) => (
                          <div
                            key={p.id}
                            className={
                              !p.active ? "player-row off" : "player-row"
                            }
                          >
                            <button
                              type="button"
                              className="player-open"
                              onClick={() => setCorrectionPlayerId(p.id)}
                              aria-label={
                                configurationLocked
                                  ? `Spielhistorie von ${p.display_name} anzeigen`
                                  : `${p.display_name} bearbeiten`
                              }
                            >
                              <i>{p.emoji}</i>
                              <span>
                                <strong>{p.display_name}</strong>
                              </span>
                              {configurationLocked && !p.active && (
                                <small className="player-read-status">
                                  Pausiert
                                </small>
                              )}
                            </button>
                            {!configurationLocked && (
                              <UiButton
                                type="button"
                                size="sm"
                                variant={p.active ? "secondary" : "outline"}
                                className={cn(
                                  "player-status-button",
                                  p.active && "is-active",
                                )}
                                aria-pressed={Boolean(p.active)}
                                aria-label={`${p.display_name} ${
                                  p.active ? "pausieren" : "aktivieren"
                                }`}
                                onClick={() =>
                                  mutate(`/admin/players/${p.id}`, {
                                    method: "PATCH",
                                    body: JSON.stringify({ active: !p.active }),
                                  }).catch(() => {})
                                }
                              >
                                {p.active ? (
                                  <Check aria-hidden="true" />
                                ) : (
                                  <Pause aria-hidden="true" weight="fill" />
                                )}
                                {p.active ? "Aktiv" : "Pausiert"}
                              </UiButton>
                            )}
                          </div>
                        ))}
                      </div>
                    </UiScrollArea>
                  ) : (
                    <p className="participant-empty">
                      {configurationLocked
                        ? "Noch keine Teilnehmer eingetragen."
                        : "Noch keine Teilnehmer. Über „+ Hinzufügen“ geht es los."}
                    </p>
                  )}
                </UiCardContent>
                {initialSetup && (
                  <UiCardFooter className="setup-continue">
                    <UiButton
                      size="lg"
                      disabled={activePlayers < 4}
                      onClick={() => nav(`/admin/events/${id}/plaetze`)}
                    >
                      Weiter zu den Plätzen{" "}
                      <ArrowRight data-icon="inline-end" />
                    </UiButton>
                  </UiCardFooter>
                )}
                <UiDialog
                  open={Boolean(correctionPlayer)}
                  onOpenChange={(open) => {
                    if (!open) setCorrectionPlayerId("");
                  }}
                >
                  <UiDialogContent className="admin-dialog correction-dialog viewport-dialog sm:max-w-3xl">
                    <UiDialogHeader>
                      <UiDialogTitle>
                        {configurationLocked
                          ? "Teilnehmerdetails"
                          : "Teilnehmer bearbeiten"}
                      </UiDialogTitle>
                    </UiDialogHeader>
                    <UiDialogBody>
                      {correctionPlayer && (
                        <>
                          <PlayerEditorHeader
                            player={correctionPlayer}
                            matchCount={correctionMatches.length}
                            editable={!configurationLocked}
                            save={(name) =>
                              mutate(`/admin/players/${correctionPlayer.id}`, {
                                method: "PATCH",
                                body: JSON.stringify({ name }),
                              })
                            }
                          />
                          <div className="correction-section-heading">
                            <div>
                              <h3>Spielhistorie</h3>
                              <p>
                                Abgeschlossene Spiele, neueste Runde zuerst.
                              </p>
                            </div>
                          </div>
                          {correctionMatches.length ? (
                            <div className="correction-list">
                              {correctionMatches.map(({ round, match }) => (
                                <ScoreCorrection
                                  key={match.id}
                                  round={round}
                                  match={match}
                                  players={pm}
                                  playerId={correctionPlayer.id}
                                  mutate={mutate}
                                />
                              ))}
                            </div>
                          ) : (
                            <p className="correction-empty">
                              Für diesen Teilnehmer gibt es noch keinen früheren
                              Spielstand.
                            </p>
                          )}
                        </>
                      )}
                    </UiDialogBody>
                    <UiDialogFooter>
                      <UiDialogClose asChild>
                        <UiButton variant="outline">Schließen</UiButton>
                      </UiDialogClose>
                    </UiDialogFooter>
                  </UiDialogContent>
                </UiDialog>
              </UiCard>
            )}
            {activeTab === "bestenliste" && (
              <UiCard className="control-leaderboard">
                <UiCardHeader>
                  <UiCardTitle as="h2">Bestenliste</UiCardTitle>
                  <UiCardAction>
                    <Trophy />
                  </UiCardAction>
                </UiCardHeader>
                <UiCardContent>
                  <Leaderboard players={data.leaderboard} />
                </UiCardContent>
              </UiCard>
            )}
          </section>
        </div>
      </div>
    </UiTooltipProvider>
  );
}
