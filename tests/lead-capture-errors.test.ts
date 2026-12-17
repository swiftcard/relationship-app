import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { db, failing, fakeAdmin, resetDb } from "./helpers/fake-db";

// ── "Share your info" on a public card, when the save fails ──────────────────
// POST /api/leads answers strangers. It used to hand them the database's own
// error text (table, column and constraint names). RUN, with a failing database.

vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (f: unknown) => { if (typeof f === "function") f(); } }));
vi.mock("@/lib/supabase-admin", () => ({ getAdminSupabase: () => fakeAdmin }));
vi.mock("@/lib/rate-limit", () => ({ isRateLimited: async () => false }));
vi.mock("@/lib/request-geo", () => ({ resolveGeo: async () => ({ location: null, accuracy: null }) }));
vi.mock("@/lib/self-traffic", () => ({ isOwnerRequest: async () => false }));
vi.mock("@/lib/usage", () => ({ readUsage: async () => 0, bumpUsage: async () => {} }));
const reported = vi.fn<(where: string, e: Error) => Promise<void>>(async () => undefined);
vi.mock("@/lib/report-error", () => ({ reportError: (w: string, e: Error) => reported(w, e) }));

const { POST } = await import("@/app/api/leads/route");
const SAID = "We couldn't send your details. Please try again.";
const RAW = { code: "23502", message: 'null value in column "geo_accuracy" of relation "leads" violates not-null constraint' };

async function share(body: string) {
  const res = await POST(new NextRequest("http://localhost/api/leads", {
    method: "POST", body, headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1" },
  }));
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}
const details = JSON.stringify({ name: "Sam Ortiz", phone: "2125550134", email: "sam@example.com", card_owner: "jane" });

beforeEach(() => {
  resetDb();
  reported.mockClear();
  db.cards = [{ id: "c1", user_id: "u1", username: "jane", name: "Jane Doe" }];
  db.profiles = [{ id: "u1", username: "jane", name: "Jane Doe", plan: "pro" }];
});

describe("a visitor never sees a database error", () => {
  it("is told to try again, and the log has the real reason", async () => {
    failing.set("leads", RAW);
    const r = await share(details);
    expect(r).toEqual({ status: 500, body: { error: SAID } });
    expect(reported).toHaveBeenCalledTimes(1);
    expect(reported.mock.calls[0]).toEqual(["leads.capture.insert", new Error(`23502: ${RAW.message}`)]);
  });

  it("the same when the route itself breaks", async () => {
    const from = vi.spyOn(fakeAdmin, "from").mockImplementation(() => { throw new Error("connect ECONNREFUSED db.internal:5432"); });
    const r = await share(details);
    from.mockRestore();
    expect(r).toEqual({ status: 500, body: { error: SAID } });
    expect(reported.mock.calls.at(-1)![1].message).toContain("ECONNREFUSED");
  });

  it("junk that isn't JSON gets the same words, and alerts nobody", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await share("{not json")).toEqual({ status: 500, body: { error: SAID } });
    expect(reported).not.toHaveBeenCalled();
    quiet.mockRestore();
  });

  it("what the visitor can fix is still said in full", async () => {
    expect((await share(JSON.stringify({ name: "Sam", card_owner: "jane" }))).body.error).toBe("Name and phone are required.");
  });
});
