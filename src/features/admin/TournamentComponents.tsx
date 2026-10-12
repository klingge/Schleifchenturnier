import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  ArrowClockwise,
  ArrowRight,
  Check,
  Copy,
  Link as LinkIcon,
  LockKey,
  Pause,
  PencilSimple,
  Play,
  TennisBall,
  Timer,
  WarningCircle,
} from "@phosphor-icons/react";
import { CourtSurface } from "@/features/tournament/CourtSurface";
import { ScoreSelection } from "./ScoreSelection";
import {
  courtSkinNames,
  courtSkins,
  type CourtSkin,
} from "@/domain/court-skins";

import {
  Alert as UiAlert,
  AlertDescription as UiAlertDescription,
  AlertTitle as UiAlertTitle,
} from "@/components/ui/alert";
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
  DialogTrigger as UiDialogTrigger,
} from "@/components/ui/dialog";
import {
  Field as UiField,
  FieldLabel as UiFieldLabel,
} from "@/components/ui/field";
import { Input as UiInput } from "@/components/ui/input";

import { Skeleton as UiSkeleton } from "@/components/ui/skeleton";
import { getRoundPolicy } from "@/domain/round-rules";
import { cn } from "@/lib/utils";
import {
  courtName,
  type Court,
  type Match,
  type Player,
  type Round,
} from "@/domain/tournament";
import {
  compareCourtsByName,
  getRoundSecondsLeft,
} from "@/admin-dashboard-state";
import {
  useResultCorrection,
  type ResultMutation,
  type RoundResultEntry,
} from "@/features/admin/results";

type EventTab = "dashboard" | "teilnehmer" | "plaetze" | "bestenliste";

export function QR({ url }: { url: string }) {
  const [img, setImg] = useState("");
  return (
    <UiDialog
      onOpenChange={(open) => {
        if (!open) return;
        void import("qrcode")
          .then(({ default: QRCode }) =>
            QRCode.toDataURL(url, {
              width: 420,
              margin: 2,
              color: { dark: "#000000", light: "#ffffff" },
            }),
          )
          .then(setImg);
      }}
    >
      <UiDialogTrigger asChild>
        <UiButton variant="outline">
          <LinkIcon data-icon="inline-start" /> Teilnehmeransicht
        </UiButton>
      </UiDialogTrigger>
      <UiDialogContent className="admin-dialog viewport-dialog sm:max-w-md">
        <UiDialogHeader>
          <UiDialogTitle>Teilnehmeransicht</UiDialogTitle>
        </UiDialogHeader>
        <UiDialogBody className="qr">
          {img ? (
            <img
              src={img}
              alt="QR-Code zur Teilnehmeransicht"
              width="420"
              height="420"
            />
          ) : (
            <UiSkeleton className="size-72" />
          )}
        </UiDialogBody>
        <UiDialogFooter>
          <UiDialogClose asChild>
            <UiButton variant="outline">Schließen</UiButton>
          </UiDialogClose>
          <UiButton onClick={() => navigator.clipboard.writeText(url)}>
            <Copy data-icon="inline-start" /> Link kopieren
          </UiButton>
        </UiDialogFooter>
      </UiDialogContent>
    </UiDialog>
  );
}

