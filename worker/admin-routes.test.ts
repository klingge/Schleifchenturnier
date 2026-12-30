import { describe, expect, it } from "vitest";
import app, { resolveRoundDurationSeconds } from "./index";

type TestEnv = {
  DB: D1Database;
  ADMIN_PASSWORD: string;
  SESSION_SECRET: string;
  AUTH_RATE_LIMIT: RateLimit;
};

function mockDb(
  first: (sql: string) => unknown,
  run: (sql: string, bindings: unknown[]) => unknown = () => ({
    success: true,
  }),
  batch?: (statements: unknown[]) => unknown,
) {
  return {
    prepare(sql: string) {
      return {
        bind(...bindings: unknown[]) {
          return {
            first: async () => {
              if (sql.includes("SELECT id, status, planned_round_count"))
                return {
                  id: "event-1",
                  revision: 0,
                  status: "active",
                  planned_round_count: null,
                  finished_at: null,
                };
              if (sql === "SELECT event_id FROM rounds WHERE id = ?")
                return { event_id: "event-1" };
              return first(sql);
            },
            run: async () => run(sql, bindings),
          };
        },
      };
    },
    batch: async (statements: { run(): Promise<unknown> }[]) =>
      batch
        ? batch(statements)
        : Promise.all(statements.map((statement) => statement.run())),
  } as unknown as D1Database;
}

async function authenticated(env: TestEnv) {
  const response = await app.request(
    "/api/auth/login",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: env.ADMIN_PASSWORD }),
    },
    env,
  );
  const body = await response.json<{ csrf: string }>();
  return {
    cookie: response.headers.get("set-cookie")?.split(";")[0] ?? "",
    csrf: body.csrf,
  };
}

