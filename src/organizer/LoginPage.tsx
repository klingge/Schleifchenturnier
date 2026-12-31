import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { Session } from "@/features/access/types";
import { api } from "@/lib/api";
import { Board, MainButton, Sheet } from "./parts";

/** Organizers sign in with the key of their tournament, the operator with a password. */
export function LoginPage({
  operator = false,
  notice,
  done,
}: {
  operator?: boolean;
  notice: string;
  done(session: Session): void;
}) {
  const navigate = useNavigate();
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || !secret.trim()) return;
    setPending(true);
    setError("");
    try {
      const session = await api<Session>(
        operator ? "/auth/login" : "/auth/key-login",
        {
          method: "POST",
          body: JSON.stringify(
            operator ? { password: secret } : { key: secret.trim() },
          ),
        },
      );
      setSecret("");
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
      <Sheet
        title={
          <h1 className="titel">
            {operator ? "Betreiber" : "Schleifchenturnier"}
          </h1>
        }
      >
        <div className="eingabe">
          <input
            className="feld"
            form="anmeldung"
            type="password"
            aria-label={operator ? "Betreiberpasswort" : "Turnierschlüssel"}
            aria-describedby="anmelde-hilfe"
            placeholder={operator ? "Passwort" : "Turnierschlüssel"}
            value={secret}
            onChange={(change) => setSecret(change.target.value)}
            required
            autoFocus
            disabled={pending}
            autoComplete={operator ? "current-password" : "off"}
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
          <p className="text" id="anmelde-hilfe">
            {operator
              ? "Hier verwaltest du alle Turniere und ihre Schlüssel."
              : "Ein Schlüssel gehört zu genau einem Turnier. Ihr könnt euch damit auf mehreren Handys anmelden."}
          </p>
        </div>
      </Sheet>
      <div className="unten">
        <MainButton type="submit" form="anmeldung" disabled={pending}>
          {pending ? "Moment …" : "Anmelden"}
        </MainButton>
        <div className="zweit">
          <a className="knopf" href={operator ? "/admin" : "/admin/betreiber"}>
            {operator ? "Mit Turnierschlüssel" : "Betreiber anmelden"}
          </a>
        </div>
      </div>
    </Board>
  );
}
