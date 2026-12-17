import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { db, failing, fakeAdmin, resetDb } from "./helpers/fake-db";

// ── Saving a contact, RUN: PATCH /api/leads/[id] ─────────────────────────────

vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (f: unknown) => { if (typeof f === "function") f(); } }));
const reported = vi.fn<(where: string, e: Error) => Promise<void>>(async () => undefined);
vi.mock("@/lib/report-error", () => ({ reportError: (w: string, e: Error) => reported(w, e) }));
vi.mock("@/lib/supabase-admin", () => ({ getAdminSupabase: () => fakeAdmin }));
vi.mock("@/lib/supabase-server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) } }) }));
vi.mock("@/lib/crm-sync", () => ({ syncLeadToAllCrms: async () => {} }));

const { PATCH, DELETE } = await import("@/app/api/leads/[id]/route");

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
  reported.mockClear();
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

describe("the sequence is checked by the server", () => {
  const A = "2026-12-01T12:00:00.000Z";
  const step = (day: number, o: Record<string, unknown> = {}) => ({ day, message: `day ${day}`, channel: "email", sent_at: null, anchor: A, ...o });

  it("an old tab saving its copy keeps the sender's mark, and is told what is stored", async () => {
    lead().follow_up_sequence = [step(1, { sent_at: "2026-12-02T18:00:00Z" }), step(14)];
    const r = await save({ follow_up_sequence: [step(1), step(14)] });
    expect(r.status).toBe(200);
    expect(lead().follow_up_sequence).toEqual([step(1, { sent_at: "2026-12-02T18:00:00Z" }), step(14)]);
    expect(r.body.follow_up_sequence).toEqual(lead().follow_up_sequence);
  });

  it("refuses a bad one with words for the person, and stores nothing from that save", async () => {
    lead().follow_up_sequence = [step(1)];
    const r = await save({ name: "New name", follow_up_sequence: [step(1, { message: "x".repeat(6001) })] });
    expect(r.status).toBe(400);
    expect(r.body.message).toBe("Keep each email under 6,000 characters.");
    expect(lead()).toMatchObject({ name: "Sam", follow_up_sequence: [step(1)] });
  });

  it("stores nothing when the saved copy can't be read", async () => {
    lead().follow_up_sequence = [step(1, { sent_at: "2026-12-02T18:00:00Z" })];
    failing.set("leads", { code: "57014", message: "canceling statement due to statement timeout" });
    const r = await save({ follow_up_sequence: [step(1)] });
    expect(r.status).toBe(500);
    expect((lead().follow_up_sequence as { sent_at: string }[])[0].sent_at).toBe("2026-12-02T18:00:00Z");
  });

  it("still refuses texts without Pro", async () => {
    db.profiles[0].plan = "free";
    expect((await save({ follow_up_sequence: [step(1, { channel: "sms" })] })).status).toBe(402);
  });

  it("an ordinary edit answers as it always did", async () => {
    expect((await save({ name: "Sam O" })).body).toEqual({ success: true });
  });
});

describe("a database error stays on the server", () => {
  const RAW = { code: "23514", message: 'new row for relation "leads" violates check constraint "leads_status_check"' };
  const leaked = (body: unknown) => /relation|constraint|leads|23514/i.test(JSON.stringify(body));

  it("a save that fails says so plainly, and the log has the real reason", async () => {
    failing.set("leads", RAW);
    const r = await save({ notes: "Met at the expo" });
    expect(r.status).toBe(500);
    expect(r.body.message).toBe("We couldn't save that. Please try again.");
    expect(leaked(r.body)).toBe(false);
    expect(reported).toHaveBeenCalledTimes(1);
    expect(reported.mock.calls[0][0]).toBe("leads.edit");
    expect(reported.mock.calls[0][1].message).toBe(`23514: ${RAW.message}`);
  });

  it("so does a follow-up that fails", async () => {
    failing.set("leads", RAW);
    const r = await save({ follow_up_sequence: [] });
    expect(r.status).toBe(500);
    expect(leaked(r.body)).toBe(false);
    expect(reported.mock.calls[0][0]).toBe("leads.edit.read-sequence");
  });

  it("and a delete that fails", async () => {
    failing.set("leads", RAW);
    const res = await DELETE(new NextRequest("http://localhost/api/leads/lead-1", { method: "DELETE" }), { params: Promise.resolve({ id: "lead-1" }) });
    const body = (await res.json()) as Record<string, unknown>;
    expect(res.status).toBe(500);
    expect(body.message).toBe("We couldn't delete that contact. Please try again.");
    expect(leaked(body)).toBe(false);
    expect(reported.mock.calls[0][0]).toBe("leads.delete");
  });
});
