import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, clearCsrfToken, onUnauthorized, setCsrfToken } from "./api";

const fetchMock = vi.fn<typeof fetch>();
const unsubscribe: Array<() => void> = [];

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  clearCsrfToken();
});

afterEach(() => {
  unsubscribe.splice(0).forEach((remove) => remove());
  vi.unstubAllGlobals();
  clearCsrfToken();
});

describe("API responses and confirmed session revocation", () => {
  it("retains structured errors and uses a new CSRF token on later mutations", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ csrf: "session-token" }))
      .mockResolvedValueOnce(
        Response.json(
          { error: "Der Name fehlt.", field: "name" },
          { status: 400 },
        ),
      );
    await api("/auth/login", { method: "POST", body: "{}" });
    await expect(
      api("/admin/keys", { method: "POST", body: "{}" }),
    ).rejects.toMatchObject({
      message: "Der Name fehlt.",
      status: 400,
      data: { error: "Der Name fehlt.", field: "name" },
    });
    expect(
      new Headers(fetchMock.mock.calls[1][1]?.headers).get("x-csrf-token"),
    ).toBe("session-token");
  });

  it.each<[string, string | null, number]>([
    ["plain text", "Error: internal error", 500],
    ["empty error", null, 502],
    ["null error", "null", 500],
    ["empty error message", '{"error":""}', 500],
    ["invalid JSON", "{broken", 503],
    ["empty success", null, 200],
    ["invalid success", "<html>Unavailable</html>", 200],
  ])(
    "explains %s without losing the HTTP status or the session",
    async (_name, body, status) => {
      const revoked = vi.fn();
      unsubscribe.push(onUnauthorized(revoked));
      setCsrfToken("confirmed-token");
      fetchMock.mockResolvedValueOnce(new Response(body, { status }));
      await expect(api("/admin/keys")).rejects.toMatchObject({
        message: expect.stringMatching(/Serverantwort|Anfrage/),
        status,
      });
      expect(revoked).not.toHaveBeenCalled();
      fetchMock.mockResolvedValueOnce(Response.json({ ok: true }));
      await api("/admin/keys/id/revoke", { method: "POST", body: "{}" });
      expect(
        new Headers(fetchMock.mock.lastCall?.[1]?.headers).get("x-csrf-token"),
      ).toBe("confirmed-token");
    },
  );

  it("explains a lost connection without logging out or retrying the mutation", async () => {
    const revoked = vi.fn();
    unsubscribe.push(onUnauthorized(revoked));
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(
      api("/admin/keys/id/revoke", { method: "POST", body: "{}" }),
    ).rejects.toThrow(/Verbindung/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(revoked).not.toHaveBeenCalled();
  });

  it.each([
    null,
    "Access denied",
    "{invalid",
    '{"error":"Sitzung abgelaufen"}',
  ])("revokes an admin session on HTTP 401 even with body %s", async (body) => {
    const revoked = vi.fn();
    unsubscribe.push(onUnauthorized(revoked));
    setCsrfToken("old-token");
    fetchMock.mockResolvedValueOnce(new Response(body, { status: 401 }));
    await expect(api("/admin/keys")).rejects.toMatchObject({ status: 401 });
    expect(revoked).toHaveBeenCalledTimes(1);
    fetchMock.mockResolvedValueOnce(Response.json({ ok: true }));
    await api("/auth/key-login", { method: "POST", body: "{}" });
    expect(
      new Headers(fetchMock.mock.lastCall?.[1]?.headers).has("x-csrf-token"),
    ).toBe(false);
  });

  it("does not turn a rejected login or public response into an admin logout", async () => {
    const revoked = vi.fn();
    unsubscribe.push(onUnauthorized(revoked));
    fetchMock
      .mockResolvedValueOnce(new Response("Access denied", { status: 401 }))
      .mockResolvedValueOnce(new Response("Not found", { status: 404 }));
    await expect(
      api("/auth/key-login", { method: "POST", body: "{}" }),
    ).rejects.toMatchObject({ status: 401 });
    await expect(api("/public/events/missing")).rejects.toMatchObject({
      status: 404,
    });
    expect(revoked).not.toHaveBeenCalled();
  });
});
