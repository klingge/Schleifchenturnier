import { Navigate, Route, Routes } from "react-router-dom";
import { KeysPage } from "./KeysPage";
import { Board, Notice } from "./parts";
import { TournamentsPage } from "./TournamentsPage";

/** All tournaments and their keys, only for the operator. */
export function OperatorApp({
  error,
  clearError,
  logout,
}: {
  error: string;
  clearError(): void;
  logout(): Promise<boolean>;
}) {
  return (
    <Board>
      <Routes>
        <Route
          index
          element={<TournamentsPage logout={() => void logout()} />}
        />
        <Route path="keys" element={<KeysPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
      <Notice text={error} onClose={clearError} />
    </Board>
  );
}
