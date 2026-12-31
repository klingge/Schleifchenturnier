import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { confirmedWinner } from "@/domain/tournament";
import { useApp } from "./app-context";
import { stampChange } from "./changes";
import { CourtBoard } from "./CourtBoard";
import { MainButton, QuietButton, Sheet, TapedNumber } from "./parts";

/** Finished rounds; tapping the other pair moves the stamp. */
export function HistoryPage() {
  const { tournament, names, fullNames, base } = useApp();
  const { data, change } = tournament;
  const navigate = useNavigate();
  const rounds = data.rounds.filter((round) => round.state === "completed");
  const [number, setNumber] = useState(rounds.at(-1)?.round_number);
  const [stamped] = useState(() => new Set<string>());
  const index = rounds.findIndex((round) => round.round_number === number);
  const round = rounds[index];
  if (!round) return <Navigate to={`${base}/mehr`} replace />;
  const locked = data.event.status === "archived";
  return (
    <>
      <Sheet
        title={
          <h1 className="titel" aria-label={`Runde ${round.round_number}`}>
            Runde
            <span aria-hidden="true" className="runde">
              <TapedNumber value={round.round_number} />
            </span>
          </h1>
        }
        hint={locked ? "Archiviert" : "Sieger antippen"}
      >
        <CourtBoard
          key={round.id}
          matches={round.matches}
          bench={round.sitting_out_player_ids}
          names={names}
          fullNames={fullNames}
          turn={round.round_number}
          stamped={stamped}
          onPair={
            locked
              ? undefined
              : (match, side) => {
                  if (confirmedWinner(match) === side) return;
                  stamped.add(match.id);
                  void change(stampChange(match, side));
                }
          }
        />
      </Sheet>
      <div className="unten">
        <MainButton onClick={() => void navigate(`${base}/mehr`)}>
          Zurück
        </MainButton>
        <div className="zweit">
          <QuietButton
            aria-label="Eine Runde früher"
            disabled={index === 0}
            onClick={() => setNumber(rounds[index - 1].round_number)}
          >
            Früher
          </QuietButton>
          <QuietButton
            aria-label="Eine Runde später"
            disabled={index === rounds.length - 1}
            onClick={() => setNumber(rounds[index + 1].round_number)}
          >
            Später
          </QuietButton>
        </div>
      </div>
    </>
  );
}
