import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import type { OrganizerKey } from "@/features/access/types";
import { api } from "@/lib/api";
import { IssuedKey } from "./IssuedKey";
import { MainButton, QuietButton, Sheet, TwoLineRow } from "./parts";

type KeyReply = { key: string; organizerKey: OrganizerKey };
type Mode = "rotate" | "revoke";

const QUESTIONS: Record<Mode, { yes: string; text: string; failed: string }> = {
  rotate: {
    yes: "Ja, ersetzen",
    text: "Der alte geht dann nicht mehr. Das Turnier bleibt.",
    failed:
      "Der Schlüsselersatz konnte nicht bestätigt werden. Der bisherige Schlüssel kann bereits ungültig sein.",
  },
  revoke: {
    yes: "Ja, sperren",
    text: "Das Team kommt dann nicht mehr rein. Das Turnier bleibt.",
    failed: "Die Sperrung konnte nicht bestätigt werden.",
  },
};

const nameOf = (key: OrganizerKey) => key.label || "Ohne Namen";
/** The key of a deleted tournament can never be used again. */
const isDead = (key: OrganizerKey) =>
  key.used_at !== null && key.event_id === null;
const details = (key: OrganizerKey) =>
  isDead(key)
    ? "Turnier gelöscht"
    : key.event_id
      ? key.event_name || "Turnier"
      : `noch frei, vom ${new Intl.DateTimeFormat("de-DE").format(new Date(key.created_at))}`;

