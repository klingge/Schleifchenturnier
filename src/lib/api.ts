let csrfToken = "";
const unauthorizedListeners = new Set<() => void>();

export function onUnauthorized(listener: () => void) {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export function setCsrfToken(token: string) {
  csrfToken = token;
}

export function clearCsrfToken() {
  csrfToken = "";
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      headers: {
        "content-type": "application/json",
        ...(csrfToken && !["GET", "HEAD"].includes(init.method ?? "GET")
          ? { "x-csrf-token": csrfToken }
          : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new Error(
      "Die Verbindung zum Server ist unterbrochen. Bitte prüfe deine Verbindung und versuche es erneut.",
    );
  }
  const unauthorized = response.status === 401 && path.startsWith("/admin/");
  // A confirmed revocation is authoritative even if its response body is broken.
  if (unauthorized) {
    clearCsrfToken();
    unauthorizedListeners.forEach((listener) => listener());
  }
  let data: T & { error?: string; csrf?: string };
  try {
    data = await response.json();
  } catch {
    throw Object.assign(
      new Error(
        unauthorized
          ? "Dein Zugang ist nicht mehr gültig. Bitte melde dich erneut an."
          : "Die Serverantwort konnte nicht gelesen werden. Bitte prüfe den aktuellen Stand erneut.",
      ),
      { status: response.status },
    );
  }
  if (!response.ok) {
    throw Object.assign(
      new Error(
        typeof data?.error === "string" && data.error.trim()
          ? data.error
          : "Die Anfrage konnte nicht bestätigt werden. Bitte prüfe den aktuellen Stand erneut.",
      ),
      { data, status: response.status },
    );
  }
  if (typeof data?.csrf === "string") setCsrfToken(data.csrf);
  return data;
}
