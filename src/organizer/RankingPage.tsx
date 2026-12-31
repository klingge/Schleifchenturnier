import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "./app-context";
import { nameSize, tilt } from "./board-layout";
import { finishTournament } from "./changes";
import { cx, MainButton, QuietButton, Sheet, Stamp } from "./parts";
import { roundStatus } from "./round-status";

/** One stamp per win; equal wins share a rank. */
export function RankingPage() {
  const { tournament, names, base } = useApp();
  const { data } = tournament;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const round = data.currentRound;
  const { step, canFinish, policy, scored } = roundStatus(data, 0);
  const closed = policy.configurationLocked;
  const ending =
    !closed && canFinish && (step === "ranking" || params.has("ende"));

  const players = data.leaderboard;
  const most = players[0]?.wins ?? 0;
  const size = most > 5 ? 23 : 32;
  const counted = !round
    ? 0
    : scored
      ? round.round_number
      : round.round_number - 1;
  const hint = closed
    ? "Endstand"
    : round && !scored && round.state !== "published"
      ? `Runde ${round.round_number} läuft`
      : counted
        ? `Nach Runde ${counted}`
        : "Noch kein Sieg";

  async function finish() {
    setBusy(true);
    const done = await finishTournament(tournament);
    setBusy(false);
    setAsking(false);
    if (done) void navigate(`${base}/rangliste`, { replace: true });
  }

  return (
    <>
      <Sheet title={<h1 className="titel">Rangliste</h1>} hint={hint}>
        {players.length ? (
          <ol className="liste rangliste">
            {players.map((player, index) => {
              const front =
                (closed || ending) &&
                player.wins > 0 &&
                player.rank <= 3 &&
                players.filter((other) => other.wins >= player.wins).length <=
                  5;
              const name = names.get(player.id) ?? player.display_name;
              const step = Math.min(
                size + 1,
                (176 - size) / Math.max(1, player.wins - 1),
              );
              return (
                <li
                  key={player.id}
                  className={cx("rang", front && "ist-vorn")}
                  aria-label={`Rang ${player.rank}: ${player.display_name}, ${player.wins} ${player.wins === 1 ? "Sieg" : "Siege"}`}
                >
                  <span className="nr">{player.rank}</span>
                  <span
                    className="zettel"
                    style={{
                      fontSize: nameSize(name, front ? 29 : 25, 86),
                      transform: `rotate(${tilt(index)}deg)`,
                    }}
                  >
                    {name}
                  </span>
                  <span className="stempelreihe" aria-hidden="true">
                    {Array.from({ length: player.wins }, (_, stamp) => (
                      <Stamp
                        key={stamp}
                        size={size}
                        turn={stamp + index}
                        style={{ left: stamp * step }}
                      />
                    ))}
                  </span>
                  <span className="zahl">{player.wins}</span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="liste text">Noch ist niemand eingetragen.</p>
        )}
      </Sheet>
      <div className="unten">
        {ending ? (
          asking ? (
            <>
              <MainButton disabled={busy} onClick={() => void finish()}>
                Ja, beenden
              </MainButton>
              <p className="notiz">Danach wird nichts mehr gelost.</p>
              <div className="zweit">
                <QuietButton disabled={busy} onClick={() => setAsking(false)}>
                  Doch nicht
                </QuietButton>
              </div>
            </>
          ) : (
            <>
              <MainButton onClick={() => setAsking(true)}>
                Turnier beenden
              </MainButton>
              <div className="zweit">
                <QuietButton onClick={() => void navigate(base)}>
                  Zurück
                </QuietButton>
              </div>
            </>
          )
        ) : (
          <>
            <MainButton onClick={() => void navigate(base)}>
              {closed
                ? "Zur letzten Runde"
                : `Zur Runde ${round?.round_number ?? 1}`}
            </MainButton>
            {closed && (
              <div className="zweit">
                <QuietButton onClick={() => void navigate(`${base}/mehr`)}>
                  Mehr
                </QuietButton>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
