import { SELF } from "cloudflare:test";
import { beforeAll, describe, expect, test } from "vitest";
import type { EventData } from "../../src/domain/tournament";

let headers: Record<string, string>;
beforeAll(async () => {
  const response = await SELF.fetch("https://example.test/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: "integration-test-passwort" }),
  });
  const { csrf } = await response.json<{ csrf: string }>();
  headers = {
    "content-type": "application/json",
    "x-csrf-token": csrf,
    cookie: response.headers.get("set-cookie")!.split(";", 1)[0],
  };
});

async function send<T>(path: string, body: object, method = "POST") {
  const response = await SELF.fetch(`https://example.test/api/admin${path}`, {
    method,
    headers,
    body: JSON.stringify(body),
  });
  expect(response.status, await response.clone().text()).toBeLessThan(300);
  return response.json<T>();
}

async function tournament(
  players: number,
  courts: number,
  plannedRoundCount: number | null,
) {
  const created = await send<EventData>("/events", {
    name: "Gleiche Pausen",
    durationMinutes: 20,
    plannedRoundCount,
  });
  const id = created.event.id;
  for (let index = 1; index <= courts; index += 1)
    await send(`/events/${id}/courts`, { name: `Platz ${index}` });
  for (let index = 1; index <= players; index += 1)
    await send(`/events/${id}/players`, { name: `Person ${index}` });
  return id;
}

const draw = (id: string) => send<EventData>(`/events/${id}/generate`, {});

async function play(data: EventData) {
  const round = data.currentRound!;
  await send(`/rounds/${round.id}/action`, { action: "start" });
  for (const match of round.matches)
    await send(
      `/matches/${match.id}/result`,
      { teamAGames: 6, teamBGames: 3 },
      "PUT",
    );
  await send(`/rounds/${round.id}/complete`, {});
}

describe("gleich viele Spiele für alle mit D1", () => {
  test("keeps sit-outs equal when every round is drawn repeatedly", async () => {
    const id = await tournament(5, 1, null);
    let data!: EventData;
    for (let round = 1; round <= 5; round += 1) {
      for (let attempt = 0; attempt < 4; attempt += 1) data = await draw(id);
      await play(data);
    }
    expect(data.leaderboard.map((player) => player.sitOuts)).toEqual(
      Array(5).fill(1),
    );
  });

  test("leaves a court free when a fixed round count needs it", async () => {
    const id = await tournament(9, 2, 5);
    const used: number[] = [];
    let data!: EventData;
    for (let round = 1; round <= 5; round += 1) {
      data = await draw(id);
      used.push(data.currentRound!.matches.length);
      await play(data);
    }
    expect(used).toEqual([2, 2, 2, 2, 1]);
    expect(data.leaderboard.map((player) => player.sitOuts)).toEqual(
      Array(9).fill(1),
    );
  });

  test("lets a latecomer play instead of sitting out first", async () => {
    const id = await tournament(6, 1, null);
    for (let round = 1; round <= 3; round += 1) await play(await draw(id));
    const joined = await send<EventData>(`/events/${id}/players`, {
      name: "Nachzügler",
    });
    const latecomer = joined.players.find(
      (player) => player.display_name === "Nachzügler",
    )!;
    const data = await draw(id);
    expect(data.currentRound!.sitting_out_player_ids).not.toContain(
      latecomer.id,
    );
  });
});
