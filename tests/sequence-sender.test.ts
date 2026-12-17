import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { beforeNextUpdate, db, fakeAdmin, resetDb } from "./helpers/fake-db";

// ── The daily follow-up sender, RUN ──────────────────────────────────────────
//
// /api/reminders does fourteen other jobs before it sends a single follow-up.
// They are stubbed to nothing here; the sequence loop itself is the real one,
// against an in-memory database, with only the final delivery replaced.

vi.mock("@/lib/supabase-admin", () => ({ getAdminSupabase: () => fakeAdmin }));
vi.mock("resend", () => ({ Resend: class {} }));
vi.mock("@/lib/stripe", () => ({ getStripe: () => null }));
vi.mock("@/lib/email-prefs", () => ({ ensureEmailPreferences: async () => {} }));
vi.mock("@/lib/referral-server", () => ({ expireFreeMonths: async () => [] }));
vi.mock("@/lib/account-purge", () => ({ purgeExpiredDeletedAccounts: async () => 0, reconcileDeletedSubscriptions: async () => 0 }));
vi.mock("@/lib/office-scheduled-seats", () => ({ applyDueSeatReductions: async () => 0 }));
vi.mock("@/lib/office-billing-sync", () => ({ releaseOrphanedOffices: async () => 0 }));
vi.mock("@/lib/promo-claim", () => ({ releaseAbandonedPromoClaims: async () => 0 }));
vi.mock("@/lib/guest-uploads", () => ({ purgeStaleGuestUploads: async () => 0 }));
vi.mock("@/lib/qa-account-sweep", () => ({ purgeLeftoverQaAccounts: async () => 0 }));
vi.mock("@/lib/log-retention", () => ({ pruneLogTables: async () => ({ failed: [] }) }));
vi.mock("@/lib/apple-offer-codes", () => ({ mirrorPendingPromosToApple: async () => 0, turnOffUsedUpAppleOffers: async () => 0 }));
vi.mock("@/lib/trial-notice", () => ({ sendTrialChargeNotices: async () => {} }));
vi.mock("@/lib/crm-outbox-drain", () => ({ drainCrmOutbox: async () => ({}) }));
vi.mock("@/lib/demo/tick", () => ({ runDemoTick: async () => {} }));
vi.mock("@/lib/notify", () => ({ insertNotification: async () => {} }));
vi.mock("@/lib/customization-merge", () => ({ mergeCustomization: async () => {} }));
const reported = vi.fn<(...a: unknown[]) => Promise<void>>(async () => undefined);
vi.mock("@/lib/report-error", () => ({ reportError: (...a: unknown[]) => reported(...a) }));
type Sent = { leadId: string; channel: string; text: string };
const deliver = vi.fn<(o: Sent) => Promise<{ status: string }>>(async () => ({ status: "sent" }));
vi.mock("@/lib/messaging", () => ({ deliverToLead: (o: Sent) => deliver(o) }));

const { GET } = await import("@/app/api/reminders/route");
const { OUTBOUND_DAILY_CAP, outboundDailyCapHit } = await import("@/lib/outbound-cap");
process.env.CRON_SECRET = "test-secret";

const NOW = "2026-12-17T18:05:00.000Z"; // inside the texting window
const ANCHOR = "2026-12-01T12:00:00.000Z";
const run = async () => {
  const res = await GET(new NextRequest("http://localhost/api/reminders", { headers: { authorization: "Bearer test-secret" } }));
  expect(res.status).toBe(200);
};
const sent = () => deliver.mock.calls.map(([o]) => `${o.leadId}:${o.channel}`);
const step = (day: number, channel?: "email" | "sms", extra: Record<string, unknown> = {}) =>
  ({ day, message: `day ${day}`, ...(channel ? { channel } : {}), sent_at: null, anchor: ANCHOR, ...extra });
const lead = (id: string, seq: unknown, tags: string[] = ["sms-ok"], card_owner = "jane") =>
  ({ id, name: "Sam Ortiz", email: "sam@example.com", phone: "+12125550134", card_owner, created_at: ANCHOR, follow_up_sequence: seq, tags, status: null });
const stepsOf = (id: string) => db.leads.find((l) => l.id === id)!.follow_up_sequence as { sent_at: string | null }[];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(NOW) });
  resetDb();
  deliver.mockClear();
  deliver.mockImplementation(async () => ({ status: "sent" }));
  reported.mockClear();
  db.cards = [{ user_id: "u1", username: "jane", name: "Jane Doe", email: "jane@example.com" }];
  db.profiles = [{ id: "u1", username: "jane", plan: "pro" }];
});
afterEach(() => { vi.useRealTimers(); });

describe("a due follow-up", () => {
  it("goes out once on each channel and is stamped", async () => {
    db.leads = [lead("a", [step(1, "email"), step(1, "sms"), step(90, "email")])];
    await run();
    expect(sent()).toEqual(["a:email", "a:sms"]);
    expect(stepsOf("a").map((s) => !!s.sent_at)).toEqual([true, true, false]);
    await run();
    expect(deliver).toHaveBeenCalledTimes(2);
  });
});

