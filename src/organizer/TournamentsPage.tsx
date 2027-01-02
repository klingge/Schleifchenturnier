import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { EventRow } from "@/domain/tournament";
import { api } from "@/lib/api";
import { MainButton, Notice, QuietButton, Sheet, TwoLineRow } from "./parts";
import { counted } from "./plan-text";

const state = (event: EventRow) =>
  event.status === "archived"
    ? "Archiviert"
    : event.finished_at
      ? "Beendet"
      : event.status === "lobby"
        ? "Neu"
        : "Läuft";

const details = (event: EventRow) =>
  [
    new Intl.DateTimeFormat("de-DE").format(
      new Date(`${event.event_date}T12:00:00`),
    ),
    counted(event.court_count ?? 0, "Platz", "Plätze"),
    `${event.default_round_duration_seconds / 60} Min.`,
  ].join(", ");

export function TournamentsPage({ logout }: { logout(): void }) {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventRow[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [chosen, setChosen] = useState<EventRow | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      setEvents((await api<{ events: EventRow[] }>("/admin/events")).events);
    } catch (cause) {
      setLoadError((cause as Error).message);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function remove(event: EventRow) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api(`/admin/events/${event.id}`, {
        method: "DELETE",
        body: JSON.stringify({ confirmation: event.name }),
      });
      setEvents(
        (current) => current?.filter((item) => item.id !== event.id) ?? null,
      );
      setDeleting(false);
    } catch (cause) {
      setError((cause as Error).message);
      // Only the answer may have been lost.
      await load();
    } finally {
      setChosen(null);
      setBusy(false);
    }
  }

  function below() {
    // Nothing to press until it is clear what: buttons must not move under a finger.
    if (!events)
      return loadError ? (
        <>
          <MainButton onClick={() => void load()}>Noch einmal</MainButton>
          <div className="zweit">
            <QuietButton onClick={logout}>Abmelden</QuietButton>
          </div>
        </>
      ) : null;
    if (chosen)
      return (
        <>
          <MainButton disabled={busy} onClick={() => void remove(chosen)}>
            {busy ? "Moment …" : "Ja, löschen"}
          </MainButton>
          <p className="notiz" role="status">
            Teilnehmer, Runden und Siege sind dann für immer weg.
          </p>
          <div className="zweit">
            <QuietButton disabled={busy} onClick={() => setChosen(null)}>
              Doch nicht
            </QuietButton>
          </div>
        </>
      );
    if (deleting && events.length > 0)
      return (
        <>
          <MainButton onClick={() => setDeleting(false)}>Fertig</MainButton>
          <p className="notiz" role="status">
            Tippe an, was weg soll.
          </p>
        </>
      );
    return (
      <>
        <MainButton onClick={() => void navigate("/admin/neu")}>
          Neues Turnier
        </MainButton>
        <div className="zweit">
          <QuietButton onClick={() => void navigate("/admin/keys")}>
            Schlüssel
          </QuietButton>
          {events.length > 0 && (
            <QuietButton onClick={() => setDeleting(true)}>Löschen</QuietButton>
          )}
          <QuietButton onClick={logout}>Abmelden</QuietButton>
        </div>
      </>
    );
  }

  return (
    <>
      <Sheet
        title={
          <h1 className="titel">{deleting ? "Turnier löschen" : "Turniere"}</h1>
        }
      >
        <div className="liste">
          {!events ? (
            <p
              className={loadError ? "text ist-fehler" : "text"}
              role={loadError ? "alert" : "status"}
            >
              {loadError || "Einen Moment …"}
            </p>
          ) : events.length === 0 ? (
            <p className="text">
              Noch kein Turnier. Leg eins an oder gib einen Schlüssel weiter.
            </p>
          ) : (
            events.map((event) => (
              <TwoLineRow
                key={event.id}
                title={event.name}
                note={details(event)}
                state={state(event)}
                pressed={deleting ? chosen?.id === event.id : undefined}
                disabled={busy}
                onClick={() =>
                  deleting
                    ? setChosen(event)
                    : void navigate(`/admin/events/${event.id}`)
                }
              />
            ))
          )}
        </div>
      </Sheet>
      <div className="unten">{below()}</div>
      <Notice text={error} onClose={() => setError("")} />
    </>
  );
}
