import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { beforeNextUpdate, db, failing, fakeAdmin, resetDb } from "./helpers/fake-db";

// ── What happens when a contact texts back ───────────────────────────────────
//
// The route is RUN here, against a small in-memory Supabase, because the bug
// this pins was invisible to a source scan: "yes" sat in the START keyword
// list, so a contact who answered "Want to grab coffee?" with "Yes" was treated
// as opting in. The reply was never saved and the owner was never told.

vi.mock("@/lib/supabase-admin", () => ({ getAdminSupabase: () => fakeAdmin }));
const push = vi.fn<(...a: unknown[]) => Promise<void>>(async () => undefined);
vi.mock("@/lib/push", () => ({ sendPushToUser: (...a: unknown[]) => push(...a) }));
const bell = vi.fn<(...a: unknown[]) => Promise<string>>(async () => "written");
vi.mock("@/lib/notify", () => ({ writeNotification: (...a: unknown[]) => bell(...a) }));
const reported = vi.fn<(...a: unknown[]) => Promise<void>>(async () => undefined);
vi.mock("@/lib/report-error", () => ({ reportError: (...a: unknown[]) => reported(...a) }));

process.env.TWILIO_SKIP_VALIDATION = "true";
const { POST } = await import("@/app/api/twilio/inbound/route");

const PHONE = "+12125550134";
let sid = 0;
async function text(body: string, from = PHONE, messageSid = `SM${++sid}`) {
  const res = await POST(new NextRequest("http://localhost/api/twilio/inbound", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ From: from, Body: body, MessageSid: messageSid }).toString(),
  }));
  return { status: res.status, body: await res.text() };
}
const thread = () => (db.lead_messages ?? []).filter((m) => m.direction === "in");
const optOuts = () => db.message_opt_outs ?? [];

beforeEach(() => {
  resetDb();
  push.mockClear();
  bell.mockClear();
  reported.mockClear();
  db.cards = [{ user_id: "u1", username: "jane" }];
  db.profiles = [{ id: "u1", username: "jane", plan: "pro" }];
  db.leads = [{ id: "lead-1", card_owner: "jane", name: "Sam Ortiz", phone: "(212) 555-0134", tags: ["sms-ok"], follow_up_sequence: null }];
  db.message_opt_outs = [];
});

describe('a contact who answers "Yes"', () => {
  it.each(["Yes", "yes", " YES "])("saves %j and tells the owner, like any other reply", async (word) => {
    const r = await text(word);
    expect(r.status).toBe(200);
    expect(thread()).toHaveLength(1);
    expect(thread()[0]).toMatchObject({ lead_id: "lead-1", card_owner: "jane", body: word.trim(), status: "received" });
    expect(bell).toHaveBeenCalledTimes(1);
    expect(bell.mock.calls[0][0]).toMatchObject({ user_id: "u1", type: "lead_reply", lead_id: "lead-1", title: "Sam Ortiz replied", body: word.trim() });
    expect(push).toHaveBeenCalledTimes(1);
  });

  it("opts the number back in when it HAD opted out, and is not announced as a reply", async () => {
    db.message_opt_outs = [{ id: "o1", channel: "sms", contact: "2125550134" }];
    await text("Yes");
    expect(optOuts()).toHaveLength(0);
    expect(thread()).toHaveLength(0);
    expect(bell).not.toHaveBeenCalled();
  });

  it("lifts only the text opt-out of that one number", async () => {
    db.message_opt_outs = [
      { id: "o1", channel: "sms", contact: "2125550134" },
      { id: "o2", channel: "sms", contact: "2125550199" },
      { id: "o3", channel: "email", contact: "sam@example.com" },
    ];
    await text("Yes");
    expect(optOuts().map((o) => o.id)).toEqual(["o2", "o3"]);
  });

  it("when the opt-out check fails, the reply is kept and the opt-out stands", async () => {
    db.message_opt_outs = [{ id: "o1", channel: "sms", contact: "2125550134" }];
    failing.set("message_opt_outs", { code: "57014", message: "statement timeout" });
    await text("Yes");
    expect(optOuts()).toHaveLength(1);
    expect(thread()).toHaveLength(1);
    expect(bell).toHaveBeenCalledTimes(1);
  });
});

