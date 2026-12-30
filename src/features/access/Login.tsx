import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { LockKey } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shell } from "@/components/app-shell";
import { api } from "@/lib/api";
import type { Session } from "./types";

export function Login({
  notice,
  done,
}: {
  notice: string;
  done: (session: Session) => void;
}) {
  const nav = useNavigate();
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const session = await api<Session>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ password: secret }),
      });
      setSecret("");
      done(session);
      void nav("/admin", { replace: true });
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setPending(false);
    }
  }
  return (
    <Shell>
      <div className="login">
        <section>
          <h1>Turnierleitung</h1>
          <p>Alle Turniere und ihre Schlüssel verwalten.</p>
        </section>
        <form className="panel" onSubmit={submit}>
          <LockKey aria-hidden="true" />
          <h2>Betreiber anmelden</h2>
          {notice && (
            <Alert>
              <AlertDescription>{notice}</AlertDescription>
            </Alert>
          )}
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="login-secret">Betreiberpasswort</FieldLabel>
              <Input
                id="login-secret"
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                required
                autoFocus
                disabled={pending}
                autoComplete="current-password"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
              />
            </Field>
          </FieldGroup>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Button size="lg" type="submit" disabled={pending}>
            {pending ? "Wird angemeldet…" : "Anmelden"}
          </Button>
          <a className="login-switch" href="/admin">
            Mit Turnierschlüssel anmelden
          </a>
        </form>
      </div>
    </Shell>
  );
}
