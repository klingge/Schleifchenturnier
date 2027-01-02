// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import App from "@/App";
import { ParticipantApp } from "@/participant/ParticipantApp";
import { api, clearCsrfToken } from "@/lib/api";
import type { EventData } from "@/domain/tournament";
import type { OrganizerKey, SessionResponse } from "./types";

const event: EventData = {
  event: {
    id: "own",
    public_slug: "demo",
    name: "Vereinsturnier",
    event_date: "2026-10-10",
    default_round_duration_seconds: 1200,
    status: "active",
    planned_round_count: null,
    finished_at: null,
    revision: 1,
  },
  players: [],
  courts: [],
  rounds: [],
  leaderboard: [],
  currentRound: null,
};
const operator = {
  authenticated: true,
  role: "operator",
  eventId: null,
  csrf: "operator-csrf",
} as const;
const organizer = {
  authenticated: true,
  role: "organizer",
  eventId: "own",
  csrf: "organizer-csrf",
} as const;
const key: OrganizerKey = {
  id: "key-id",
  label: "TC Testverein",
  version: 1,
  revoked_at: null,
  event_id: null,
  event_name: null,
  used_at: null,
  created_at: "2026-10-10T09:00:00Z",
  updated_at: "2026-10-10T09:00:00Z",
};
const rawKey = "TestschluesselMitZufaelligenBytes";
let session: SessionResponse;
let handler: (path: string, init?: RequestInit) => Response | Promise<Response>;
const response = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });
const fetchMock = vi.fn(async (path: RequestInfo | URL, init?: RequestInit) => {
  const url = String(path);
  if (url === "/api/auth/session") return response(session);
  return handler(url, init);
});
function open(path = "/admin") {
  const router = createMemoryRouter([{ path: "*", element: <App /> }], {
    initialEntries: [path],
  });
  render(<RouterProvider router={router} />);
  return router;
}
// Loaded on demand; the first import must not cost a test its time.
beforeAll(() => import("@/organizer"));
beforeEach(() => {
  session = { authenticated: false };
  handler = (path) => {
    if (path === "/api/admin/events/own") return response(event);
    if (path === "/api/admin/events")
      return response({ events: [event.event] });
    if (path === "/api/admin/keys") return response({ keys: [key] });
    throw new Error(`Unexpected request: ${path}`);
  };
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  vi.stubGlobal("PointerEvent", MouseEvent);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
  localStorage.clear();
  sessionStorage.clear();
  clearCsrfToken();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  clearCsrfToken();
});

/** Leads through the creation with names that are already written down. */
async function finishDraft() {
  for (const name of [
    "Weiter",
    "Platz 1",
    "Weiter",
    "6 Runden mit 20 Minuten",
    /^Fertig/,
  ])
    fireEvent.click(await screen.findByRole("button", { name }));
}
const writeDraft = () =>
  localStorage.setItem(
    "neues-turnier",
    JSON.stringify({
      people: ["Petra", "Tom", "Klaus", "Ines"].map((name) => ({
        id: `neu:${name}`,
        name,
        active: true,
      })),
      courts: [],
    }),
  );

