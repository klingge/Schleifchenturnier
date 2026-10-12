import ribbons from "@/assets/platzplan-ribbons.webp";
import { ribbonIndex, ribbonNames, wonRibbons } from "@/domain/ribbons";
import type { Player, Round } from "@/domain/tournament";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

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
      <span>
        <small>In dieser Runde</small>
        <strong>Ein Sieg, ein Schleifchen</strong>
      </span>
    </div>
  ) : null;
}
export function RibbonCollection({
  rounds,
  players,
  playerId,
}: {
  rounds: Round[];
  players: Player[];
  playerId: string;
}) {
  const won = wonRibbons(rounds, playerId);
  return (
    <section className="ribbon-collection" aria-label="Deine Schleifchen">
      <div>
        <h2>Deine Schleifchen</h2>
        <p>{won.length} gewonnen</p>
      </div>
      <div className="ribbon-preview">
        {won.slice(-5).map((w) => (
          <Ribbon key={w.matchId} roundNumber={w.roundNumber} />
        ))}
      </div>
      {won.length === 0 ? (
        <p>Dein erster Sieg bringt dein erstes Schleifchen.</p>
      ) : (
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost">Alle ansehen</Button>
          </DialogTrigger>
          <DialogContent className="public-dialog viewport-dialog sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Deine Schleifchensammlung</DialogTitle>
              <DialogDescription>
                {won.length} Siege – jedes Schleifchen gehört zu einem
                gewonnenen Spiel.
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <ul className="ribbon-list">
                {won.map((w) => (
                  <li key={w.matchId}>
                    <Ribbon roundNumber={w.roundNumber} />
                    <div>
                      <strong>Runde {w.roundNumber}</strong>
                      <span>
                        Mit{" "}
                        {players.find((p) => p.id === w.partnerId)
                          ?.display_name ?? "unbekanntem Partner"}
                      </span>
                      <b>
                        {w.ownScore} : {w.opponentScore}
                      </b>
                    </div>
                  </li>
                ))}
              </ul>
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Schließen</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
