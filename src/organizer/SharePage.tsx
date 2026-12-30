import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "./app-context";
import { MainButton, QuietButton, Sheet } from "./parts";

export function SharePage() {
  const { tournament, base } = useApp();
  const { event } = tournament.data;
  const navigate = useNavigate();
  const address = `${window.location.origin}/event/${event.public_slug}`;
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    let current = true;
    void import("qrcode")
      .then((qrcode) => qrcode.toDataURL(address, { width: 690, margin: 1 }))
      .then((image) => {
        if (current) setCode(image);
      })
      .catch(() => {
        if (current) setCopied("Der QR-Code fehlt gerade, der Link geht.");
      });
    return () => {
      current = false;
    };
  }, [address]);

  async function share() {
    try {
      if (navigator.share)
        await navigator.share({ title: event.name, url: address });
      else {
        await navigator.clipboard.writeText(address);
        setCopied("Link kopiert.");
      }
    } catch (cause) {
      if ((cause as Error).name !== "AbortError")
        setCopied("Bitte schreib den Link ab.");
    }
  }

  return (
    <>
      <Sheet title={<h1 className="titel">Einladen</h1>}>
        <div className="liste einladung">
          <p>Mit dem Handy abfotografieren und den eigenen Namen antippen.</p>
          {code && (
            <img
              src={code}
              alt="QR-Code zum Turnier"
              width="230"
              height="230"
            />
          )}
          <span className="adresse">{address}</span>
        </div>
      </Sheet>
      <div className="unten">
        <MainButton onClick={() => void navigate(`${base}/mehr`)}>
          Zurück
        </MainButton>
        <p className="notiz" role="status">
          {copied}
        </p>
        <div className="zweit">
          <QuietButton onClick={() => void share()}>Link teilen</QuietButton>
        </div>
      </div>
    </>
  );
}
