import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Copy, Key, Plus } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
} from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Empty, Loading } from "@/components/app-shell";
import { api } from "@/lib/api";
import type { OrganizerKey } from "./types";

type KeyReply = { key: string; organizerKey: OrganizerKey };
type Action = { mode: "rotate" | "revoke"; item: OrganizerKey };

export function KeyManager() {
  const [items, setItems] = useState<OrganizerKey[] | null>(null);
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [notice, setNotice] = useState("");
  const [checking, setChecking] = useState(false);
  const [pending, setPending] = useState(false);
  const mutationPending = useRef(false);
  const [confirmedRevocation, setConfirmedRevocation] = useState<string | null>(
    null,
  );
  const [action, setAction] = useState<Action | null>(null);
  const [actionError, setActionError] = useState("");
  // Secrets exist only in this mounted view and are discarded on dialog close.
  const [issued, setIssued] = useState<KeyReply | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const load = useCallback(async () => {
    setChecking(true);
    try {
      const response = await api<{ keys: OrganizerKey[] }>("/admin/keys");
      setItems(response.keys);
      setListError("");
      setError("");
      setActionError("");
      setConfirmedRevocation(null);
      return true;
    } catch (cause) {
      setListError(
        `Die Schlüsselliste konnte nicht aktualisiert werden. ${(cause as Error).message}`,
      );
      return false;
    } finally {
      setChecking(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function generate(e: FormEvent) {
    e.preventDefault();
    if (
      mutationPending.current ||
      checking ||
      error ||
      listError ||
      actionError
    )
      return;
    mutationPending.current = true;
    setPending(true);
    setError("");
    setNotice("");
    try {
      const reply = await api<KeyReply>("/admin/keys", {
        method: "POST",
        body: JSON.stringify({ label: label.trim() }),
      });
      setIssued(reply);
      setItems((current) => [reply.organizerKey, ...(current ?? [])]);
      setNotice(
        "Der Schlüssel wurde erzeugt. Bewahre ihn vor dem Schließen sicher auf.",
      );
      setCopyState("idle");
      setLabel("");
      await load();
    } catch (cause) {
      setError(
        `Die Schlüsselerstellung konnte nicht bestätigt werden. ${(cause as Error).message}`,
      );
    } finally {
      mutationPending.current = false;
      setPending(false);
    }
  }
  async function confirmAction() {
    if (!action || mutationPending.current || checking || actionError) return;
    mutationPending.current = true;
    setPending(true);
    setActionError("");
    setNotice("");
    try {
      const reply = await api<KeyReply | { ok: true }>(
        `/admin/keys/${action.item.id}/${action.mode}`,
        { method: "POST", body: "{}" },
      );
      setAction(null);
      if ("key" in reply) {
        setItems(
          (current) =>
            current?.map((item) =>
              item.id === reply.organizerKey.id ? reply.organizerKey : item,
            ) ?? null,
        );
        setIssued(reply);
        setCopyState("idle");
        setNotice(
          "Der Schlüssel wurde ersetzt. Bewahre den neuen Schlüssel sicher auf.",
        );
      } else {
        setConfirmedRevocation(action.item.id);
        setNotice("Der Schlüssel wurde gesperrt.");
      }
      await load();
    } catch (cause) {
      const outcome =
        action.mode === "revoke"
          ? "Die Sperrung konnte nicht bestätigt werden."
          : "Der Schlüsselersatz konnte nicht bestätigt werden. Der bisherige Schlüssel kann bereits ungültig sein.";
      setActionError(`${outcome} ${(cause as Error).message}`);
    } finally {
      mutationPending.current = false;
      setPending(false);
    }
  }
  async function copy() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.key);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }
  function openAction(next: Action) {
    setActionError("");
    setNotice("");
    setAction(next);
  }
  async function checkStatus() {
    if (pending || checking) return;
    if (await load()) setAction(null);
  }
  const stale = !!(error || listError || actionError);
  const controlsDisabled = pending || checking || stale;
  return (
    <div className="overview-page key-management">
      <Button variant="ghost" asChild>
        <Link to="/admin">
          <ArrowLeft data-icon="inline-start" /> Turnierübersicht
        </Link>
      </Button>
      <div className="heading">
        <div>
          <h1>Turnierschlüssel</h1>
          <p>
            Ein Schlüssel erlaubt ein eigenes Turnier und bleibt danach der
            gemeinsame Zugang für das Organisationsteam.
          </p>
        </div>
      </div>
      <form className="key-create" onSubmit={generate}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="key-label">
              Bezeichnung <span className="optional-label">(optional)</span>
            </FieldLabel>
            <Input
              id="key-label"
              placeholder="z. B. TC Musterverein"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={100}
              disabled={pending || checking}
            />
            <FieldDescription>
              Hilft dir, den Schlüssel später wiederzufinden.
            </FieldDescription>
          </Field>
        </FieldGroup>
        <Button type="submit" size="lg" disabled={controlsDisabled}>
          <Plus data-icon="inline-start" />
          {pending ? "Bitte warten…" : "Schlüssel erzeugen"}
        </Button>
      </form>
      {notice && <p role="status">{notice}</p>}
      {(error || listError || (!action && actionError)) && (
        <div className="access-retry">
          <Alert variant="destructive">
            <AlertDescription>
              {error || listError || actionError}
            </AlertDescription>
          </Alert>
          <Button
            variant="outline"
            onClick={() => void checkStatus()}
            disabled={pending || checking}
          >
            {checking ? "Status wird geprüft…" : "Status neu prüfen"}
          </Button>
        </div>
      )}
      {items !== null && stale && (
        <p role="status">
          Die Liste zeigt den zuletzt bestätigten Stand und kann veraltet sein.
          Prüfe den Status, bevor du weitere Schlüssel änderst.
        </p>
      )}
      {items === null ? (
        !listError && <Loading />
      ) : items.length === 0 ? (
        <Empty
          icon={<Key />}
          title="Noch keine Turnierschlüssel"
          text="Erzeuge einen Schlüssel und gib ihn an das Organisationsteam weiter."
        />
      ) : (
        <ul
          className="key-list"
          aria-label="Turnierschlüssel"
          aria-busy={checking}
        >
          {items.map((item) => {
            const deleted = item.used_at !== null && item.event_id === null;
            const revoked =
              !!item.revoked_at || item.id === confirmedRevocation;
            return (
              <li className="key-row" key={item.id}>
                <div className="key-details">
                  <strong>{item.label || "Ohne Bezeichnung"}</strong>
                  <p>
                    {deleted ? (
                      "Turnier gelöscht · Zugang dauerhaft deaktiviert"
                    ) : item.event_id ? (
                      <Link to={`/admin/events/${item.event_id}`}>
                        {item.event_name || "Turnier öffnen"}
                      </Link>
                    ) : (
                      "Noch unbenutzt · kann ein Turnier erstellen"
                    )}
                  </p>
                  <small>
                    Erzeugt am{" "}
                    {new Intl.DateTimeFormat("de-DE", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(item.created_at))}
                  </small>
                </div>
                <div className="key-row-actions">
                  <Badge variant={revoked || deleted ? "outline" : "secondary"}>
                    {deleted ? "Deaktiviert" : revoked ? "Gesperrt" : "Aktiv"}
                  </Badge>
                  {!deleted && (
                    <>
                      <Button
                        variant="outline"
                        disabled={controlsDisabled}
                        onClick={() => openAction({ mode: "rotate", item })}
                        aria-label={`Schlüssel für ${item.label || "Ohne Bezeichnung"} ersetzen`}
                      >
                        Ersetzen
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={controlsDisabled || revoked}
                        onClick={() => openAction({ mode: "revoke", item })}
                        aria-label={`Schlüssel für ${item.label || "Ohne Bezeichnung"} sperren`}
                      >
                        Sperren
                      </Button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Dialog
        open={!!action}
        onOpenChange={(open) => {
          if (!open && !pending) setAction(null);
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-1 overflow-y-auto wrap-anywhere">
          <DialogHeader>
            <DialogTitle>
              {action?.mode === "rotate"
                ? "Schlüssel ersetzen?"
                : "Schlüssel sperren?"}
            </DialogTitle>
            <DialogDescription>
              {action?.mode === "rotate"
                ? "Der bisherige Schlüssel und laufende Anmeldungen werden ungültig. Der neue Schlüssel gibt den Zugang wieder frei; ein zugeordnetes Turnier bleibt erhalten."
                : "Das Organisationsteam verliert bei der nächsten Anfrage den Zugang. Dein Betreiberzugriff und der öffentliche Teilnehmerlink bleiben erhalten."}
            </DialogDescription>
          </DialogHeader>
          <p>{action?.item.label || "Ohne Bezeichnung"}</p>
          {actionError && (
            <Alert variant="destructive">
              <AlertDescription>
                <p>{actionError}</p>
                {listError && <p>{listError}</p>}
              </AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => setAction(null)}
            >
              {actionError ? "Zur Liste" : "Abbrechen"}
            </Button>
            <Button
              variant={
                actionError
                  ? "default"
                  : action?.mode === "revoke"
                    ? "destructive"
                    : "default"
              }
              disabled={pending || checking}
              onClick={() =>
                void (actionError ? checkStatus() : confirmAction())
              }
            >
              {checking
                ? "Status wird geprüft…"
                : actionError
                  ? "Status neu prüfen"
                  : pending
                    ? "Bitte warten…"
                    : action?.mode === "rotate"
                      ? "Schlüssel ersetzen"
                      : "Schlüssel sperren"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!issued}
        onOpenChange={(open) => {
          if (!open) {
            setIssued(null);
            setCopyState("idle");
          }
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-1 overflow-y-auto wrap-anywhere">
          <DialogHeader>
            <DialogTitle>Dein Turnierschlüssel</DialogTitle>
            <DialogDescription>
              Wird nur jetzt angezeigt. Kopiere ihn und bewahre ihn sicher auf,
              bevor du dieses Fenster schließt. Wer ihn besitzt, kann das
              Turnier organisieren.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="issued-key">
                {issued?.organizerKey.label || "Turnierschlüssel"}
              </FieldLabel>
              <Input
                id="issued-key"
                className="issued-key"
                readOnly
                value={issued?.key || ""}
                autoComplete="off"
                spellCheck={false}
                onFocus={(e) => e.target.select()}
                onClick={(e) => e.currentTarget.select()}
              />
            </Field>
          </FieldGroup>
          <Button variant="outline" onClick={() => void copy()}>
            <Copy data-icon="inline-start" />
            {copyState === "copied" ? "Kopiert" : "Schlüssel kopieren"}
          </Button>
          <p role="status" className="copy-feedback">
            {copyState === "copied"
              ? "Der Schlüssel ist in deiner Zwischenablage."
              : copyState === "failed"
                ? "Kopieren nicht möglich. Markiere den Schlüssel im Feld und kopiere ihn von Hand."
                : "Du kannst denselben Schlüssel auf mehreren Geräten verwenden."}
          </p>
          <DialogFooter>
            <Button
              onClick={() => {
                setIssued(null);
                setCopyState("idle");
              }}
            >
              Fertig
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
