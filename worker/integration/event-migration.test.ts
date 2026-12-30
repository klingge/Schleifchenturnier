import { applyD1Migrations, env } from "cloudflare:test";
import { expect, test } from "vitest";
import { loadEvent } from "../event-data";

test("upgrades existing events without changing their planning, status or history", async () => {
  const migrationIndex = env.TEST_MIGRATIONS.findIndex(
    (m) => m.name === "0003_event_completion.sql",
  );
  expect(migrationIndex).toBeGreaterThan(0);
  await applyD1Migrations(
    env.MIGRATION_DB,
    env.TEST_MIGRATIONS.slice(0, migrationIndex),
  );
  await env.MIGRATION_DB.batch([
    env.MIGRATION_DB.prepare(`INSERT INTO events
      (id, public_slug, name, event_date, default_round_duration_seconds, default_court_count, status, created_at, updated_at)
      VALUES ('legacy', 'legacy', 'Bestehendes Turnier', '2026-08-01', 1200, 1, 'archived', '2026-08-01', '2026-08-01')`),
    env.MIGRATION_DB.prepare(`INSERT INTO rounds
      (id, event_id, round_number, state, court_count, duration_seconds, published_at, matchmaking_seed)
      VALUES ('legacy-round', 'legacy', 1, 'completed', 1, 1200, '2026-08-01', 42)`),
    env.MIGRATION_DB.prepare(`INSERT INTO courts
      (id, event_id, name, position, active, created_at, updated_at)
      VALUES ('legacy-court', 'legacy', 'Alter Platz', 1, 0, '2026-08-01', '2026-08-01')`),
  ]);
  await applyD1Migrations(
    env.MIGRATION_DB,
    env.TEST_MIGRATIONS.slice(migrationIndex),
  );
  expect(
    await env.MIGRATION_DB.prepare(
      "SELECT * FROM events WHERE id = 'legacy'",
    ).first(),
  ).toMatchObject({
    name: "Bestehendes Turnier",
    status: "archived",
    planned_round_count: null,
    finished_at: null,
    revision: 0,
    last_court_skin: "green",
  });
  expect(
    await env.MIGRATION_DB.prepare(
      "SELECT * FROM courts WHERE id = 'legacy-court'",
    ).first(),
  ).toMatchObject({
    name: "Alter Platz",
    position: 1,
    active: 0,
    skin: "green",
  });
  expect(
    await env.MIGRATION_DB.prepare(
      "SELECT * FROM rounds WHERE id = 'legacy-round'",
    ).first(),
  ).toMatchObject({
    state: "completed",
    round_number: 1,
    matchmaking_seed: 42,
  });
});

test("derives winners from archived scores without changing the scores", async () => {
  const db = env.WINNER_MIGRATION_DB;
  const index = env.TEST_MIGRATIONS.findIndex(
    (m) => m.name === "0006_match_winner.sql",
  );
  expect(index).toBeGreaterThan(0);
  await applyD1Migrations(db, env.TEST_MIGRATIONS.slice(0, index));
  const cases = [
    { a: 6, b: 3, type: "played", winner: "teamA" },
    { a: 4, b: 6, type: "played", winner: "teamB" },
    { a: 5, b: 5, type: "played", winner: null },
    { a: null, b: null, type: "pending", winner: null },
    { a: 6, b: 0, type: "missing", winner: null },
  ];
  await db.batch([
    db.prepare(`INSERT INTO events
      (id, public_slug, name, event_date, default_round_duration_seconds, default_court_count, created_at, updated_at)
      VALUES ('e', 'e', 'Alt', '2026-08-01', 1200, 5, '2026-08-01', '2026-08-01')`),
    db.prepare(`INSERT INTO rounds
      (id, event_id, round_number, state, court_count, duration_seconds, published_at, matchmaking_seed)
      VALUES ('r', 'e', 1, 'completed', 5, 1200, '2026-08-01', 1)`),
    ...["p1", "p2", "p3", "p4"].map((id) =>
      db
        .prepare(
          `INSERT INTO players (id, event_id, display_name, emoji, created_at, updated_at)
           VALUES (?, 'e', ?, ?, '2026-08-01', '2026-08-01')`,
        )
        .bind(id, id, id),
    ),
    ...cases.map(({ a, b, type }, i) =>
      db
        .prepare(
          `INSERT INTO matches (id, round_id, court_number, team_a_player_1_id, team_a_player_2_id,
             team_b_player_1_id, team_b_player_2_id, team_a_games, team_b_games, result_type)
           VALUES (?, 'r', ?, 'p1', 'p2', 'p3', 'p4', ?, ?, ?)`,
        )
        .bind(`m${i}`, i + 1, a, b, type),
    ),
  ]);
  await applyD1Migrations(db, env.TEST_MIGRATIONS.slice(index));
  const { results } = await db
    .prepare(
      "SELECT team_a_games AS a, team_b_games AS b, result_type AS type, winner FROM matches ORDER BY court_number",
    )
    .all();
  expect(results).toEqual(cases);

  const event = await loadEvent(db, "e");
  expect(
    event!.leaderboard.map(({ id, wins, rank }) => ({ id, wins, rank })),
  ).toEqual(["p1", "p2", "p3", "p4"].map((id) => ({ id, wins: 1, rank: 1 })));
  expect(JSON.stringify(event)).not.toContain("_games");
});
