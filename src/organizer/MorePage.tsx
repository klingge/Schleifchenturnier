import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "./app-context";
import { MainButton, QuietButton, Sheet } from "./parts";
import { counted } from "./plan-text";
import { roundStatus } from "./round-status";
import { whistle } from "./whistle";

type Question = "redraw" | "resume" | "archive";

/** Everything one rarely needs, one line each. */
export function MorePage() {
  const { tournament, draw, base, operator, logout } = useApp();
  const { data } = tournament;
  const { event, courts, currentRound: round } = data;
  const navigate = useNavigate();
  const [question, setQuestion] = useState<Question | null>(null);
  const [busy, setBusy] = useState(false);
  const { canFinish, policy } = roundStatus(data, 0);
  const published = round?.state === "published";
  const played = data.rounds.filter((item) => item.state === "completed");
  const active = courts.filter((court) => court.active).length;

  const questions: Record<
    Question,
    { text: string; yes: string; run(): Promise<boolean> | void }
  > = {
    redraw: {
      text: "Alle Zettel kommen zurück ins Glas.",
      yes: "Ja, neu losen",
      run: () => {
        void draw.draw();
        void navigate(base);
      },
    },
    resume: {
      text:
        event.planned_round_count === null
          ? "Dann kannst du die nächste Runde losen."
          : "Es kommt eine Runde dazu.",
      yes: "Ja, weiterspielen",
      run: async () => {
        const done = await tournament.change({
          path: `/admin/events/${event.id}/resume`,
          method: "POST",
          body: {
            expectedRevision: event.revision,
            plannedRoundCount:
              event.planned_round_count === null
                ? null
                : Math.max(event.planned_round_count, policy.minRounds),
          },
        });
        if (done) void navigate(base);
        return done;
      },
    },
    archive: {
      text: "Danach sehen die Leute das Turnier auf dem Handy nicht mehr.",
      yes: "Ja, archivieren",
      run: () =>
        tournament.change({
          path: `/admin/events/${event.id}`,
          method: "PATCH",
          body: { expectedRevision: event.revision, status: "archived" },
        }),
    },
  };
  const asked = question && questions[question];

  const row = (
    label: string,
    note: ReactNode,
    target: string | (() => void),
    disabled = false,
  ) => (
    <button
      type="button"
      className="zeile"
      disabled={disabled}
      onClick={() =>
        typeof target === "string"
          ? void navigate(`${base}/${target}`)
          : target()
      }
    >
      {label}
      <i>{note}</i>
    </button>
  );

  return (
    <>
      <Sheet title={<h1 className="titel">Mehr</h1>}>
        <div className="liste">
          {!policy.archived &&
            row("Einladen", "QR-Code zeigen", "mehr/einladen")}
          {row("Plätze", counted(active, "Platz", "Plätze"), "mehr/plaetze")}
          {row(
            "Runden und Zeit",
            `${event.planned_round_count === null ? "offen" : counted(event.planned_round_count, "Runde", "Runden")}, ${event.default_round_duration_seconds / 60} Min.`,
            "mehr/einstellungen",
          )}
          {!policy.configurationLocked &&
            row("Ton beim Abpfiff", "anhören", () => void whistle())}
          {published && !policy.configurationLocked && (
            <>
              {row("Leute tauschen", "von Hand", "mehr/tauschen")}
              {row("Neu losen", "noch einmal mischen", () =>
                setQuestion("redraw"),
              )}
            </>
          )}
          {played.length > 0 &&
            row("Frühere Runden", "Sieger ändern", "mehr/runden")}
          {policy.canResume &&
            row("Weiterspielen", "noch eine Runde", () =>
              setQuestion("resume"),
            )}
          {!policy.configurationLocked &&
            row(
              "Turnier beenden",
              canFinish
                ? "zum Endstand"
                : round && round.state !== "published"
                  ? "erst alles stempeln"
                  : "erst nach Runde 1",
              "rangliste?ende",
              !canFinish,
            )}
          {operator && (
            <>
              {row("Alle Turniere", "", () => window.location.assign("/admin"))}
              {!policy.archived &&
                row("Archivieren", "", () => setQuestion("archive"))}
            </>
          )}
          {row("Abmelden", "", logout)}
        </div>
      </Sheet>
      <div className="unten">
        {asked ? (
          <>
            <MainButton
              disabled={busy}
              onClick={() => {
                setBusy(true);
                void Promise.resolve(asked.run()).finally(() => {
                  setBusy(false);
                  setQuestion(null);
                });
              }}
            >
              {asked.yes}
            </MainButton>
            <p className="notiz" role="status">
              {asked.text}
            </p>
            <div className="zweit">
              <QuietButton disabled={busy} onClick={() => setQuestion(null)}>
                Doch nicht
              </QuietButton>
            </div>
          </>
        ) : (
          <MainButton onClick={() => void navigate(base)}>Zurück</MainButton>
        )}
      </div>
    </>
  );
}
