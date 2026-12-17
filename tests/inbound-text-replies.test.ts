import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// ── What happens when a contact texts back ───────────────────────────────────
//
// The route is RUN here, against a small in-memory Supabase, because the bug
// this pins was invisible to a source scan: "yes" sat in the START keyword
// list, so a contact who answered "Want to grab coffee?" with "Yes" was treated
// as opting in. The reply was never saved and the owner was never told.

type Row = Record<string, unknown>;
const db: Record<string, Row[]> = {};
/** Tables whose next calls answer with an error, like a database blip. */
const failing = new Set<string>();

class Query {
  private filters: ((r: Row) => boolean)[] = [];
  private mode: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private patch: Row = {};
  private max: number | null = null;
  private newestFirst = false;
  constructor(private table: string) {}
  select() { return this; }
  insert(r: Row) { this.mode = "insert"; this.patch = r; return this; }
  upsert(r: Row) { this.mode = "upsert"; this.patch = r; return this; }
  update(r: Row) { this.mode = "update"; this.patch = r; return this; }
  delete() { this.mode = "delete"; return this; }
  eq(c: string, v: unknown) { this.filters.push((r) => r[c] === v); return this; }
  in(c: string, vs: unknown[]) { this.filters.push((r) => vs.includes(r[c])); return this; }
  is(c: string, v: unknown) { this.filters.push((r) => (r[c] ?? null) === v); return this; }
  contains(c: string, a: string[]) { this.filters.push((r) => Array.isArray(r[c]) && a.every((x) => (r[c] as string[]).includes(x))); return this; }
  containedBy(c: string, a: string[]) { this.filters.push((r) => Array.isArray(r[c]) && (r[c] as string[]).every((x) => a.includes(x))); return this; }
  ilike(c: string, pattern: string) {
    const re = new RegExp(`^${pattern.split("%").map((p) => p.replace(/[^\d\w]/g, "\\$&")).join(".*")}$`, "i");
    this.filters.push((r) => re.test(String(r[c] ?? "")));
    return this;
  }
  order() { this.newestFirst = true; return this; }
  limit(n: number) { this.max = n; return this; }
  async maybeSingle() { const { data, error } = await this.run(); return { data: (data as Row[] | null)?.[0] ?? null, error }; }
  single() { return this.maybeSingle(); }
  then<T>(ok: (v: { data: unknown; error: unknown }) => T, bad?: (e: unknown) => T) { return this.run().then(ok, bad); }
  private async run(): Promise<{ data: unknown; error: unknown }> {
    if (failing.has(this.table)) return { data: null, error: { code: "57014", message: "statement timeout" } };
    const rows = (db[this.table] ??= []);
    if (this.mode === "insert" || this.mode === "upsert") {
      rows.push({ id: `${this.table}-${rows.length + 1}`, ...this.patch });
      return { data: null, error: null };
    }
    let hit = rows.filter((r) => this.filters.every((f) => f(r)));
    if (this.mode === "delete") {
      db[this.table] = rows.filter((r) => !hit.includes(r));
      return { data: hit, error: null };
    }
    if (this.mode === "update") {
      for (const r of hit) Object.assign(r, structuredClone(this.patch));
      return { data: hit.map((r) => ({ id: r.id })), error: null };
    }
    if (this.newestFirst) hit = [...hit].reverse();
    if (this.max != null) hit = hit.slice(0, this.max);
    return { data: hit.map((r) => structuredClone(r)), error: null };
  }
}

vi.mock("@/lib/supabase-admin", () => ({ getAdminSupabase: () => ({ from: (t: string) => new Query(t) }) }));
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
  for (const k of Object.keys(db)) delete db[k];
  failing.clear();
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
    failing.add("message_opt_outs");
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