export function MatchCard({
  m,
  players,
  entry,
  reveal = false,
  revealDelay = 0,
  skin,
}: {
  m: Match;
  players: Map<string, Player>;
  entry: RoundResultEntry;
  reveal?: boolean;
  revealDelay?: number;
  skin?: CourtSkin;
}) {
  const { teamA: a, teamB: b } = entry.draft;
  const result = entry.editable;
  const canSave = entry.validation === "valid";
  const saved = entry.persistence === "saved";
  const saving = entry.persistence === "saving";
  const failed = entry.persistence === "failed";
  const saveState = saved
    ? "Fertig"
    : failed
      ? "Speichern fehlgeschlagen"
      : saving
        ? "Speichert…"
        : canSave
          ? "Speichert automatisch"
          : "Offen";
  const n = (id: string) => (
    <span className="player-pill">
      <i>{players.get(id)?.emoji}</i>
      <span className="player-name">{players.get(id)?.display_name}</span>
    </span>
  );
  return (
    <article
      className={cn(
        "match court-card",
        result && !canSave && "is-entry-target",
        saved && "is-saved",
        saving && "is-saving",
        failed && "is-save-failed",
        reveal && "is-draw-reveal",
      )}
      style={{ animationDelay: `${revealDelay}ms` }}
    >
      <header className="court-label">
        <b>{courtName(m)}</b>
        {result && (
          <span
            className={cn(
              "court-save-status",
              saved && "saved",
              saving && "saving",
              failed && "failed",
            )}
            role="status"
            aria-live="polite"
          >
            {saved ? (
              <Check weight="bold" aria-hidden="true" />
            ) : failed ? (
              <WarningCircle aria-hidden="true" />
            ) : saving || canSave ? (
              <ArrowClockwise
                className={cn(saving && "is-spinning")}
                aria-hidden="true"
              />
            ) : (
              <PencilSimple aria-hidden="true" />
            )}
            {saveState}
          </span>
        )}
      </header>
      <CourtSurface skin={skin} className="match-board court-board-surface">
        <div className="score-team">
          <div className="team-players">
            {n(m.team_a_player_1_id)}
            {n(m.team_a_player_2_id)}
          </div>
        </div>
        <div className="score-team">
          <div className="team-players">
            {n(m.team_b_player_1_id)}
            {n(m.team_b_player_2_id)}
          </div>
        </div>
      </CourtSurface>
      <footer className="court-result-footer">
        {result ? (
          <ScoreSelection
            court={courtName(m)}
            teamA={[m.team_a_player_1_id, m.team_a_player_2_id]
              .map((id) => players.get(id)?.display_name)
              .join(" & ")}
            teamB={[m.team_b_player_1_id, m.team_b_player_2_id]
              .map((id) => players.get(id)?.display_name)
              .join(" & ")}
            value={entry.draft}
            onChange={entry.replace}
            fullCardTrigger={!canSave}
          />
        ) : (
          <strong className="court-read-score">
            {a ?? "–"} : {b ?? "–"}
          </strong>
        )}
        {failed && (
          <UiButton variant="ghost" onClick={() => entry.replace(entry.draft)}>
            Erneut speichern
          </UiButton>
        )}
      </footer>
    </article>
  );
}

export function ScoreCorrection({
  round,
  match,
  players,
  playerId,
  mutate,
}: {
  round: Round;
  match: Match;
  players: Map<string, Player>;
  playerId: string;
  mutate: ResultMutation;
}) {
  const correction = useResultCorrection({ match, mutate });
  const savedKey =
    match.team_a_games !== null && match.team_b_games !== null
      ? match.team_a_games + ":" + match.team_b_games
      : "";
  const { teamA: a, teamB: b } = correction.draft;
  const editing = correction.editing;
  const saving = correction.persistence === "saving";
  const failed = correction.persistence === "failed";
  const canSave =
    correction.validation === "valid" && correction.persistence !== "saved";
  const playerPill = (id: string) => {
    const player = players.get(id);
    return (
      <span className={id === playerId ? "selected-player" : ""}>
        <i>{player?.emoji}</i>
        {player?.display_name}
      </span>
    );
  };
  return (
    <article className="score-correction">
      <header>
        <div>
          <strong>
            Runde {round.round_number}
            {" \u00b7 "}
            {courtName(match)}
          </strong>
          <small>
            {match.result_type === "missing"
              ? "Als fehlend gewertet"
              : "Gespeichertes Ergebnis"}
          </small>
        </div>
        <div className="correction-match-actions">
          <UiBadge
            variant={
              match.result_type === "missing" ? "destructive" : "secondary"
            }
          >
            {correction.committed
              ? "Aktualisiert"
              : match.result_type === "missing"
                ? "0:0"
                : savedKey}
          </UiBadge>
          {!editing && (
            <UiButton
              type="button"
              size="icon-lg"
              variant="ghost"
              aria-label={`Ergebnis aus Runde ${round.round_number} bearbeiten`}
              onClick={correction.begin}
            >
              <PencilSimple />
            </UiButton>
          )}
        </div>
      </header>
      <div className="correction-teams">
        <div>
          {playerPill(match.team_a_player_1_id)}
          {playerPill(match.team_a_player_2_id)}
        </div>
        <b>
          {a ?? "-"}:{b ?? "-"}
        </b>
        <div>
          {playerPill(match.team_b_player_1_id)}
          {playerPill(match.team_b_player_2_id)}
        </div>
      </div>
      {editing && (
        <footer>
          <ScoreSelection
            court={courtName(match)}
            teamA={[match.team_a_player_1_id, match.team_a_player_2_id]
              .map((id) => players.get(id)?.display_name)
              .join(" & ")}
            teamB={[match.team_b_player_1_id, match.team_b_player_2_id]
              .map((id) => players.get(id)?.display_name)
              .join(" & ")}
            value={correction.draft}
            onChange={correction.replace}
            disabled={saving}
          />
          <div className="correction-editor-actions">
            <UiButton disabled={!canSave || saving} onClick={correction.save}>
              <Check data-icon="inline-start" />
              {saving ? "Speichert\u2026" : "Speichern"}
            </UiButton>
            <UiButton
              type="button"
              variant="ghost"
              disabled={saving}
              onClick={correction.cancel}
            >
              Abbrechen
            </UiButton>
          </div>
          <small className={failed ? "save-state failed" : "save-state"}>
            {failed
              ? "Speichern fehlgeschlagen. Bitte erneut versuchen."
              : canSave
                ? "Bereit zum Speichern"
                : a === b && a !== null
                  ? "Kein Unentschieden möglich"
                  : "Spielstand wählen"}
          </small>
        </footer>
      )}
    </article>
  );
}

