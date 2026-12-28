import { describe, it, expect, vi, afterEach } from "vitest";
import { apiFetch } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("apiFetch bounded retries", () => {
  it("retries GET on 503 up to 2 times and succeeds", async () => {
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls += 1;
        if (calls < 3) {
          return new Response(JSON.stringify({ error: "Busy" }), {
            status: 503,
            headers: { "Retry-After": "0" },
          });
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      })
    );

    const res = await apiFetch<{ ok: boolean }>("/api/health", { baseDelayMs: 1 });
    expect(res.ok).toBe(true);
    expect(calls).toBe(3);
  });

  it("never auto-retries non-idempotent POST by default", async () => {
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls += 1;
        return new Response(JSON.stringify({ error: "Server error" }), { status: 503 });
      })
    );

    await expect(
      apiFetch("/api/workouts/w1/sets", { method: "POST", body: JSON.stringify({}), baseDelayMs: 1 })
    ).rejects.toThrow();
    expect(calls).toBe(1);
  });

  it("retries POST when explicitly marked idempotent: true", async () => {
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls += 1;
        if (calls === 1) {
          return new Response(JSON.stringify({ error: "Retry" }), {
            status: 502,
            headers: { "Retry-After": "0" },
          });
        }
        return new Response(JSON.stringify({ saved: true }), { status: 200 });
      })
    );

    const res = await apiFetch<{ saved: boolean }>("/api/workouts/w1/sets", {
      method: "POST",
      idempotent: true,
      baseDelayMs: 1,
      body: JSON.stringify({ clientEventId: "abc" }),
    });
    expect(res.saved).toBe(true);
    expect(calls).toBe(2);
  });
});