describe("a contact who texted back", () => {
  it("gets nothing more on either channel, and the steps stay unsent", async () => {
    db.leads = [lead("a", [step(1, "email"), step(1, "sms")], ["sms-ok", "flow-replied-email", "flow-replied-sms"])];
    await run();
    expect(deliver).not.toHaveBeenCalled();
    expect(stepsOf("a").every((s) => s.sent_at === null)).toBe(true);
  });

  it("hears on the channel the owner switched back on, and only that one", async () => {
    db.leads = [lead("a", [step(1, "email"), step(1, "sms")], ["sms-ok", "flow-replied-sms"])];
    await run();
    expect(sent()).toEqual(["a:email"]);
  });

  it.each([["flow-replied-email"], ["flow-replied-sms"]])("a legacy step with no channel is held by %s", async (tag) => {
    db.leads = [lead("a", [step(1)], ["sms-ok", tag])];
    await run();
    expect(deliver).not.toHaveBeenCalled();
  });

  it("is left alone even when the reply lands during the run", async () => {
    db.leads = [lead("a", [step(1, "email")]), lead("b", [step(1, "email"), step(1, "sms")])];
    // B replies while A's message is going out: the run already holds B's old tags.
    deliver.mockImplementation(async () => {
      db.leads[1].tags = ["sms-ok", "flow-replied-email", "flow-replied-sms"];
      return { status: "sent" };
    });
    await run();
    expect(sent()).toEqual(["a:email"]);
    expect(stepsOf("b").every((s) => s.sent_at === null)).toBe(true);
  });
});

describe("the daily sending limit", () => {
  // The real limiter (in memory here), so every test uses its own account.
  const account = (id: string, card: string) => {
    db.cards.push({ user_id: id, username: card, name: "Jo Bell", email: "jo@example.com" });
    db.profiles.push({ id, username: card, plan: "pro" });
  };
  const sentByHand = async (id: string, n: number) => { for (let i = 0; i < n; i++) await outboundDailyCapHit(id); };

  it("counts what was sent by hand, and what doesn't fit goes out the next day", async () => {
    account("cap-1", "jo");
    await sentByHand("cap-1", OUTBOUND_DAILY_CAP - 2);
    db.leads = ["a", "b", "c", "d"].map((id) => lead(id, [step(1, "email")], [], "jo"));
    await run();
    expect(sent()).toEqual(["a:email", "b:email"]);
    expect(stepsOf("c")[0].sent_at).toBeNull();
    expect(stepsOf("d")[0].sent_at).toBeNull();

    vi.setSystemTime(new Date("2026-12-18T18:06:00.000Z"));
    await run();
    expect(sent()).toEqual(["a:email", "b:email", "c:email", "d:email"]);
  });

  it("the follow-ups count against messages sent by hand too", async () => {
    account("cap-2", "jo");
    await sentByHand("cap-2", OUTBOUND_DAILY_CAP - 1);
    db.leads = [lead("a", [step(1, "email")], [], "jo")];
    await run();
    expect(deliver).toHaveBeenCalledTimes(1);
    expect(await outboundDailyCapHit("cap-2")).toBe(true);
  });

  it("is each account's own, and logged once however many are waiting", async () => {
    account("cap-3", "jo");
    await sentByHand("cap-3", OUTBOUND_DAILY_CAP);
    db.leads = [...["a", "b", "c"].map((id) => lead(id, [step(1, "email")], [], "jo")), lead("z", [step(1, "email")])];
    await run();
    expect(sent()).toEqual(["z:email"]);
    expect(reported.mock.calls.map(([where]) => where)).toEqual(["reminders.sequences.daily-cap"]);
  });

  it("a step that isn't going out anyway uses none of it", async () => {
    account("cap-4", "jo");
    await sentByHand("cap-4", OUTBOUND_DAILY_CAP - 1);
    db.leads = [
      lead("a", [step(1, "email")], ["flow-replied-email"], "jo"),
      lead("b", [step(90, "email")], [], "jo"),
      lead("c", [step(1, "sms")], ["sms-paused"], "jo"),
      lead("d", [step(1, "email")], [], "jo"),
    ];
    await run();
    expect(sent()).toEqual(["d:email"]);
  });
});

describe("the claim that keeps a message from going twice", () => {
  it("stands down when another run claimed the step first", async () => {
    db.leads = [lead("a", [step(1, "email")])];
    beforeNextUpdate(() => { stepsOf("a")[0].sent_at = "2026-12-17T18:04:59.000Z"; });
    await run();
    expect(deliver).not.toHaveBeenCalled();
  });

  it("is released when the send fails, so the step is tried again", async () => {
    db.leads = [lead("a", [step(1, "email")])];
    deliver.mockImplementationOnce(async () => ({ status: "failed" }));
    await run();
    expect(stepsOf("a")[0].sent_at).toBeNull();
    await run();
    expect(deliver).toHaveBeenCalledTimes(2);
    expect(stepsOf("a")[0].sent_at).toBeTruthy();
  });
});
