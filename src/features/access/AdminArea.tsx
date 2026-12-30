import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { api, clearCsrfToken, onUnauthorized, setCsrfToken } from "@/lib/api";
import type { SessionResponse } from "./types";

// The clipboard and the operator's pages have separate styles. Links between
// them reload the page, so that only one of the two is ever loaded.
const organizer = () => import("@/organizer");
const operator = () => import("./OperatorArea");
const EventApp = lazy(() =>
  organizer().then((module) => ({ default: module.EventApp })),
);
const CreatePage = lazy(() =>
  organizer().then((module) => ({ default: module.CreatePage })),
);
const LoginPage = lazy(() =>
  organizer().then((module) => ({ default: module.LoginPage })),
);
const RetryPage = lazy(() =>
  organizer().then((module) => ({ default: module.RetryPage })),
);
const OperatorArea = lazy(() =>
  operator().then((module) => ({ default: module.OperatorArea })),
);
const OperatorLogin = lazy(() =>
  operator().then((module) => ({ default: module.OperatorLogin })),
);

const CHECK_FAILED =
  "Die Anmeldung konnte nicht geprüft werden. Bitte versuche es erneut.";
const onClipboard = (path: string) => /^\/admin\/(events\/|neu\/?$)/.test(path);

type Logout = () => Promise<boolean>;

/** An organizer's key opens exactly one tournament. */
function OwnEvent({ eventId, logout }: { eventId: string; logout: Logout }) {
  const { id } = useParams();
  return id === eventId ? (
    <EventApp logout={logout} operator={false} />
  ) : (
    <Navigate to={`/admin/events/${eventId}`} replace />
  );
}

export function AdminArea() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [wasOperator, setWasOperator] = useState(false);
  // After creating a tournament, the names are written down first.
  const [created, setCreated] = useState(false);
  const generation = useRef(0);
  const accept = useCallback((next: SessionResponse) => {
    generation.current++;
    if (next.authenticated) {
      setCsrfToken(next.csrf);
      setWasOperator(next.role === "operator");
    } else clearCsrfToken();
    setSession(next);
    setError("");
    setNotice("");
  }, []);
  const refreshSession = useCallback(async () => {
    const request = ++generation.current;
    const next = await api<SessionResponse>("/auth/session");
    if (generation.current === request) accept(next);
    return next;
  }, [accept]);
  const checkSession = useCallback(() => {
    void refreshSession().catch(() => setError(CHECK_FAILED));
  }, [refreshSession]);
  useEffect(() => {
    const unsubscribe = onUnauthorized(() => {
      accept({ authenticated: false });
      setNotice(
        "Dein Zugang ist nicht mehr gültig. Melde dich bitte erneut an. Bei einem gesperrten oder ersetzten Schlüssel hilft dir der Betreiber.",
      );
    });
    checkSession();
    window.addEventListener("focus", checkSession);
    return () => {
      unsubscribe();
      generation.current++;
      window.removeEventListener("focus", checkSession);
    };
  }, [checkSession, accept]);

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      setError("Abmelden fehlgeschlagen. Bitte versuche es erneut.");
      return false;
    }
    accept({ authenticated: false });
    if (wasOperator) {
      if (onClipboard(pathname)) window.location.assign("/admin/betreiber");
      else void navigate("/admin/betreiber", { replace: true });
    }
    return true;
  }

  function page() {
    if (!session)
      return error ? (
        <RetryPage
          text={error}
          retry={() => {
            setError("");
            checkSession();
          }}
        />
      ) : null;
    if (!session.authenticated)
      return pathname === "/admin/betreiber" ||
        (wasOperator && !onClipboard(pathname)) ? (
        <OperatorLogin notice={notice} done={accept} />
      ) : (
        <LoginPage notice={notice} done={accept} />
      );
    if (session.role === "operator")
      return (
        <Routes>
          <Route path="neu" element={<CreatePage />} />
          <Route
            path="events/:id/*"
            element={<EventApp logout={logout} operator />}
          />
          <Route
            path="*"
            element={<OperatorArea error={error} logout={logout} />}
          />
        </Routes>
      );
    if (!session.eventId)
      return (
        <CreatePage
          refreshSession={refreshSession}
          onCreated={() => setCreated(true)}
          logout={logout}
        />
      );
    return (
      <Routes>
        <Route
          path="events/:id/*"
          element={<OwnEvent eventId={session.eventId} logout={logout} />}
        />
        <Route
          path="*"
          element={
            <Navigate
              to={`/admin/events/${session.eventId}${created ? "/leute" : ""}`}
              replace
            />
          }
        />
      </Routes>
    );
  }

  return <Suspense fallback={null}>{page()}</Suspense>;
}
