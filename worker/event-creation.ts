import type { Principal } from "./auth";
import { base64Url } from "./crypto";
import { nextPlayerEmoji } from "./player-emojis";

type NewEvent = {
  name: string;
  eventDate?: string;
  durationMinutes: number;
  plannedRoundCount: number | null;
  /** Creates "Platz 1" to "Platz n" together with the event. */
  courts: number;
  /** Names of the people who are already there. */
  players: string[];
};

export async function createEvent(
  db: D1Database,
  principal: Principal,
  input: NewEvent,
) {
  const eventId = crypto.randomUUID();
  const timestamp = new Date().toISOString();
  const slug = base64Url(crypto.getRandomValues(new Uint8Array(12)));
  const values = [
    eventId,
    slug,
    input.name,
    input.eventDate ?? timestamp.slice(0, 10),
    input.durationMinutes * 60,
    1,
    timestamp,
    timestamp,
    input.plannedRoundCount,
  ];
  const insert = `INSERT INTO events (id, public_slug, name, event_date,
    default_round_duration_seconds, default_court_count, created_at, updated_at,
    planned_round_count)`;
  // Selecting from the new event adds no courts when its creation was refused.
  const courts = Array.from({ length: input.courts }, (_, index) =>
    db
      .prepare(
        `INSERT INTO courts (id, event_id, name, position, active, created_at, updated_at)
        SELECT ?, id, ?, ?, 1, ?, ? FROM events WHERE id = ?`,
      )
      .bind(
        crypto.randomUUID(),
        `Platz ${index + 1}`,
        index + 1,
        timestamp,
        timestamp,
        eventId,
      ),
  );
  // One statement for everybody: D1 limits the statements of a request.
  const emojis = new Set<string>();
  const people = input.players.map((name) => {
    const emoji = nextPlayerEmoji(emojis);
    emojis.add(emoji);
    return { id: crypto.randomUUID(), name, emoji };
  });
  const players = db
    .prepare(
      `INSERT INTO players (id, event_id, display_name, emoji, created_at, updated_at)
      SELECT json_extract(person.value, '$.id'), events.id,
        json_extract(person.value, '$.name'), json_extract(person.value, '$.emoji'), ?, ?
      FROM events, json_each(?) AS person WHERE events.id = ? ORDER BY person.key`,
    )
    .bind(timestamp, timestamp, JSON.stringify(people), eventId);
  if (principal.role === "operator") {
    await db.batch([
      db
        .prepare(`${insert} VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(...values),
      ...courts,
      players,
    ]);
    return eventId;
  }

  // Both writes run in one transaction. A competing creation or a revoked/rotated
  // key makes both statements affect zero rows, so no unassigned event is left.
  const result = await db.batch([
    db
      .prepare(
        `${insert}
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? FROM organizer_keys
      WHERE id = ? AND version = ? AND revoked_at IS NULL
        AND event_id IS NULL AND used_at IS NULL`,
      )
      .bind(...values, principal.keyId, principal.keyVersion),
    db
      .prepare(
        `UPDATE organizer_keys SET event_id = ?, used_at = ?, updated_at = ?
      WHERE id = ? AND version = ? AND revoked_at IS NULL
        AND event_id IS NULL AND used_at IS NULL
        AND EXISTS (SELECT 1 FROM events WHERE id = ?)`,
      )
      .bind(
        eventId,
        timestamp,
        timestamp,
        principal.keyId,
        principal.keyVersion,
        eventId,
      ),
    ...courts,
    players,
  ]);
  return result[0].meta.changes === 1 && result[1].meta.changes === 1
    ? eventId
    : null;
}
