// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EventData, Match, Round } from "@/domain/tournament";
import { EventApp } from "./EventApp";

const names = ["Petra", "Tom", "Klaus", "Ines", "Ralf"];
const player = (name: string) => ({
  id: name,
  display_name: name,
  emoji: "",
  active: 1,
  wins: 0,
  sitOuts: 0,
  playedMatches: 0,
  rank: 1,
});
const match = (id: string): Match => ({
  id,
  court_number: 1,
  court_id: "platz",
  court_name_snapshot: "Platz 7",
  team_a_player_1_id: "Petra",
  team_a_player_2_id: "Tom",
  team_b_player_1_id: "Klaus",
  team_b_player_2_id: "Ines",
  winner: null,
  result_type: "pending",
});
const roundOf = (number: number, state: Round["state"]): Round => ({
  id: `runde-${number}`,
  round_number: number,
  state,
  duration_seconds: 1080,
  expires_at: null,
  matches: [match(`match-${number}`)],
  sitting_out_player_ids: ["Ralf"],
});

/** A small stand-in for the server that knows the rules the page relies on. */
let data: EventData;
let requests: { path: string; method: string; body: Record<string, unknown> }[];
let refuse: string | null;
let conflicts: number;

function setRound(round: Round) {
  data = {
    ...data,
    currentRound: round,
    rounds: [
      ...data.rounds.filter((item) => item.round_number !== round.round_number),
      round,
    ],
  };
}

function serve(path: string, method: string, body: Record<string, unknown>) {
  const round = data.currentRound;
  if (path.endsWith("/action")) {
    const states = {
      start: "running",
      resume: "running",
      pause: "paused",
      end: "results",
    } as const;
    setRound({
      ...round!,
      state: states[body.action as keyof typeof states],
      expires_at: new Date(Date.now() + 1080_000).toISOString(),
      paused_at: new Date().toISOString(),
    });
  } else if (path.endsWith("/result")) {
    setRound({
      ...round!,
      matches: [
        {
          ...round!.matches[0],
          winner: body.winner as Match["winner"],
          result_type: body.winner ? "played" : "pending",
        },
      ],
    });
    return;
  } else if (path.endsWith("/complete"))
    setRound({ ...round!, state: "completed" });
  else if (path.endsWith("/generate"))
    setRound(roundOf((round?.round_number ?? 0) + 1, "published"));
  else if (path.endsWith("/finish"))
    data.event = { ...data.event, finished_at: "2026-10-10T12:00:00Z" };
  else if (path.endsWith("/players"))
    data = { ...data, players: [...data.players, player(String(body.name))] };
  else if ("plannedRoundCount" in body)
    data.event = {
      ...data.event,
      planned_round_count: body.plannedRoundCount as number,
    };
  else if (path.includes("/players/"))
    data = {
      ...data,
      players: data.players.map((item) =>
        path.endsWith(`/${item.id}`)
          ? {
              ...item,
              active: body.active === undefined ? item.active : +!!body.active,
              display_name: String(body.name ?? item.display_name),
            }
          : item,
      ),
    };
  data.event = { ...data.event, revision: data.event.revision + 1 };
}

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

function open(path = "") {
  const router = createMemoryRouter(
    [
      {
        path: "/admin/events/:id/*",
        element: <EventApp operator={false} logout={async () => true} />,
      },
    ],
    { initialEntries: [`/admin/events/own${path}`] },
  );
  render(<RouterProvider router={router} />);
  return router;
}
const button = (name: string | RegExp) => screen.findByRole("button", { name });
const press = async (name: string | RegExp) =>
  fireEvent.click(await button(name));
const writes = () => requests.filter((request) => request.method !== "GET");