describe("Zugang und rollenbezogene Oberfläche", () => {
  describe("Neues Turnier", () => {
    let body: Record<string, unknown>;
    const names = "Petra Tom Klaus Ines Ralf Sabine Jan Lena".split(" ");
    const press = async (name: string | RegExp) =>
      fireEvent.click(await screen.findByRole("button", { name }));
    const write = async (name: string) => {
      fireEvent.change(await screen.findByLabelText("Name"), {
        target: { value: name },
      });
      fireEvent.click(screen.getByRole("button", { name: "Dazu" }));
    };
    beforeEach(() => {
      session = { ...organizer, eventId: null };
      body = {};
      const normal = handler;
      handler = (path, init) => {
        if (path === "/api/admin/events" && init?.method === "POST") {
          body = JSON.parse(String(init.body));
          session = organizer;
          return response(event, 201);
        }
        return normal(path, init);
      };
    });

    it("asks for names, courts and time and creates the chosen number of rounds", async () => {
      const router = open();
      for (const name of [...names, "Uwe", "Petra"]) await write(name);
      expect(screen.getByText("Petra ist schon da")).toBeTruthy();
      fireEvent.change(screen.getByLabelText("Name"), {
        target: { value: "" },
      });
      await press("Uwe, spielt mit");
      await press("Weiter");
      expect(
        screen.getByRole("button", { name: "Weiter" }).hasAttribute("disabled"),
      ).toBe(true);
      // The numbers on the real courts, in any order.
      await press("Platz 5");
      await press("Platz 4");
      expect(screen.getByText("Platz 4 und 5.")).toBeTruthy();
      await press("Platz 5");
      expect(
        screen.getByText("Platz 4. 8 Teilnehmer füllen 2 Plätze."),
      ).toBeTruthy();
      await press("Weiter");
      const done = screen.getByRole("button", { name: "Fertig" });
      expect(done.hasAttribute("disabled")).toBe(true);
      // Four of eight play in each round, so two rounds are one game each.
      const row = within(screen.getByRole("group", { name: "6 Runden" }));
      expect(row.getByText("3 Spiele, 3 Pausen")).toBeTruthy();
      expect(row.getByText("immer alle Plätze besetzt")).toBeTruthy();
      expect(row.getByText("empfohlen")).toBeTruthy();
      expect(screen.queryByRole("group", { name: "5 Runden" })).toBeNull();
      // Only playing times between one and four hours are offered.
      expect(
        screen.queryByRole("button", { name: "14 Runden mit 20 Minuten" }),
      ).toBeNull();
      expect(
        screen.getByRole("button", { name: "14 Runden mit 15 Minuten" }),
      ).toBeTruthy();
      const title =
        screen.getByLabelText<HTMLInputElement>("Name des Turniers");
      expect(title.value).toMatch(/^Schleifchenturnier, /);
      await press("6 Runden mit 20 Minuten");
      fireEvent.change(title, { target: { value: " Neujahrsturnier " } });
      expect(screen.getByText("2:00 Std. Spielzeit")).toBeTruthy();
      expect(screen.getByText("mit Pausen ca. 2:25 Std.")).toBeTruthy();
      await press(/^Fertig/);
      await waitFor(() =>
        expect(router.state.location.pathname).toBe("/admin/events/own"),
      );
      expect(body).toMatchObject({
        name: "Neujahrsturnier",
        plannedRoundCount: 6,
        durationMinutes: 20,
        courts: [4],
        players: names,
      });
      expect(localStorage.length).toBe(0);
    });

    it("creates a tournament with rounds and minutes set by hand", async () => {
      open();
      for (const name of names.slice(0, 6)) await write(name);
      await press("Weiter");
      await press("Platz 1");
      await press("Weiter");
      await press("Selbst einstellen");
      const value = (label: string) =>
        Number(
          /\d+/.exec(
            screen.getByRole("group", { name: label }).textContent.slice(-3),
          )![0],
        );
      while (value("Runden") > 4) await press("Runden verringern");
      while (value("Runden") < 4) await press("Runden erhöhen");
      while (value("Min. je Runde") > 14)
        await press("Min. je Runde verringern");
      expect(screen.getByText(/^Nicht alle spielen gleich oft/)).toBeTruthy();
      expect(screen.getByText("0:56 Std. Spielzeit")).toBeTruthy();
      expect(screen.getByText("mit Pausen ca. 1:11 Std.")).toBeTruthy();
      await press(/^Fertig/);
      await waitFor(() =>
        expect(body).toMatchObject({
          // Nobody has touched the suggested name.
          name: expect.stringMatching(/^Schleifchenturnier, /) as string,
          plannedRoundCount: 4,
          durationMinutes: 14,
          courts: [1],
        }),
      );
    });

    it("keeps the names after a reload and adds one that is still in the field", async () => {
      open();
      for (const name of names.slice(0, 3)) await write(name);
      cleanup();
      open();
      await screen.findByRole("button", { name: "Klaus, spielt mit" });
      fireEvent.change(screen.getByLabelText("Name"), {
        target: { value: "Ines" },
      });
      await press("Weiter");
      await press("Ines, spielt mit");
      expect(
        screen.getByRole("button", { name: "Weiter" }).hasAttribute("disabled"),
      ).toBe(true);
    });
  });
  it("uses key login by default and opens the assigned tournament without requesting global data", async () => {
    const normal = handler;
    handler = (path, init) => {
      if (path === "/api/auth/key-login") {
        expect(JSON.parse(String(init?.body))).toEqual({ key: rawKey });
        session = organizer;
        return response(session);
      }
      return normal(path, init);
    };
    const router = open();
    fireEvent.change(await screen.findByLabelText("Turnierschlüssel"), {
      target: { value: ` ${rawKey} ` },
    });
    fireEvent.click(screen.getByRole("button", { name: "Anmelden" }));
    await screen.findByRole("heading", { name: "Runde 1" });
    expect(router.state.location.pathname).toContain("/admin/events/own");
    expect(
      fetchMock.mock.calls.some(
        ([path]) => path === "/api/admin/events" || path === "/api/admin/keys",
      ),
    ).toBe(false);
    expect(localStorage.length + sessionStorage.length).toBe(0);
  });
  it("keeps operator password login separate and exposes key management there", async () => {
    const normal = handler;
    handler = (path, init) =>
      path === "/api/auth/login" ? response(operator) : normal(path, init);
    open();
    expect(
      (
        await screen.findByRole("link", { name: "Betreiber anmelden" })
      ).getAttribute("href"),
    ).toBe("/admin/betreiber");
    cleanup();
    open("/admin/betreiber");
    fireEvent.change(await screen.findByLabelText("Betreiberpasswort"), {
      target: { value: "test-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Anmelden" }));
    expect(
      await screen.findByRole("button", { name: "Schlüssel" }),
    ).toBeTruthy();
    expect(
      fetchMock.mock.calls.some(
        ([path, init]) =>
          path === "/api/auth/login" &&
          JSON.parse(String(init?.body)).password === "test-password",
      ),
    ).toBe(true);
  });
  it.each([
    "/admin/keys",
    "/admin/events/foreign/dashboard",
    "/admin/betreiber",
  ])(
    "redirects organizers away from %s without foreign API requests",
    async (path) => {
      session = organizer;
      const router = open(path);
      await screen.findByRole("heading", { name: "Runde 1" });
      expect(router.state.location.pathname).toContain("/admin/events/own");
      expect(
        fetchMock.mock.calls.every(
          ([request]) =>
            !String(request).includes("foreign") &&
            request !== "/api/admin/keys",
        ),
      ).toBe(true);
    },
  );
  it("hides operator actions from organizers but offers settings and logout", async () => {
    session = organizer;
    open("/admin/events/own/mehr");
    await screen.findByRole("button", { name: /^Runden und Zeit/ });
    expect(screen.getByRole("button", { name: "Abmelden" })).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Archivieren|Alle Turniere/ }),
    ).toBeNull();
  });
  it("archives only after the operator confirms, and only once", async () => {
    session = operator;
    const normal = handler;
    handler = (path, init) =>
      path === "/api/admin/events/own" && init?.method === "PATCH"
        ? response({ ok: true })
        : normal(path, init);
    const writes = () =>
      fetchMock.mock.calls.filter(([, init]) => init?.method === "PATCH");
    open("/admin/events/own/mehr");
    fireEvent.click(await screen.findByRole("button", { name: "Archivieren" }));
    fireEvent.click(screen.getByRole("button", { name: "Doch nicht" }));
    expect(writes()).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Archivieren" }));
    const yes = screen.getByRole("button", { name: "Ja, archivieren" });
    fireEvent.click(yes);
    fireEvent.click(yes);
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Ja, archivieren" }),
      ).toBeNull(),
    );
    expect(writes()).toHaveLength(1);
    expect(JSON.parse(String(writes()[0][1]?.body))).toEqual({
      status: "archived",
      expectedRevision: 1,
    });
  });
  it("recovers simultaneous creation by opening the existing assignment", async () => {
    writeDraft();
    session = { ...organizer, eventId: null };
    const normal = handler;
    handler = (path, init) => {
      if (path === "/api/admin/events" && init?.method === "POST") {
        session = organizer;
        return response(
          { error: "Bereits verwendet", code: "key_creation_unavailable" },
          409,
        );
      }
      return normal(path, init);
    };
    const router = open();
    await finishDraft();
    await screen.findByRole("heading", { name: "Runde 1" });
    expect(router.state.location.pathname).toContain("/admin/events/own");
    expect(
      fetchMock.mock.calls.filter(
        ([path, init]) =>
          path === "/api/admin/events" && init?.method === "POST",
      ),
    ).toHaveLength(1);
  });
  it("recovers a lost creation response without making a second creation request", async () => {
    writeDraft();
    session = { ...organizer, eventId: null };
    const normal = handler;
    handler = (path, init) => {
      if (path === "/api/admin/events" && init?.method === "POST") {
        session = organizer;
        throw new TypeError("Antwort verloren");
      }
      return normal(path, init);
    };
    open();
    await finishDraft();
    await screen.findByRole("heading", { name: "Runde 1" });
    expect(
      fetchMock.mock.calls.filter(
        ([path, init]) =>
          path === "/api/admin/events" && init?.method === "POST",
      ),
    ).toHaveLength(1);
  });

  it("removes protected data when a focus check confirms an invalid session", async () => {
    session = organizer;
    open("/admin/events/own/dashboard");
    await screen.findByRole("heading", { name: "Runde 1" });
    session = { authenticated: false };
    fireEvent.focus(window);
    await screen.findByLabelText("Turnierschlüssel");
    expect(screen.queryByRole("heading", { name: "Runde 1" })).toBeNull();
  });

  it("keeps a rejected key login on the login form", async () => {
    handler = () => response({ error: "Der Schlüssel ist ungültig." }, 401);
    open();
    fireEvent.change(await screen.findByLabelText("Turnierschlüssel"), {
      target: { value: "invalid-key" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Anmelden" }));
    await screen.findByText("Der Schlüssel ist ungültig.");
    expect(
      (screen.getByLabelText("Turnierschlüssel") as HTMLInputElement).value,
    ).toBe("invalid-key");
    expect(screen.queryByText(/Dein Zugang ist nicht mehr gültig/)).toBeNull();
  });

  it("removes protected data on a revoked or expired session response and clears CSRF", async () => {
    session = organizer;
    open("/admin/events/own/dashboard");
    await screen.findByRole("heading", { name: "Runde 1" });
    handler = () => response({ error: "Ungültige Sitzung" }, 401);
    await act(async () => {
      await api("/admin/events/own").catch(() => {});
    });
    await screen.findByLabelText("Turnierschlüssel");
    expect(screen.queryByRole("heading", { name: "Runde 1" })).toBeNull();
    expect(screen.getByRole("alert").textContent).toContain(
      "nicht mehr gültig",
    );
    handler = (_path, init) => {
      expect(new Headers(init?.headers).has("x-csrf-token")).toBe(false);
      return response({ authenticated: false });
    };
    await api("/auth/key-login", { method: "POST", body: "{}" });
  });
  it("keeps confirmed organizer data when a focus session check has a network failure", async () => {
    session = organizer;
    open("/admin/events/own/dashboard");
    await screen.findByRole("heading", { name: "Runde 1" });
    fetchMock.mockRejectedValueOnce(new TypeError("Offline"));
    await act(async () => {
      fireEvent.focus(window);
    });
    expect(screen.getByRole("heading", { name: "Runde 1" })).toBeTruthy();
    expect(screen.queryByLabelText("Turnierschlüssel")).toBeNull();
  });
  it("removes protected data when a confirmed HTTP 401 has no readable JSON body", async () => {
    session = organizer;
    open("/admin/events/own/dashboard");
    await screen.findByRole("heading", { name: "Runde 1" });
    handler = () => new Response("Access denied", { status: 401 });
    await act(async () => {
      await api("/admin/events/own").catch(() => {});
    });
    await screen.findByLabelText("Turnierschlüssel");
    expect(screen.queryByRole("heading", { name: "Runde 1" })).toBeNull();
    expect(screen.getByRole("alert").textContent).toContain(
      "nicht mehr gültig",
    );
  });
  it("does not check an admin session before loading a public event", async () => {
    handler = (path) =>
      path === "/api/public/events/demo"
        ? response(event)
        : response({ error: "Nicht gefunden" }, 404);
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    render(<ParticipantApp slug="demo" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(
      fetchMock.mock.calls.some(([path]) => path === "/api/auth/session"),
    ).toBe(false);
  });
  it("offers a retry after an initial session connection failure", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Offline"));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Noch einmal" }));
    await screen.findByLabelText("Turnierschlüssel");
  });
});