export function KeysPage() {
  const navigate = useNavigate();
  const [keys, setKeys] = useState<OrganizerKey[] | null>(null);
  const [label, setLabel] = useState("");
  // After an unconfirmed change nothing else may be changed until the list has
  // been loaded again, so that no change is sent twice.
  const [changeError, setChangeError] = useState("");
  const [listError, setListError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  // The secret exists only here and is gone once the page is left.
  const [issued, setIssued] = useState<KeyReply | null>(null);
  const chosen = keys?.find((key) => key.id === chosenId);
  const stale = Boolean(changeError || listError);

  const load = useCallback(async () => {
    try {
      setKeys((await api<{ keys: OrganizerKey[] }>("/admin/keys")).keys);
      setListError("");
      setChangeError("");
    } catch (cause) {
      setListError(
        `Die Schlüsselliste konnte nicht aktualisiert werden. ${(cause as Error).message}`,
      );
    }
  }, []);

  const exclusively = useCallback(async (work: () => Promise<void>) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    try {
      await work();
    } finally {
      working.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function generate(event: FormEvent) {
    event.preventDefault();
    if (stale || !keys) return;
    void exclusively(async () => {
      setNotice("");
      setChosenId(null);
      try {
        const reply = await api<KeyReply>("/admin/keys", {
          method: "POST",
          body: JSON.stringify({ label: label.trim() }),
        });
        setIssued(reply);
        setKeys((current) => [reply.organizerKey, ...(current ?? [])]);
        setLabel("");
      } catch (cause) {
        setChangeError(
          `Der neue Schlüssel konnte nicht bestätigt werden. ${(cause as Error).message}`,
        );
        return;
      }
      await load();
    });
  }

  function change(key: OrganizerKey, how: Mode) {
    if (stale) return;
    void exclusively(async () => {
      setNotice("");
      try {
        const reply = await api<KeyReply | { ok: true }>(
          `/admin/keys/${key.id}/${how}`,
          { method: "POST", body: "{}" },
        );
        const next =
          "key" in reply
            ? reply.organizerKey
            : { ...key, revoked_at: new Date().toISOString() };
        setKeys(
          (current) =>
            current?.map((item) => (item.id === key.id ? next : item)) ?? null,
        );
        if ("key" in reply) setIssued(reply);
        else setNotice(`${nameOf(key)} ist gesperrt.`);
      } catch (cause) {
        setChangeError(`${QUESTIONS[how].failed} ${(cause as Error).message}`);
        return;
      } finally {
        setMode(null);
        setChosenId(null);
      }
      await load();
    });
  }

  if (issued)
    return (
      <IssuedKey
        name={nameOf(issued.organizerKey)}
        secret={issued.key}
        onClose={() => setIssued(null)}
      />
    );

  function below() {
    if (stale)
      return (
        <>
          <MainButton
            disabled={busy}
            onClick={() => void exclusively(() => load())}
          >
            {busy ? "Moment …" : "Neu prüfen"}
          </MainButton>
          <div className="zweit">
            <QuietButton onClick={() => void navigate("/admin")}>
              Alle Turniere
            </QuietButton>
          </div>
        </>
      );
    if (chosen && mode)
      return (
        <>
          <MainButton disabled={busy} onClick={() => change(chosen, mode)}>
            {busy ? "Moment …" : QUESTIONS[mode].yes}
          </MainButton>
          <p className="notiz" role="status">
            {QUESTIONS[mode].text}
          </p>
          <div className="zweit">
            <QuietButton disabled={busy} onClick={() => setMode(null)}>
              Doch nicht
            </QuietButton>
          </div>
        </>
      );
    return (
      <>
        <MainButton onClick={() => void navigate("/admin")}>Zurück</MainButton>
        {chosen ? (
          <div className="zweit">
            <QuietButton disabled={busy} onClick={() => setMode("rotate")}>
              Ersetzen
            </QuietButton>
            {!chosen.revoked_at && (
              <QuietButton disabled={busy} onClick={() => setMode("revoke")}>
                Sperren
              </QuietButton>
            )}
            {chosen.event_id && (
              <QuietButton
                onClick={() =>
                  void navigate(`/admin/events/${chosen.event_id}`)
                }
              >
                Turnier
              </QuietButton>
            )}
          </div>
        ) : (
          <p className="notiz" role="status">
            {notice ||
              (keys?.length
                ? "Zum Ersetzen oder Sperren antippen."
                : "Jeder Schlüssel ist für ein Turnier.")}
          </p>
        )}
      </>
    );
  }

  return (
    <>
      <Sheet title={<h1 className="titel">Schlüssel</h1>}>
        <form className="eingabe" onSubmit={generate}>
          <input
            className="feld"
            aria-label="Für wen ist der Schlüssel? (optional)"
            placeholder="Für wen?"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            maxLength={100}
            disabled={busy}
            autoComplete="off"
            enterKeyHint="done"
          />
          <QuietButton type="submit" disabled={busy || stale || !keys}>
            Erzeugen
          </QuietButton>
        </form>
        <div className="liste" aria-busy={busy}>
          {stale && (
            <div className="text ist-fehler" role="alert">
              {changeError && <p>{changeError}</p>}
              {listError && <p>{listError}</p>}
              {keys && <p>Die Liste kann veraltet sein.</p>}
            </div>
          )}
          {!keys
            ? !stale && (
                <p className="text" role="status">
                  Einen Moment …
                </p>
              )
            : keys.length === 0
              ? !stale && (
                  <p className="text">
                    Noch kein Schlüssel. Erzeuge einen und gib ihn an das Team
                    weiter, das ein Turnier leiten soll.
                  </p>
                )
              : keys.map((key) => (
                  <TwoLineRow
                    key={key.id}
                    title={nameOf(key)}
                    note={details(key)}
                    state={
                      isDead(key)
                        ? "Vorbei"
                        : key.revoked_at
                          ? "Gesperrt"
                          : "Aktiv"
                    }
                    pressed={key.id === chosenId}
                    disabled={busy || stale || isDead(key)}
                    onClick={() => {
                      setNotice("");
                      setMode(null);
                      setChosenId(key.id === chosenId ? null : key.id);
                    }}
                  />
                ))}
        </div>
      </Sheet>
      <div className="unten">{below()}</div>
    </>
  );
}