beforeEach(() => {
  requests = [];
  refuse = null;
  conflicts = 0;
  data = {
    event: {
      id: "own",
      public_slug: "demo",
      name: "Vereinsturnier",
      event_date: "2026-10-10",
      default_round_duration_seconds: 1080,
      status: "active",
      planned_round_count: 5,
      finished_at: null,
      revision: 1,
    },
    players: names.map(player),
    leaderboard: names.map(player),
    courts: [{ id: "platz", name: "Platz 7", position: 1, active: 1 }],
    rounds: [],
    currentRound: null,
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: true })),
  );
  vi.stubGlobal("fetch", async (input: string, init: RequestInit = {}) => {
    const path = input.replace("/api", "");
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(String(init.body)) : {};
    requests.push({ path, method, body });
    if (method === "GET") return reply(data);
    if (conflicts > 0) {
      conflicts -= 1;
      return reply({ error: "Gleichzeitig geändert", code: "x" }, 409);
    }
    if (refuse) return reply({ error: refuse }, 400);
    if (
      body.expectedRevision !== undefined &&
      body.expectedRevision !== data.event.revision
    )
      return reply({ error: "Veralteter Stand" }, 409);
    serve(path, method, body);
    return reply({ ok: true });
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Runde", () => {
  it("leads through a round with one button: draw, start, stamp, draw again", async () => {
    open();
    await press("Losen");
    await press("Starten");
    await button("Zeit anhalten");
    await press("Petra und Tom als Sieger stempeln");
    await button("Petra und Tom haben gewonnen");
    await press("Losen");
    await screen.findByRole("heading", { name: "Runde 2 von 5" });
    await button("Starten");
    expect(writes().map(({ path }) => path.split("/").at(-1))).toEqual([
      "generate",
      "action",
      "result",
      "complete",
      "generate",
    ]);
  });
  it("takes a stamp back when the winner is tapped again", async () => {
    setRound({
      ...roundOf(1, "results"),
      matches: [
        { ...match("match-1"), winner: "teamB", result_type: "played" },
      ],
    });
    open();
    await press("Klaus und Ines haben gewonnen");
    await button("Klaus und Ines als Sieger stempeln");
    expect(writes()[0].body).toEqual({ winner: null });
    expect((await button("Losen")).hasAttribute("disabled")).toBe(true);
  });
  it("does not accept stamps before the start", async () => {
    setRound(roundOf(1, "published"));
    open();
    await press("Petra und Tom als Sieger stempeln");
    await screen.findByText("Erst starten");
    expect(writes()).toHaveLength(0);
  });
  it("removes a refused stamp again and says why", async () => {
    setRound(roundOf(1, "results"));
    open();
    await button("Petra und Tom als Sieger stempeln");
    refuse = "Das ging nicht.";
    await press("Petra und Tom als Sieger stempeln");
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Das ging nicht.",
    );
    await button("Petra und Tom als Sieger stempeln");
  });
  it("calls time and waits for the stamps before the next draw", async () => {
    setRound({
      ...roundOf(1, "running"),
      expires_at: new Date(Date.now() - 5000).toISOString(),
    });
    open();
    await screen.findByText("Zeit ist um!");
    await press("Abpfiff");
    expect((await button("Losen")).hasAttribute("disabled")).toBe(true);
    expect(writes()[0].body).toEqual({ action: "end" });
  });
  it("rings once when the time runs out, also on another page", async () => {
    const starts = vi.fn();
    const silenced = vi.fn();
    const node = () => ({
      connect: () => {},
      disconnect: silenced,
      start: starts,
      stop: () => {},
      frequency: { value: 0 },
      gain: {
        value: 0,
        setValueAtTime: () => {},
        linearRampToValueAtTime: () => {},
      },
    });
    vi.stubGlobal(
      "AudioContext",
      class {
        state = "running";
        currentTime = 0;
        createOscillator = node;
        createGain = node;
      },
    );
    setRound({
      ...roundOf(1, "running"),
      expires_at: new Date(Date.now() + 700).toISOString(),
    });
    open("/leute");
    fireEvent.click(await screen.findByRole("heading", { name: /Teilnehmer/ }));
    await vi.waitFor(() => expect(starts).toHaveBeenCalled(), 3000);
    // Four beeps in each of eight seconds.
    expect(starts).toHaveBeenCalledTimes(32);
    expect(silenced).not.toHaveBeenCalled();
    fireEvent.click(document.body);
    expect(silenced).toHaveBeenCalledTimes(1);
  });
  it("shows the round somebody else has drawn instead of drawing another", async () => {
    open();
    await button("Losen");
    setRound(roundOf(1, "published"));
    await press("Losen");
    await button("Starten");
    expect(writes()).toHaveLength(0);
  });
});

