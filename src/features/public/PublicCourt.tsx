import type { CourtSkin } from "@/domain/court-skins";
import type { Player } from "@/domain/tournament";
import green from "@/assets/public-court-green-perspective.webp";
import clay from "@/assets/public-court-clay-perspective.webp";
import hard from "@/assets/public-court-hard-perspective.webp";

const surfaces = { green, clay, hard };

export function PublicCourt({
  court,
  skin = "green",
  own,
  partner,
  opponents,
}: {
  court: string;
  skin?: CourtSkin;
  own: Player;
  partner: Player;
  opponents: readonly Player[];
}) {
  return (
    <div
      className="public-court-board"
      aria-label={`${court}: ${own.display_name} und ${partner.display_name} gegen ${opponents.map((p) => p.display_name).join(" und ")}`}
    >
      <img
        className="public-court-image"
        src={surfaces[skin]}
        width="1536"
        height="1024"
        alt=""
        aria-hidden="true"
      />
      <section
        className="public-court-team public-court-team-opponents"
        aria-label="Gegner"
      >
        <small className="public-team-caption">Gegner</small>
        <div className="public-court-players">
          {opponents.map((opponent) => (
            <div className="public-court-player" key={opponent.id}>
              <strong>{opponent.display_name}</strong>
            </div>
          ))}
        </div>
      </section>
      <section
        className="public-court-team public-court-team-own"
        aria-label="Dein Team"
      >
        <div className="public-court-players">
          <div className="public-court-player is-you">
            <small>Du</small>
            <strong>{own.display_name}</strong>
          </div>
          <div className="public-court-player is-partner">
            <small>Partner</small>
            <strong>{partner.display_name}</strong>
          </div>
        </div>
      </section>
    </div>
  );
}