export function PlayerEditorHeader({
  player,
  matchCount,
  save,
  editable = true,
}: {
  player: Player;
  matchCount: number;
  save: (name: string) => Promise<void>;
  editable?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(player.display_name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setName(player.display_name);
    setEditing(false);
    setError("");
  }, [player.id, player.display_name]);
  const trimmedName = name.trim();
  const valid =
    trimmedName.length > 0 &&
    trimmedName.length <= 40 &&
    trimmedName !== player.display_name;

  return (
    <div className="correction-player">
      <i>{player.emoji}</i>
      <div className="correction-player-details">
        {editing ? (
          <form
            className="player-name-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!valid) return;
              setSaving(true);
              setError("");
              void save(trimmedName)
                .then(() => setEditing(false))
                .catch((reason) =>
                  setError(
                    reason instanceof Error
                      ? reason.message
                      : "Name konnte nicht gespeichert werden.",
                  ),
                )
                .finally(() => setSaving(false));
            }}
          >
            <UiField data-invalid={Boolean(error)}>
              <UiFieldLabel className="sr-only" htmlFor="player-display-name">
                Teilnehmername
              </UiFieldLabel>
              <UiInput
                id="player-display-name"
                value={name}
                minLength={1}
                maxLength={40}
                required
                autoFocus
                aria-invalid={Boolean(error)}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                }}
              />
            </UiField>
            <div className="player-name-actions">
              <UiButton type="submit" size="sm" disabled={!valid || saving}>
                <Check data-icon="inline-start" />
                {saving ? "Speichert\u2026" : "Speichern"}
              </UiButton>
              <UiButton
                type="button"
                size="sm"
                variant="ghost"
                disabled={saving}
                onClick={() => {
                  setName(player.display_name);
                  setEditing(false);
                  setError("");
                }}
              >
                Abbrechen
              </UiButton>
            </div>
            {error && <small className="player-name-error">{error}</small>}
          </form>
        ) : (
          <div className="player-name-display">
            <strong>{player.display_name}</strong>
            {editable && (
              <UiButton
                type="button"
                size="icon-lg"
                variant="ghost"
                aria-label={`Name von ${player.display_name} bearbeiten`}
                onClick={() => setEditing(true)}
              >
                <PencilSimple />
              </UiButton>
            )}
          </div>
        )}
        <span>
          {matchCount
            ? `${matchCount} abgeschlossene Spiele`
            : "Noch keine abgeschlossenen Spiele"}
        </span>
      </div>
    </div>
  );
}

