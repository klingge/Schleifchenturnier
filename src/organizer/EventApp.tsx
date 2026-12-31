import { useMemo } from "react";
import { Link, Navigate, Route, Routes, useParams } from "react-router-dom";
import { shortNames } from "@/participant/names";
import { OrganizerContext } from "./app-context";
import { CourtsPage } from "./CourtsPage";
import { HistoryPage } from "./HistoryPage";
import { MorePage } from "./MorePage";
import { Board, MainButton, Notice, Sheet } from "./parts";
import { PeoplePage } from "./PeoplePage";
import { RankingPage } from "./RankingPage";
import { RoundPage } from "./RoundPage";
import { SettingsPage } from "./SettingsPage";
import { SharePage } from "./SharePage";
import { SwapPage } from "./SwapPage";
import { useDraw } from "./use-draw";
import { useTournament, type Tournament } from "./use-tournament";
import { useAlarm } from "./alarm";

const LOGOUT_FAILED = "Abmelden fehlgeschlagen. Bitte versuche es erneut.";

/** One tournament on the clipboard, for its organizers and the operator. */
export function EventApp({
  operator,
  logout,
}: {
  operator: boolean;
  logout(): Promise<boolean>;
}) {
  const { id = "" } = useParams();
  const { data, ...actions } = useTournament(id);
  const tournament: Tournament | null = data ? { ...actions, data } : null;
  const draw = useDraw(tournament);
  useAlarm(data?.currentRound ?? null);
  const players = data?.players;
  const names = useMemo(() => shortNames(players ?? []), [players]);
  const fullNames = useMemo(
    () =>
      new Map(players?.map((player) => [player.id, player.display_name]) ?? []),
    [players],
  );

  if (!tournament)
    return (
      <Board>
        <Sheet title={<h1 className="titel">Turnier</h1>}>
          <p className="liste text" role={actions.error ? "alert" : "status"}>
            {actions.error || "Einen Moment …"}
          </p>
        </Sheet>
        {actions.error && (
          <div className="unten">
            <MainButton onClick={() => void actions.refresh()}>
              Noch einmal
            </MainButton>
            {operator && (
              <div className="zweit">
                <Link className="knopf" to="/admin">
                  Alle Turniere
                </Link>
              </div>
            )}
          </div>
        )}
      </Board>
    );

  async function signOut() {
    if (!(await logout())) actions.setError(LOGOUT_FAILED);
  }
  const base = `/admin/events/${id}`;
  return (
    <OrganizerContext
      value={{
        tournament,
        draw,
        names,
        fullNames,
        base,
        operator,
        logout: () => void signOut(),
      }}
    >
      <Board>
        {actions.offline && (
          <p className="funkstille" role="status">
            Kein Netz
          </p>
        )}
        <Routes>
          <Route index element={<RoundPage />} />
          <Route path="leute" element={<PeoplePage />} />
          <Route path="rangliste" element={<RankingPage />} />
          <Route path="mehr" element={<MorePage />} />
          <Route path="mehr/plaetze" element={<CourtsPage />} />
          <Route path="mehr/tauschen" element={<SwapPage />} />
          <Route path="mehr/runden" element={<HistoryPage />} />
          <Route path="mehr/einstellungen" element={<SettingsPage />} />
          <Route path="mehr/einladen" element={<SharePage />} />
          <Route path="*" element={<Navigate to={base} replace />} />
        </Routes>
        <Notice text={actions.error} onClose={actions.clearError} />
      </Board>
    </OrganizerContext>
  );
}
