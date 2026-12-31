import { useState } from "react";
import { MainButton, QuietButton, Sheet } from "./parts";

/** A new key, readable this one time only. */
export function IssuedKey({
  name,
  secret,
  onClose,
}: {
  name: string;
  secret: string;
  onClose(): void;
}) {
  const [copied, setCopied] = useState<boolean | null>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <>
      <Sheet title={<h1 className="titel">Neuer Schlüssel</h1>}>
        <div className="liste ausgabe">
          <p>{name}</p>
          {/* Groups are easier to copy by hand; selected, they are one word. */}
          <p className="schluessel" data-testid="schluessel">
            {secret.match(/.{1,4}/g)?.map((group, index) => (
              <span key={index}>{group}</span>
            ))}
          </p>
          <p>
            Du siehst ihn nur jetzt. Wer ihn hat, kann das Turnier leiten, auch
            auf mehreren Handys.
          </p>
        </div>
      </Sheet>
      <div className="unten">
        {copied === null ? (
          <MainButton onClick={() => void copy()}>Kopieren</MainButton>
        ) : (
          <MainButton onClick={onClose}>Fertig</MainButton>
        )}
        <p className="notiz" role="status">
          {copied
            ? "Kopiert. Jetzt gleich weitergeben."
            : copied === false
              ? "Kopieren geht hier nicht. Bitte schreib ihn ab."
              : ""}
        </p>
        <div className="zweit">
          {copied === null ? (
            <QuietButton onClick={onClose}>Ohne Kopieren weiter</QuietButton>
          ) : (
            <QuietButton onClick={() => void copy()}>Noch einmal</QuietButton>
          )}
        </div>
      </div>
    </>
  );
}