export function Clock({
  round,
  mutate,
  startAccent = false,
}: {
  round: Round;
  mutate: (p: string, i: RequestInit) => Promise<void>;
  startAccent?: boolean;
}) {
  const policy = getRoundPolicy(round.state);
  const [left, setLeft] = useState(() => getRoundSecondsLeft(round));
  useEffect(() => {
    setLeft(getRoundSecondsLeft(round));
    if (policy.clock !== "running" || !round.expires_at) return;
    const tick = () => {
      setLeft(getRoundSecondsLeft(round));
    };
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [
    round.id,
    round.state,
    round.duration_seconds,
    round.expires_at,
    round.paused_at,
    policy.clock,
  ]);
  if (policy.clock === "hidden") return null;
  return (
    <div className={cn("clock", left === 0 && "is-expired")}>
      <div className="clock-readout">
        <Timer
          aria-hidden="true"
          className={cn(startAccent && "tournament-start-icon")}
        />
        <b role="timer" aria-label={`${left} Sekunden verbleibend`}>
          {String(Math.floor(left / 60)).padStart(2, "0")}:
          {String(left % 60).padStart(2, "0")}
        </b>
      </div>
      <span aria-live="polite">
        {left === 0
          ? "Zeit abgelaufen"
          : policy.clock === "paused"
            ? "Pausiert"
            : "Läuft"}
      </span>
      <div className="clock-actions">
        {policy.allowedActions.includes("pause") ? (
          <UiButton
            size="icon"
            variant="outline"
            aria-label="Runde pausieren"
            onClick={() =>
              mutate(`/admin/rounds/${round.id}/action`, {
                method: "POST",
                body: JSON.stringify({ action: "pause" }),
              })
            }
          >
            <Pause />
          </UiButton>
        ) : (
          <UiButton
            size="icon"
            variant="outline"
            aria-label="Runde fortsetzen"
            onClick={() =>
              mutate(`/admin/rounds/${round.id}/action`, {
                method: "POST",
                body: JSON.stringify({ action: "resume" }),
              })
            }
          >
            <Play />
          </UiButton>
        )}
      </div>
    </div>
  );
}

export function InitialSetupGuide({
  eventId,
  activeTab,
  activePlayers,
  activeCourts,
}: {
  eventId: string;
  activeTab: EventTab;
  activePlayers: number;
  activeCourts: number;
}) {
  const participantsReady = activePlayers >= 4;
  const courtsReady = activeCourts >= 1;
  const tournamentReady = participantsReady && courtsReady;
  const instructions: Record<EventTab, string> = {
    teilnehmer: "Trage mindestens vier aktive Teilnehmer ein.",
    plaetze: "Lege die verfügbaren Plätze an und aktiviere mindestens einen.",
    dashboard: tournamentReady
      ? "Alles bereit: Jetzt kannst du die erste Runde auslosen oder selbst zusammenstellen."
      : "Teilnehmer und Plätze müssen bereit sein, bevor du eine Runde veröffentlichen kannst.",
    bestenliste: "Die Bestenliste füllt sich nach der ersten gespielten Runde.",
  };
  const steps = [
    {
      tab: "teilnehmer" as const,
      label: "Teilnehmer",
      status: `${activePlayers} aktiv`,
      complete: participantsReady,
    },
    {
      tab: "plaetze" as const,
      label: "Plätze",
      status: `${activeCourts} aktiv`,
      complete: courtsReady,
    },
    {
      tab: "dashboard" as const,
      label: "Erste Runde",
      status: tournamentReady ? "Bereit" : "Offen",
      complete: false,
    },
  ];

  return (
    <section
      className="initial-setup-guide"
      aria-labelledby="setup-guide-title"
    >
      <div className="setup-guide-copy">
        <p className="kicker">Turniervorbereitung</p>
        <h2 id="setup-guide-title">In drei Schritten zur ersten Runde</h2>
        <p>{instructions[activeTab]}</p>
      </div>
      <ol className="setup-steps">
        {steps.map((step, index) => (
          <li key={step.tab}>
            <RouterLink
              className={cn(
                "setup-step",
                step.complete && "is-complete",
                activeTab === step.tab && "is-current",
              )}
              to={`/admin/events/${eventId}/${step.tab}`}
              aria-current={activeTab === step.tab ? "step" : undefined}
            >
              <span className="setup-step-marker" aria-hidden="true">
                {step.complete ? <Check weight="bold" /> : index + 1}
              </span>
              <span className="setup-step-copy">
                <strong>{step.label}</strong>
                <small>{step.status}</small>
              </span>
            </RouterLink>
          </li>
        ))}
      </ol>
    </section>
  );
}

function CourtPreview({ skin }: { skin?: CourtSkin }) {
  return <CourtSurface skin={skin} className="court-preview" />;
}

export function CourtManager({
  eventId,
  courts,
  mutate,
  editable = true,
  showSetupAction = false,
  setupReady = false,
  onSetupContinue,
}: {
  eventId: string;
  courts: Court[];
  mutate: (path: string, init: RequestInit) => Promise<void>;
  editable?: boolean;
  showSetupAction?: boolean;
  setupReady?: boolean;
  onSetupContinue?: () => void;
}) {
  const [courtAdding, setCourtAdding] = useState(false);
  const [savingSkin, setSavingSkin] = useState<string | null>(null);
  const courtNameRef = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState("");
  const [editingName, setEditingName] = useState("");
  const editingCourt = courts.find((court) => court.id === editingId);
  const activeCount = courts.filter((court) => court.active).length;
  const atCourtLimit = courts.length >= 13;
  const sortedCourts = useMemo(
    () => [...courts].sort(compareCourtsByName),
    [courts],
  );

  useEffect(() => {
    if (editable && !courtAdding && !atCourtLimit) {
      courtNameRef.current?.focus();
    }
  }, [editable, courtAdding, atCourtLimit]);

  async function addCourt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setCourtAdding(true);
    try {
      await mutate(`/admin/events/${eventId}/courts`, {
        method: "POST",
        body: JSON.stringify({ name: new FormData(form).get("name") }),
      });
      form.reset();
    } catch {
      // Die Fehlermeldung zeigt mutate an; der eingegebene Name bleibt stehen.
    } finally {
      setCourtAdding(false);
    }
  }

  return (
    <UiCard className="control-courts">
      <UiCardHeader>
        <UiCardTitle as="h2">Plätze</UiCardTitle>
        {activeCount !== courts.length && (
          <UiCardDescription>
            {activeCount} von {courts.length} aktiv
          </UiCardDescription>
        )}
        <UiCardAction className="court-add-toolbar">
          {editable && (
            <form className="court-add-form" onSubmit={addCourt}>
              <UiField>
                <UiFieldLabel className="sr-only" htmlFor="court-name">
                  Platzname
                </UiFieldLabel>
                <UiInput
                  ref={courtNameRef}
                  id="court-name"
                  name="name"
                  placeholder="z. B. Halle 1"
                  maxLength={40}
                  disabled={courtAdding || atCourtLimit}
                  aria-busy={courtAdding}
                  required
                />
              </UiField>
              <div className="court-add-actions">
                <UiButton type="submit" disabled={courtAdding || atCourtLimit}>
                  {courtAdding ? "Wird hinzugefügt…" : "Hinzufügen"}
                </UiButton>
              </div>
            </form>
          )}
        </UiCardAction>
      </UiCardHeader>
      <UiCardContent>
        {!editable && (
          <UiAlert className="configuration-lock" role="status">
            <LockKey />
            <UiAlertTitle>Plätze im Lesemodus</UiAlertTitle>
            <UiAlertDescription>
              Änderungen sind nach dem Rundenabschluss wieder möglich.
            </UiAlertDescription>
          </UiAlert>
        )}
        {courts.length > 0 && activeCount === 0 && (
          <div className="court-balance">
            <TennisBall />
            <span>Aktiviere mindestens einen Platz für die nächste Runde.</span>
          </div>
        )}
        <div className="court-visual-grid">
          {sortedCourts.map((court) => (
            <div
              key={court.id}
              className={cn("court-visual-card", !court.active && "off")}
            >
              {editable ? (
                <button
                  type="button"
                  className="court-open"
                  aria-label={`${court.name} umbenennen`}
                  onClick={() => {
                    setEditingId(court.id);
                    setEditingName(court.name);
                  }}
                >
                  <CourtPreview skin={court.skin} />
                  <span className="court-card-label">
                    <strong>{court.name}</strong>
                  </span>
                  <PencilSimple aria-hidden="true" />
                </button>
              ) : (
                <div className="court-open">
                  <CourtPreview skin={court.skin} />
                  <span className="court-card-label">
                    <strong>{court.name}</strong>
                  </span>
                </div>
              )}
              <div
                className="court-skins"
                role="group"
                aria-label={`Belag für ${court.name}`}
                aria-busy={savingSkin === court.id}
              >
                {courtSkins.map((skin) => (
                  <UiButton
                    key={skin}
                    size="sm"
                    variant={
                      (court.skin ?? "green") === skin ? "secondary" : "ghost"
                    }
                    aria-pressed={(court.skin ?? "green") === skin}
                    disabled={!editable || savingSkin !== null}
                    onClick={async () => {
                      setSavingSkin(court.id);
                      try {
                        await mutate(`/admin/courts/${court.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ skin }),
                        });
                      } catch {
                        // The shared mutation handler shows the save error.
                      } finally {
                        setSavingSkin(null);
                      }
                    }}
                  >
                    {courtSkinNames[skin]}
                  </UiButton>
                ))}
              </div>
              {savingSkin === court.id && (
                <small role="status">Belag wird gespeichert…</small>
              )}
              {editable ? (
                <UiButton
                  type="button"
                  size="sm"
                  variant={court.active ? "secondary" : "outline"}
                  className={cn(
                    "court-status-button",
                    court.active && "is-active",
                  )}
                  aria-pressed={Boolean(court.active)}
                  aria-label={`${court.name} ${
                    court.active ? "deaktivieren" : "aktivieren"
                  }`}
                  onClick={() =>
                    mutate(`/admin/courts/${court.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ active: !court.active }),
                    }).catch(() => {})
                  }
                >
                  {court.active && <Check aria-hidden="true" />}
                  {court.active ? "Aktiv" : "Aus"}
                </UiButton>
              ) : !court.active ? (
                <span className="court-read-status">Aus</span>
              ) : null}
            </div>
          ))}
          {courts.length === 0 && (
            <p className="court-empty">
              Noch keine Plätze. Füge den ersten Spielort hinzu.
            </p>
          )}
        </div>
      </UiCardContent>
      {showSetupAction && (
        <UiCardFooter className="setup-continue">
          <UiButton size="lg" disabled={!setupReady} onClick={onSetupContinue}>
            Weiter zum Dashboard <ArrowRight data-icon="inline-end" />
          </UiButton>
        </UiCardFooter>
      )}
      <UiDialog
        open={Boolean(editingCourt)}
        onOpenChange={(open) => {
          if (!open) setEditingId("");
        }}
      >
        <UiDialogContent className="admin-dialog viewport-dialog sm:max-w-md">
          <UiDialogHeader>
            <UiDialogTitle>Platz umbenennen</UiDialogTitle>
          </UiDialogHeader>
          {editingCourt && (
            <form
              className="court-edit-form dialog-form"
              onSubmit={(event) => {
                event.preventDefault();
                void mutate(`/admin/courts/${editingCourt.id}`, {
                  method: "PATCH",
                  body: JSON.stringify({ name: editingName }),
                }).then(() => setEditingId(""));
              }}
            >
              <UiDialogBody>
                <UiField>
                  <UiFieldLabel htmlFor="court-edit-name">
                    Platzname
                  </UiFieldLabel>
                  <UiInput
                    id="court-edit-name"
                    value={editingName}
                    maxLength={40}
                    onChange={(event) => setEditingName(event.target.value)}
                    autoFocus
                    required
                  />
                </UiField>
              </UiDialogBody>
              <UiDialogFooter>
                <UiDialogClose asChild>
                  <UiButton type="button" variant="outline">
                    Abbrechen
                  </UiButton>
                </UiDialogClose>
                <UiButton type="submit">Speichern</UiButton>
              </UiDialogFooter>
            </form>
          )}
        </UiDialogContent>
      </UiDialog>
    </UiCard>
  );
}