describe("Turnierübersicht", () => {
  const requests = (method: string) =>
    fetchMock.mock.calls.filter(([, init]) => init?.method === method);

  it("opens a tournament and leads back to all of them", async () => {
    session = operator;
    const router = open();
    fireEvent.click(
      await screen.findByRole("button", { name: /^Vereinsturnier/ }),
    );
    await screen.findByRole("heading", { name: "Runde 1" });
    expect(router.state.location.pathname).toBe("/admin/events/own");
    await act(() => router.navigate("/admin/events/own/mehr"));
    fireEvent.click(screen.getByRole("button", { name: "Alle Turniere" }));
    await screen.findByRole("heading", { name: "Turniere" });
  });
  it("deletes only after the operator confirms, and only once", async () => {
    session = operator;
    const normal = handler;
    handler = (path, init) =>
      path === "/api/admin/events/own" && init?.method === "DELETE"
        ? response({ ok: true })
        : normal(path, init);
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Löschen" }));
    fireEvent.click(screen.getByRole("button", { name: /^Vereinsturnier/ }));
    fireEvent.click(screen.getByRole("button", { name: "Doch nicht" }));
    expect(requests("DELETE")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: /^Vereinsturnier/ }));
    const yes = screen.getByRole("button", { name: "Ja, löschen" });
    fireEvent.click(yes);
    fireEvent.click(yes);
    await screen.findByText(/Noch kein Turnier/);
    expect(screen.getByRole("button", { name: "Neues Turnier" })).toBeTruthy();
    expect(requests("DELETE")).toHaveLength(1);
    expect(JSON.parse(String(requests("DELETE")[0][1]?.body))).toEqual({
      confirmation: "Vereinsturnier",
    });
  });
  it("keeps the tournament and says why when deleting is refused", async () => {
    session = operator;
    const normal = handler;
    handler = (path, init) =>
      init?.method === "DELETE"
        ? response({ error: "Der Name stimmt nicht." }, 409)
        : normal(path, init);
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Löschen" }));
    fireEvent.click(screen.getByRole("button", { name: /^Vereinsturnier/ }));
    fireEvent.click(screen.getByRole("button", { name: "Ja, löschen" }));
    await screen.findByText("Der Name stimmt nicht.");
    expect(
      screen.getByRole("button", { name: /^Vereinsturnier/ }),
    ).toBeTruthy();
  });
  it("offers a retry when the tournaments cannot be loaded", async () => {
    session = operator;
    const normal = handler;
    handler = () => response({ error: "Gerade nicht erreichbar." }, 503);
    open();
    await screen.findByText("Gerade nicht erreichbar.");
    expect(screen.queryByText(/Noch kein Turnier/)).toBeNull();
    handler = normal;
    fireEvent.click(screen.getByRole("button", { name: "Noch einmal" }));
    await screen.findByRole("button", { name: /^Vereinsturnier/ });
  });
  it("shows no buttons that could change under a finger while loading", async () => {
    session = operator;
    const normal = handler;
    let answer = () => {};
    handler = (path, init) =>
      new Promise((resolve) => {
        answer = () => resolve(normal(path, init));
      });
    open();
    await screen.findByText("Einen Moment …");
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    answer();
    await screen.findByRole("button", { name: "Abmelden" });
  });
  it("returns to the operator's login after signing out", async () => {
    session = operator;
    const normal = handler;
    handler = (path, init) =>
      path === "/api/auth/logout" ? response({ ok: true }) : normal(path, init);
    const router = open();
    fireEvent.click(await screen.findByRole("button", { name: "Abmelden" }));
    await screen.findByLabelText("Betreiberpasswort");
    expect(router.state.location.pathname).toBe("/admin/betreiber");
  });
});

