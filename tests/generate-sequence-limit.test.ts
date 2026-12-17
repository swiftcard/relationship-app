import { it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { db, fakeAdmin, resetDb } from "./helpers/fake-db";

// ── Drafting a follow-up is limited, RUN ─────────────────────────────────────
// One press of a cadence is up to five AI calls on our bill, and this was the
// one AI route with no limit. The real limiter, in memory.

let user = "";
const ai = vi.fn<() => Promise<string>>(async () => JSON.stringify({ subject: "Hi", message: "Great to meet you" }));
vi.mock("@/lib/supabase-admin", () => ({ getAdminSupabase: () => fakeAdmin }));
vi.mock("@/lib/supabase-server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: user } } }) } }) }));
vi.mock("@/lib/ai-consent-server", () => ({ aiConsentBlock: async () => null }));
vi.mock("@/lib/ai", () => ({ aiComplete: () => ai() }));

const { POST } = await import("@/app/api/leads/[id]/generate-sequence/route");
const draft = (as: string) => {
  user = as;
  return POST(new NextRequest("http://localhost/api/leads/l1/generate-sequence", { method: "POST", body: JSON.stringify({ presetKey: "light", channel: "email" }) }),
    { params: Promise.resolve({ id: "l1" }) });
};

beforeEach(() => {
  resetDb();
  ai.mockClear();
  for (const id of ["gen-1", "gen-2"]) {
    (db.profiles ??= []).push({ id, username: id, plan: "pro", name: "Jane Doe" });
    (db.cards ??= []).push({ user_id: id, username: id });
  }
});

it("twenty in ten minutes, then a plain sentence and no AI call; other accounts carry on", async () => {
  db.leads = [{ id: "l1", name: "Sam", card_owner: "gen-1", tags: [] }];
  for (let i = 0; i < 20; i++) expect((await draft("gen-1")).status, `draft ${i + 1}`).toBe(200);
  const spent = ai.mock.calls.length;
  expect(spent).toBe(40);

  const refused = await draft("gen-1");
  expect(refused.status).toBe(429);
  expect((await refused.json()).message).toMatch(/Wait a few minutes/);
  expect(ai).toHaveBeenCalledTimes(spent);

  db.leads[0].card_owner = "gen-2";
  expect((await draft("gen-2")).status).toBe(200);
});
