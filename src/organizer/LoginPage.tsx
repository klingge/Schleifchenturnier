import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { Session } from "@/features/access/types";
import { api } from "@/lib/api";
import { Board, MainButton, Sheet } from "./parts";

export function LoginPage({
  notice,
  done,
}: {
  notice: string;
  done(session: Session): void;
}) {
  const navigate = useNavigate();
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || !key.trim()) return;
    setPending(true);
    setError("");
    try {
      const session = await api<Session>("/auth/key-login", {
        method: "POST",
        body: JSON.stringify({ key: key.trim() }),
      });
      setKey("");
      done(session);
      void navigate(
        session.role === "organizer" && session.eventId
          ? `/admin/events/${session.eventId}`
          : "/admin",
        { replace: true },
      );
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <Board>
      <form id="anmeldung" onSubmit={submit} />
      <Sheet title={<h1 className="titel">Schleifchenturnier</h1>}>
        <div className="eingabe">
          <input
            className="feld"
            form="anmeldung"
            type="password"
            aria-label="Turnierschlüssel"
            aria-describedby="schluessel-hilfe"
            placeholder="Turnierschlüssel"
            value={key}
            onChange={(change) => setKey(change.target.value)}
            required
            autoFocus
            disabled={pending}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
        <div className="liste">
          {(error || notice) && (
            <p className="text ist-fehler" role="alert">
              {error || notice}
            </p>
          )}
          <p className="text" id="schluessel-hilfe">
            Ein Schlüssel gehört zu genau einem Turnier. Ihr könnt euch damit
            auf mehreren Handys anmelden.
          </p>
        </div>
      </Sheet>
      <div className="unten">
        <MainButton type="submit" form="anmeldung" disabled={pending}>
          {pending ? "Moment …" : "Anmelden"}
        </MainButton>
        <div className="zweit">
          <a className="knopf" href="/admin/betreiber">
            Betreiber anmelden
          </a>
        </div>
      </div>
    </Board>
  );
}