describe("Schlüsselverwaltung", () => {
  const button = (name: string | RegExp) =>
    screen.getByRole<HTMLButtonElement>("button", { name });
  const listRequests = () =>
    fetchMock.mock.calls.filter(
      ([path, init]) => path === "/api/admin/keys" && !init?.method,
    );
  const changes = (mode: string) =>
    fetchMock.mock.calls.filter(([path]) => String(path).endsWith(`/${mode}`));
  const words = { rotate: "ersetzen", revoke: "sperren" } as const;
  async function openKeys() {
    session = operator;
    open("/admin/keys");
    await screen.findByText("TC Testverein");
  }
  function ask(mode: "rotate" | "revoke") {
    fireEvent.click(button(/^TC Testverein/));
    fireEvent.click(button(mode === "rotate" ? "Ersetzen" : "Sperren"));
  }
  const issuing =
    (normal: typeof handler): typeof handler =>
    (path, init) =>
      path === "/api/admin/keys" && init?.method === "POST"
        ? response(
            { key: rawKey, organizerKey: { ...key, id: "new-key" } },
            201,
          )
        : normal(path, init);
  const secret = async () =>
    (await screen.findByTestId("schluessel")).textContent;

  it("displays a secret once, copies it, and discards it on closing", async () => {
    handler = issuing(handler);
    await openKeys();
    fireEvent.change(screen.getByLabelText(/Für wen/), {
      target: { value: " TC Testverein " },
    });
    fireEvent.click(button("Erzeugen"));
    expect(await secret()).toBe(rawKey);
    expect(
      fetchMock.mock.calls.some(
        ([, init]) => init?.body === JSON.stringify({ label: "TC Testverein" }),
      ),
    ).toBe(true);
    fireEvent.click(button("Kopieren"));
    await screen.findByText(/^Kopiert/);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(rawKey);
    fireEvent.click(button("Fertig"));
    expect(document.body.textContent).not.toContain(rawKey);
    expect(localStorage.length + sessionStorage.length).toBe(0);
    expect(window.location.href).not.toContain(rawKey);
  });
  it("keeps the secret available with a manual-copy fallback if clipboard access fails", async () => {
    vi.mocked(navigator.clipboard.writeText).mockRejectedValue(
      new Error("Denied"),
    );
    handler = issuing(handler);
    await openKeys();
    fireEvent.click(button("Erzeugen"));
    await secret();
    fireEvent.click(button("Kopieren"));
    await screen.findByText(/Bitte schreib ihn ab/);
    expect(await secret()).toBe(rawKey);
  });
  it("preserves a successfully issued secret when refreshing the key list fails", async () => {
    const normal = issuing(handler);
    handler = (path, init) => {
      if (listRequests().length > 1 && !init?.method)
        throw new TypeError("Liste nicht erreichbar");
      return normal(path, init);
    };
    await openKeys();
    fireEvent.click(button("Erzeugen"));
    expect(await secret()).toBe(rawKey);
    await waitFor(() => expect(listRequests()).toHaveLength(2));
    expect(await secret()).toBe(rawKey);
    fireEvent.click(button("Ohne Kopieren weiter"));
    await screen.findByText(/Schlüsselliste konnte nicht aktualisiert werden/);
  });

  it.each(["rotate", "revoke"] as const)(
    "confirms %s and refreshes the list after mutation",
    async (mode) => {
      const normal = handler;
      handler = (path, init) =>
        path === `/api/admin/keys/key-id/${mode}`
          ? response(
              mode === "rotate"
                ? { key: rawKey, organizerKey: { ...key, version: 2 } }
                : { ok: true },
            )
          : normal(path, init);
      await openKeys();
      ask(mode);
      fireEvent.click(button("Doch nicht"));
      expect(changes(mode)).toHaveLength(0);
      fireEvent.click(button(mode === "rotate" ? "Ersetzen" : "Sperren"));
      const yes = button(`Ja, ${words[mode]}`);
      fireEvent.click(yes);
      fireEvent.click(yes);
      await waitFor(() => expect(listRequests()).toHaveLength(2));
      expect(changes(mode)).toHaveLength(1);
      if (mode === "rotate") expect(await secret()).toBe(rawKey);
      else await screen.findByText("TC Testverein ist gesperrt.");
    },
  );
  it.each(["rotate", "revoke"] as const)(
    "allows no further change after an unconfirmed %s until the list is confirmed",
    async (mode) => {
      const normal = handler;
      let checks = 0;
      handler = (path, init) => {
        if (path === `/api/admin/keys/key-id/${mode}`)
          throw new TypeError("Failed to fetch");
        if (path === "/api/admin/keys" && changes(mode).length) {
          if (++checks === 1) return new Response(null, { status: 503 });
          return response({
            keys: [{ ...key, revoked_at: "2026-10-23T12:00:00Z" }],
          });
        }
        return normal(path, init);
      };
      await openKeys();
      ask(mode);
      fireEvent.click(button(`Ja, ${words[mode]}`));
      const failed =
        mode === "rotate"
          ? /bisherige Schlüssel kann bereits ungültig sein/
          : /Sperrung konnte nicht bestätigt werden/;
      await screen.findByText(failed);
      expect(screen.getByText(/kann veraltet sein/)).toBeTruthy();
      expect(button(/^TC Testverein/).disabled).toBe(true);
      expect(button("Erzeugen").disabled).toBe(true);
      expect(
        screen.queryByRole("button", { name: /Ersetzen|Sperren|^Ja/ }),
      ).toBeNull();
      await waitFor(() => expect(button("Neu prüfen").disabled).toBe(false));
      fireEvent.click(button("Neu prüfen"));
      await screen.findByText(
        /Schlüsselliste konnte nicht aktualisiert werden/,
      );
      expect(screen.getByText(failed)).toBeTruthy();
      await waitFor(() => expect(button("Neu prüfen").disabled).toBe(false));
      fireEvent.click(button("Neu prüfen"));
      await screen.findByText("Gesperrt");
      expect(screen.queryByText(/kann veraltet sein/)).toBeNull();
      expect(changes(mode)).toHaveLength(1);
    },
  );
  it.each(["rotate", "revoke"] as const)(
    "preserves a confirmed %s when refreshing the list fails",
    async (mode) => {
      const normal = handler;
      handler = (path, init) => {
        if (path === `/api/admin/keys/key-id/${mode}`)
          return response(
            mode === "revoke"
              ? { ok: true }
              : { key: rawKey, organizerKey: { ...key, version: 2 } },
          );
        if (path === "/api/admin/keys" && changes(mode).length)
          throw new TypeError("Failed to fetch");
        return normal(path, init);
      };
      await openKeys();
      ask(mode);
      fireEvent.click(button(`Ja, ${words[mode]}`));
      if (mode === "rotate") {
        expect(await secret()).toBe(rawKey);
        fireEvent.click(button("Ohne Kopieren weiter"));
      }
      await screen.findByText(
        /Schlüsselliste konnte nicht aktualisiert werden/,
      );
      expect(
        screen.getByText(mode === "revoke" ? "Gesperrt" : "Aktiv"),
      ).toBeTruthy();
      expect(screen.queryByText(/konnte nicht bestätigt/)).toBeNull();
      expect(screen.getByText(/kann veraltet sein/)).toBeTruthy();
      expect(changes(mode)).toHaveLength(1);
    },
  );

  it("offers an initial-list retry without pretending there are no keys", async () => {
    session = operator;
    const normal = handler;
    handler = (path, init) =>
      path === "/api/admin/keys"
        ? new Response(null, { status: 503 })
        : normal(path, init);
    open("/admin/keys");
    await screen.findByText(/Schlüsselliste konnte nicht aktualisiert werden/);
    expect(screen.queryByText(/Noch kein Schlüssel/)).toBeNull();
    expect(button("Erzeugen").disabled).toBe(true);
    handler = normal;
    fireEvent.click(button("Neu prüfen"));
    await screen.findByText("TC Testverein");
    await waitFor(() => expect(button("Erzeugen").disabled).toBe(false));
  });
  it("offers replacement for blocked keys but no reactivation for a deleted tournament", async () => {
    handler = () =>
      response({
        keys: [
          { ...key, revoked_at: "2026-10-10" },
          {
            ...key,
            id: "deleted",
            label: "Altes Turnier",
            used_at: "2026-10-10",
            revoked_at: "2026-10-10",
          },
        ],
      });
    await openKeys();
    expect(button(/^Altes Turnier/).disabled).toBe(true);
    expect(screen.getByText("Turnier gelöscht")).toBeTruthy();
    fireEvent.click(button(/^TC Testverein/));
    expect(button("Ersetzen").disabled).toBe(false);
    expect(screen.queryByRole("button", { name: "Sperren" })).toBeNull();
  });
});