async function adminRequest(
  env: TestEnv,
  path: string,
  method: string,
  body?: unknown,
) {
  const auth = await authenticated(env);
  return app.request(
    `/api${path}`,
    {
      method,
      headers: {
        cookie: auth.cookie,
        "content-type": "application/json",
        "x-csrf-token": auth.csrf,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    env,
  );
}

const baseEnv = {
  ADMIN_PASSWORD: "test-password",
  SESSION_SECRET: "test-session-secret-with-enough-entropy",
  AUTH_RATE_LIMIT: { limit: async () => ({ success: true }) },
};

describe("admin configuration routes", () => {
  it("rejects an altered session cookie", async () => {
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb(() => null),
    };
    const auth = await authenticated(env);
    const response = await app.request(
      "/api/admin/events",
      { headers: { cookie: `${auth.cookie}altered` } },
      env,
    );

    expect(response.status).toBe(401);
  });

  it("requires a CSRF token for authenticated mutations", async () => {
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb(() => null),
    };
    const auth = await authenticated(env);
    const response = await app.request(
      "/api/admin/events/event-1",
      {
        method: "PATCH",
        headers: {
          cookie: auth.cookie,
          "content-type": "application/json",
        },
        body: JSON.stringify({ durationMinutes: 20 }),
      },
      env,
    );

    expect(response.status).toBe(403);
  });

  it("uses the persisted duration when generating without an override", () => {
    expect(resolveRoundDurationSeconds(undefined, 1200)).toBe(1200);
    expect(resolveRoundDurationSeconds(25, 1200)).toBe(1500);
  });

  it("persists the default round duration in seconds", async () => {
    let savedDuration: unknown;
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb(
        () => null,
        (sql, bindings) => {
          if (sql.includes("default_round_duration_seconds"))
            savedDuration = bindings[3];
          return { success: true };
        },
      ),
    };

    const response = await adminRequest(env, "/admin/events/event-1", "PATCH", {
      durationMinutes: 25,
    });

    expect(response.status).toBe(200);
    expect(savedDuration).toBe(1500);
  });

  it("rejects adding a player while a round is open", async () => {
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb((sql) =>
        sql.includes("SELECT state") ? { state: "running" } : null,
      ),
    };

    const response = await adminRequest(
      env,
      "/admin/events/event-1/players",
      "POST",
      { name: "Kim" },
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      code: "round_locked",
    });
  });

  it("rejects adding a court while a round is open", async () => {
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb((sql) => {
        if (sql.includes("SELECT id FROM events")) return { id: "event-1" };
        if (sql.includes("SELECT state")) return { state: "published" };
        return null;
      }),
    };

    const response = await adminRequest(
      env,
      "/admin/events/event-1/courts",
      "POST",
      { name: "Platz 4" },
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      code: "round_locked",
    });
  });

  it("rejects changing a court while a round is open", async () => {
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb((sql) => {
        if (sql.includes("SELECT id, event_id FROM courts"))
          return { id: "court-1", event_id: "event-1" };
        if (sql.includes("SELECT state")) return { state: "results" };
        return null;
      }),
    };

    const response = await adminRequest(env, "/admin/courts/court-1", "PATCH", {
      active: false,
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      code: "round_locked",
    });
  });

  it("disables court deletion", async () => {
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb(() => null),
    };

    const response = await adminRequest(env, "/admin/courts/court-1", "DELETE");

    expect(response.status).toBe(405);
    await expect(response.json()).resolves.toMatchObject({
      code: "court_deletion_disabled",
    });
  });

  it("allows correcting a completed match during a later round", async () => {
    let updated = false;
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb(
        (sql) =>
          sql.includes("SELECT rounds.state") ? { state: "completed" } : null,
        (sql) => {
          if (sql.includes("UPDATE matches SET")) updated = true;
          return { success: true };
        },
      ),
    };

    const response = await adminRequest(
      env,
      "/admin/matches/match-1/result",
      "PUT",
      { winner: "teamA" },
    );

    expect(response.status).toBe(200);
    expect(updated).toBe(true);
  });

  it.each(["running", "paused", "results"])(
    "allows saving results while a round is %s",
    async (state) => {
      let updated = false;
      const env: TestEnv = {
        ...baseEnv,
        DB: mockDb(
          (sql) => (sql.includes("SELECT rounds.state") ? { state } : null),
          (sql) => {
            if (sql.includes("UPDATE matches SET")) updated = true;
            return { success: true };
          },
        ),
      };

      const response = await adminRequest(
        env,
        "/admin/matches/match-1/result",
        "PUT",
        { winner: "teamA" },
      );

      expect(response.status).toBe(200);
      expect(updated).toBe(true);
    },
  );

  it.each([
    {},
    { winner: null },
    { winner: "teamC" },
    { teamAGames: 6, teamBGames: 4 },
  ])("rejects a result without a valid winner: %o", async (body) => {
    let updated = false;
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb(
        () => ({ state: "running" }),
        () => {
          updated = true;
          return { success: true };
        },
      ),
    };
    const response = await adminRequest(
      env,
      "/admin/matches/match-1/result",
      "PUT",
      body,
    );
    expect(response.status).toBe(400);
    expect(updated).toBe(false);
  });

  it("rejects saving results while a round is only published", async () => {
    let updated = false;
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb(
        (sql) =>
          sql.includes("SELECT rounds.state") ? { state: "published" } : null,
        (sql) => {
          if (sql.includes("UPDATE matches SET")) updated = true;
          return { success: true };
        },
      ),
    };

    const response = await adminRequest(
      env,
      "/admin/matches/match-1/result",
      "PUT",
      { winner: "teamA" },
    );

    expect(response.status).toBe(409);
    expect(updated).toBe(false);
  });

  it.each(["running", "paused", "results"])(
    "completes a fully scored round while it is %s",
    async (state) => {
      let batched = false;
      const env: TestEnv = {
        ...baseEnv,
        DB: mockDb(
          (sql) => {
            if (sql.includes("SELECT state")) return { state };
            if (sql.includes("SELECT COUNT(*)")) return { count: 0 };
            return null;
          },
          undefined,
          () => {
            batched = true;
            return [];
          },
        ),
      };

      const response = await adminRequest(
        env,
        "/admin/rounds/round-1/complete",
        "POST",
        { allowMissing: false },
      );

      expect(response.status).toBe(200);
      expect(batched).toBe(true);
    },
  );

  it("keeps a running round open while results are missing", async () => {
    let batched = false;
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb(
        (sql) => {
          if (sql.includes("SELECT state")) return { state: "running" };
          if (sql.includes("SELECT COUNT(*)")) return { count: 1 };
          return null;
        },
        undefined,
        () => {
          batched = true;
          return [];
        },
      ),
    };

    const response = await adminRequest(
      env,
      "/admin/rounds/round-1/complete",
      "POST",
      { allowMissing: true },
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: "missing_results",
      count: 1,
    });
    expect(batched).toBe(false);
  });

  it("rejects completing a round that is only published", async () => {
    let batched = false;
    const env: TestEnv = {
      ...baseEnv,
      DB: mockDb(
        (sql) => (sql.includes("SELECT state") ? { state: "published" } : null),
        undefined,
        () => {
          batched = true;
          return [];
        },
      ),
    };

    const response = await adminRequest(
      env,
      "/admin/rounds/round-1/complete",
      "POST",
      { allowMissing: false },
    );

    expect(response.status).toBe(409);
    expect(batched).toBe(false);
  });
});
