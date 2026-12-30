import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import type { Match } from "@/domain/tournament";
import { useApp } from "./app-context";
import { CourtBoard } from "./CourtBoard";
import { MainButton, QuietButton, Sheet } from "./parts";

const seats = [
  "team_a_player_1_id",
  "team_a_player_2_id",
  "team_b_player_1_id",
  "team_b_player_2_id",
] as const;

/** Before the start: tap two names and their slips change places. */
export function SwapPage() {
  const { tournament, names, fullNames, base } = useApp();
  const { data } = tournament;
  const navigate = useNavigate();
  const [opened] = useState(() => ({
    round: data.currentRound,
    revision: data.event.revision,
  }));
  const { round } = opened;
  const [matches, setMatches] = useState(() => round?.matches ?? []);
  const [bench, setBench] = useState(() => round?.sitting_out_player_ids ?? []);
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (round?.state !== "published") return <Navigate to={base} replace />;
  const changed =
    JSON.stringify([matches, bench]) !==
    JSON.stringify([round.matches, round.sitting_out_player_ids]);

  function tap(id: string) {
    if (busy) return;
    if (!picked) return setPicked(id);
    const other = (current: string) =>
      current === picked ? id : current === id ? picked : current;
    setMatches(
      matches.map((match) => {
        const next: Match = { ...match };
        for (const seat of seats) next[seat] = other(match[seat]);
        return next;
      }),
    );
    setBench(bench.map(other));
    setPicked(null);
  }

  async function save() {
    if (!changed) return navigate(base);
    setBusy(true);
    const saved = await tournament.change({
      path: `/admin/events/${data.event.id}/rounds/manual`,
      method: "POST",
      body: {
        expectedRevision: opened.revision,
        matches: matches.map((match) => ({
          courtId:
            match.court_id ??
            data.courts.find((court) => court.position === match.court_number)
              ?.id,
          teamA: [match.team_a_player_1_id, match.team_a_player_2_id],
          teamB: [match.team_b_player_1_id, match.team_b_player_2_id],
        })),
      },
    });
    setBusy(false);
    if (saved) void navigate(base);
  }

  return (
    <>
      <Sheet
        title={<h1 className="titel">Tauschen</h1>}
        hint={picked ? "Mit wem?" : "Zwei Namen antippen"}
      >
        <CourtBoard
          matches={matches}
          bench={bench}
          names={names}
          fullNames={fullNames}
          turn={round.round_number}
          picked={picked}
          onSlip={tap}
        />
      </Sheet>
      <div className="unten">
        <MainButton disabled={busy} onClick={() => void save()}>
          {changed ? "So spielen" : "Zurück"}
        </MainButton>
        {changed && (
          <div className="zweit">
            <QuietButton disabled={busy} onClick={() => void navigate(base)}>
              Doch nicht
            </QuietButton>
          </div>
        )}
      </div>
    </>
  );
}
