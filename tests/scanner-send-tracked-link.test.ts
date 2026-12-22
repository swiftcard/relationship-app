import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// ── A card sent from the scanner carries the contact's own link ──────────────
// Owner, 2026-12-21: "I scan their card … it sends the text or email with my
// SwiftCard link. I want that link locked onto their name, so I know exactly
// when they're looking at it, if they save my contact, or if they reopen it."
// Every other send to a contact already carried `?ct=` (lib/contact-links);
// /api/scanner/send emailed the plain card link (warm-lead build note A5).
//
// RUN: the real route, with the database and the mailer replaced. Pins that
// the tracked link goes out only when the email is going to THAT contact's
// address on one of this owner's cards: a link tied to the wrong person names
// the wrong person.

type Lead = { id: string; card_owner: string; email: string | null; tags: string[] | null };
const LEAD_ID = "11111111-2222-3333-4444-555555555555";
let lead: Lead | null;
const minted: { leadId: string; cardSlug: string; channel: string; base?: string }[] = [];
const sent: { to: string; html: string }[] = [];

vi.mock("@/lib/supabase-server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: "owner-1", email: "dana@example.com" } } }) } }) }));
vi.mock("@/lib/supabase-admin", () => ({
  getAdminSupabase: () => ({
    from: (table: string) => {
      const q = {
        select: () => q,
        eq: () => q,
        single: async () => ({ data: table === "profiles" ? { name: "Dana Lee", username: "dana", plan: "pro" } : null, error: null }),
        maybeSingle: async () => ({ data: table === "leads" ? lead : table === "cards" ? { name: "Dana Lee" } : null, error: null }),
      };
      return q;
    },
  }),
}));
vi.mock("@/lib/owner-usernames", () => ({ publicCardSlug: async () => "dana-lee", getOwnerUsernames: async () => ["dana", "dana-lee"] }));
vi.mock("@/lib/rate-limit", () => ({ isRateLimited: async () => false }));
vi.mock("@/lib/contact-links", () => ({
  contactCardUrl: async (_admin: unknown, opts: { leadId: string; cardSlug: string; channel: string; base?: string }) => {
    minted.push(opts);
    return `${opts.base}?ct=AbCdE12345`;
  },
}));
vi.mock("@/lib/messaging", () => ({
  isOptedOut: async () => false,
  contactUnsubUrl: () => "https://swiftcard.me/unsubscribe/x",
  emailDocument: (html: string) => html,
  sendRawEmail: async (o: { to: string; html: string }) => { sent.push(o); return "sent"; },
}));

const { POST } = await import("@/app/api/scanner/send/route");

async function send(body: Record<string, unknown>) {
  const res = await POST(new NextRequest("http://localhost/api/scanner/send", { method: "POST", body: JSON.stringify(body) }));
  return { status: res.status, html: sent.at(-1)?.html ?? "" };
}

beforeEach(() => {
  lead = { id: LEAD_ID, card_owner: "dana-lee", email: "Priya@Example.com", tags: [] };
  minted.length = 0;
  sent.length = 0;
});

describe("the scanner's emailed card link", () => {
  it("is the contact's own tracked link when it goes to that contact", async () => {
    const r = await send({ toEmail: "priya@example.com ", leadId: LEAD_ID });
    expect(r.status).toBe(200);
    expect(minted).toEqual([{ leadId: LEAD_ID, cardSlug: "dana-lee", channel: "scanner", base: "https://swiftcard.me/dana-lee" }]);
    expect(r.html).toContain("https://swiftcard.me/dana-lee?ct=AbCdE12345");
  });

  it("is the plain link when no contact is named (exactly what it sent before)", async () => {
    const r = await send({ toEmail: "priya@example.com" });
    expect(minted).toEqual([]);
    expect(r.html).toContain('href="https://swiftcard.me/dana-lee"');
  });

  it("is the plain link when the address is not that contact's", async () => {
    const r = await send({ toEmail: "someone-else@example.com", leadId: LEAD_ID });
    expect(minted).toEqual([]);
    expect(r.html).not.toContain("?ct=");
  });

  it("is the plain link for another owner's contact, the sample contact, or a made-up id", async () => {
    lead = { id: LEAD_ID, card_owner: "someone-elses-card", email: "priya@example.com", tags: [] };
    await send({ toEmail: "priya@example.com", leadId: LEAD_ID });
    lead = { id: LEAD_ID, card_owner: "dana-lee", email: "priya@example.com", tags: ["demo"] };
    await send({ toEmail: "priya@example.com", leadId: LEAD_ID });
    lead = null;
    await send({ toEmail: "priya@example.com", leadId: LEAD_ID });
    await send({ toEmail: "priya@example.com", leadId: "not-a-uuid" });
    expect(minted).toEqual([]);
    expect(sent.every((s) => !s.html.includes("?ct="))).toBe(true);
  });
});