describe("the carrier keywords still work as before", () => {
  it.each(["START", "Unstop"])("%s lifts an opt-out and is never a reply", async (word) => {
    db.message_opt_outs = [{ id: "o1", channel: "sms", contact: "2125550134" }];
    await text(word);
    expect(optOuts()).toHaveLength(0);
    expect(thread()).toHaveLength(0);
    // …nor when there was nothing to lift.
    await text(word);
    expect(thread()).toHaveLength(0);
    expect(bell).not.toHaveBeenCalled();
  });

  it("STOP records the opt-out and is never a reply", async () => {
    await text("STOP");
    expect(optOuts()).toMatchObject([{ channel: "sms", contact: "2125550134" }]);
    expect(thread()).toHaveLength(0);
    expect(bell).not.toHaveBeenCalled();
  });

  it("HELP answers with the program details", async () => {
    expect((await text("help")).body).toContain("Reply STOP to opt out");
    expect(thread()).toHaveLength(0);
  });
});

// ── "Paused: they replied" ───────────────────────────────────────────────────
describe("a text reply pauses the follow-ups still to come", () => {
  const step = (day: number, channel: string | undefined, sent = false) =>
    ({ day, message: "hi", ...(channel ? { channel } : {}), sent_at: sent ? "2026-12-01T18:00:00Z" : null });
  const lead = () => db.leads[0];
  const tags = () => lead().tags as string[];

  it("pauses both channels, keeps permission to text, and changes nothing else", async () => {
    lead().tags = ["VIP, \"NYC\"", "sms-ok"];
    lead().follow_up_sequence = [step(1, "sms", true), step(14, "sms"), step(28, "email")];
    const before = structuredClone(lead().follow_up_sequence);
    await text("Sounds good, call me Friday");
    expect(tags()).toEqual(["VIP, \"NYC\"", "sms-ok", "flow-replied-email", "flow-replied-sms"]);
    expect(lead().follow_up_sequence).toEqual(before);
    expect(bell).toHaveBeenCalledTimes(1);
    expect(reported).not.toHaveBeenCalled();
  });

  it('a "Yes" pauses too', async () => {
    lead().follow_up_sequence = [step(14, "sms")];
    await text("Yes");
    expect(tags()).toEqual(["sms-ok", "flow-replied-sms"]);
  });

  it.each([
    ["nothing is set up", null],
    ["everything already went out", [step(1, "sms", true), step(1, "email", true)]],
  ])("leaves the contact alone when %s", async (_why, seq) => {
    lead().follow_up_sequence = seq;
    await text("Thanks!");
    expect(tags()).toEqual(["sms-ok"]);
  });

  it("leaves a channel the owner switched off as the owner's own Off", async () => {
    lead().tags = ["sms-ok", "email-paused"];
    lead().follow_up_sequence = [step(14, "sms"), step(14, "email")];
    await text("Hi");
    expect(tags()).toEqual(["sms-ok", "email-paused", "flow-replied-sms"]);
  });

  it("works on a contact with no tags at all", async () => {
    lead().tags = null;
    lead().follow_up_sequence = [step(14, "email")];
    await text("Hi");
    expect(tags()).toEqual(["flow-replied-email"]);
  });

  it("stops a legacy step that names no channel", async () => {
    lead().follow_up_sequence = [step(14, undefined)];
    await text("Hi");
    expect(tags()).toEqual(["sms-ok", "flow-replied-email", "flow-replied-sms"]);
  });

  it.each(["STOP", "START", "HELP"])("%s is not a reply and pauses nothing", async (word) => {
    lead().follow_up_sequence = [step(14, "email")];
    await text(word);
    expect(tags()).toEqual(["sms-ok"]);
  });

  it("keeps a label the owner added at the same moment", async () => {
    lead().follow_up_sequence = [step(14, "email")];
    beforeNextUpdate(() => { lead().tags = ["sms-ok", "warm intro"]; });
    await text("Hi");
    expect(tags()).toEqual(["sms-ok", "warm intro", "flow-replied-email"]);
  });

  it("a redelivered text whose first attempt died before logging still pauses", async () => {
    lead().follow_up_sequence = [step(14, "email")];
    await text("Hi", PHONE, "SMsame");
    await text("Hi", PHONE, "SMsame");
    expect(tags()).toEqual(["sms-ok", "flow-replied-email"]);
    expect(bell).toHaveBeenCalledTimes(1);
  });

  it("touches only the account whose text was answered", async () => {
    db.leads = [
      { id: "lead-1", card_owner: "jane", name: "Sam", phone: "2125550134", tags: ["sms-ok"], follow_up_sequence: [step(14, "sms")] },
      { id: "lead-2", card_owner: "bob", name: "Sam", phone: "(212) 555-0134", tags: ["sms-ok"], follow_up_sequence: [step(14, "sms")] },
    ];
    db.lead_messages = [{ id: "m1", lead_id: "lead-2", direction: "out", channel: "sms" }];
    await text("Hi");
    expect(db.leads[0].tags).toEqual(["sms-ok"]);
    expect(db.leads[1].tags).toEqual(["sms-ok", "flow-replied-sms"]);
  });
});
