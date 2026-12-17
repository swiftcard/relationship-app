import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { db, fakeAdmin, resetDb } from "./helpers/fake-db";

// ── Saving a contact, RUN: PATCH /api/leads/[id] ─────────────────────────────

vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: () => {} }));
vi.mock("@/lib/supabase-admin", () => ({ getAdminSupabase: () => fakeAdmin }));
vi.mock("@/lib/supabase-server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) } }) }));
vi.mock("@/lib/crm-sync", () => ({ syncLeadToAllCrms: async () => {} }));

const { PATCH } = await import("@/app/api/leads/[id]/route");

async function save(body: Record<string, unknown>, id = "lead-1") {
  const res = await PATCH(
    new NextRequest(`http://localhost/api/leads/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    { params: Promise.resolve({ id }) },
  );
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}
const lead = () => db.leads[0];
const tags = () => lead().tags as string[];

beforeEach(() => {
  resetDb();
  db.profiles = [{ id: "u1", username: "jane", plan: "pro" }];
  db.cards = [{ user_id: "u1", username: "jane" }];
  db.leads = [{ id: "lead-1", card_owner: "jane", name: "Sam", phone: "2125550134", tags: ["sms-ok", "flow-replied-email", "flow-replied-sms"], follow_up_sequence: null }];
});

describe('only switching a channel back on lifts "Paused: they replied"', () => {
  it("email on resumes email and leaves the texts paused", async () => {
    expect((await save({ tags: [], resume_email: true })).status).toBe(200);
    expect(tags()).toEqual(["sms-ok", "flow-replied-sms"]);
  });

  it("text on resumes texts and leaves the emails paused", async () => {
    await save({ tags: [], sms_consent: true });
    expect(tags().sort()).toEqual(["flow-replied-email", "sms-ok"]);
  });

  it("a page opened before they replied cannot lift it by saving its old tags", async () => {
    // Opening a contact saves its tags without "unread": the first thing an
    // owner does after "Sam replied" buzzes.
    await save({ tags: ["sms-ok", "vip"] });
    expect(tags()).toEqual(["sms-ok", "flow-replied-email", "flow-replied-sms", "vip"]);
  });

  it("nothing but a plain true counts", async () => {
    await save({ tags: [], resume_email: "yes", sms_consent: "yes" });
    expect(tags()).toContain("flow-replied-email");
    expect(tags()).toContain("flow-replied-sms");
  });

  it("another account's contact is untouched", async () => {
    db.leads[0].card_owner = "bob";
    await save({ tags: [], resume_email: true, sms_consent: true });
    expect(tags()).toEqual(["sms-ok", "flow-replied-email", "flow-replied-sms"]);
  });
});
