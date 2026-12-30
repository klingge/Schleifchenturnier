import "@/styles.css";
import { Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "@/components/app-shell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dashboard } from "./Dashboard";
import { KeyManager } from "./KeyManager";
import { Login } from "./Login";

export { Login as OperatorLogin };

/** Overview of all tournaments and their keys, only for the operator. */
export function OperatorArea({
  error,
  logout,
}: {
  error: string;
  logout(): Promise<boolean>;
}) {
  return (
    <Shell logout={() => void logout()}>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="keys" element={<KeyManager />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </Shell>
  );
}