describe("Teilnehmer", () => {
  it("can be struck through and brought back while a round is running", async () => {
    setRound(roundOf(1, "running"));
    open();
    fireEvent.click(await screen.findByRole("link", { name: "Teilnehmer" }));
    await press("Tom, spielt mit");
    await button("Tom, setzt aus");
    await screen.findByText(/Gilt ab Runde 2/);
    await press("Tom, setzt aus");
    await button("Tom, spielt mit");
    await waitFor(() =>
      expect(writes().map(({ body }) => body)).toEqual([
        { active: false },
        { active: true },
      ]),
    );
  });
  it("offers the closest fair number of rounds after somebody joined", async () => {
    // Five people on one court are even after five rounds, six after six.
    data.event = { ...data.event, planned_round_count: 5 };
    open("/leute");
    const field = await screen.findByLabelText("Name");
    expect(screen.queryByRole("button", { name: "Anpassen" })).toBeNull();
    fireEvent.change(field, { target: { value: "Moni" } });
    await press("Dazu");
    await button("Anpassen");
    expect(screen.getByText("6 Runden")).toBeTruthy();
    expect(screen.getByText("+18 Min. Spielzeit")).toBeTruthy();
    await press("Anpassen");
    await waitFor(() =>
      expect(writes().at(-1)?.body).toEqual({ plannedRoundCount: 6 }),
    );
    expect(screen.queryByRole("button", { name: "Anpassen" })).toBeNull();
    await screen.findByText(/Alle spielen gleich oft/);
  });
  it("adds, renames and refuses names that are already there", async () => {
    open("/leute");
    const field = await screen.findByLabelText("Name");
    fireEvent.change(field, { target: { value: "tom" } });
    await press("Dazu");
    await screen.findByText("Tom ist schon da");
    expect(writes()).toHaveLength(0);
    fireEvent.change(field, { target: { value: " Moni " } });
    await press("Dazu");
    await button("Moni, spielt mit");
    await press("Namen ändern");
    await press("Klaus umbenennen");
    fireEvent.change(screen.getByLabelText("Neuer Name"), {
      target: { value: "Klara" },
    });
    await press("Ändern");
    await button("Klara umbenennen");
    await waitFor(() =>
      expect(writes().map(({ body }) => body)).toEqual([
        { name: "Moni" },
        { name: "Klara" },
      ]),
    );
  });
  it("repeats a change that collided with another device", async () => {
    open("/leute");
    conflicts = 1;
    await press("Tom, spielt mit");
    await waitFor(() => expect(writes()).toHaveLength(2));
    await button("Tom, setzt aus");
    expect(screen.queryByRole("alert")).toBeNull();
  });
  it("keeps a name that could not be saved", async () => {
    open("/leute");
    refuse = "Das ging nicht.";
    const field = await screen.findByLabelText<HTMLInputElement>("Name");
    fireEvent.change(field, { target: { value: "Moni" } });
    await press("Dazu");
    await screen.findByText("Das ging nicht.");
    await waitFor(() => expect(field.value).toBe("Moni"));
  });
});

describe("Ende und Korrekturen", () => {
  it("closes the scored round and ends the tournament after a question", async () => {
    setRound({
      ...roundOf(2, "results"),
      matches: [
        { ...match("match-2"), winner: "teamA", result_type: "played" },
      ],
    });
    open("/mehr");
    await press(/^Turnier beenden/);
    await press("Turnier beenden");
    expect(writes()).toHaveLength(0);
    await press("Ja, beenden");
    await screen.findByText("Endstand");
    expect(writes().map(({ path }) => path.split("/").at(-1))).toEqual([
      "complete",
      "finish",
    ]);
  });
  it("cannot end while stamps are missing", async () => {
    setRound(roundOf(1, "running"));
    open("/mehr");
    expect((await button(/^Turnier beenden/)).hasAttribute("disabled")).toBe(
      true,
    );
  });
  it("swaps two people by hand before the start", async () => {
    setRound(roundOf(1, "published"));
    open("/mehr/tauschen");
    await press("Tom, Platz 7");
    await press("Ralf, Pause");
    await press("So spielen");
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0].body).toEqual({
      expectedRevision: 1,
      matches: [
        {
          courtId: "platz",
          teamA: ["Petra", "Ralf"],
          teamB: ["Klaus", "Ines"],
        },
      ],
    });
  });
});
