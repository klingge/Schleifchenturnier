import ribbons from "@/assets/platzplan-ribbons.webp";
import { ribbonIndex, ribbonNames } from "@/domain/ribbons";
import type { Round } from "@/domain/tournament";

export function Ribbon({ roundNumber }: { roundNumber: number }) {
  const index = ribbonIndex(roundNumber);
  return (
    <span
      className="ribbon-image"
      role="img"
      aria-label={`${ribbonNames[index]}-Schleifchen · Runde ${roundNumber}`}
      style={{
        backgroundImage: `url(${ribbons})`,
        backgroundPosition: `${((index % 4) * 100) / 3}% ${Math.floor(index / 4) * 50}%`,
      }}
    />
  );
}
export function RoundRibbon({ round }: { round: Round | null }) {
  return round && ["published", "running", "paused"].includes(round.state) ? (
    <div className="round-ribbon">
      <Ribbon roundNumber={round.round_number} />
      <strong>Schleifchen dieser Runde</strong>
    </div>
  ) : null;
}
