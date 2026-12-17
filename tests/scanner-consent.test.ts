import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

// ── The card scanner sends a photo only after an answered "yes" ──────────────
// The privacy page says we ask before the scanner sends a photo to an AI
// company. The app always did; the website never asked. RUN: the real route,
// with the AI call replaced so we can see whether anything left.

let customization: Record<string, unknown> | null = {};
let readFails = false;
vi.mock("@/lib/supabase-server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) } }) }));
vi.mock("@/lib/supabase-admin", () => ({
  getAdminSupabase: () => ({
    from: () => ({ select: () => ({ eq: () => ({ single: async () => (readFails ? { data: null, error: { message: "timeout" } } : { data: { plan: "pro", customization }, error: null }) }) }) }),
  }),
}));
vi.mock("@/lib/live-account", () => ({ deletedAccountResponse: async () => null }));
vi.mock("@/lib/rate-limit", () => ({ isRateLimited: async () => false }));
const vision = vi.fn(async () => '{"name":"Jordan Rivera","email":"jordan@example.com"}');
vi.mock("@/lib/ai", async (orig) => ({ ...(await orig<typeof import("@/lib/ai")>()), aiVision: () => vision() }));

const { POST } = await import("@/app/api/scanner/route");
const WEB = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";
const APP = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) SwiftCardApp/1.0.7";
async function scan(ua = WEB) {
  const res = await POST(new NextRequest("http://localhost/api/scanner", {
    method: "POST", headers: { "user-agent": ua }, body: JSON.stringify({ imageBase64: "AAAA", mediaType: "image/jpeg" }),
  }));
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

beforeEach(() => {
  customization = {};
  readFails = false;
  vision.mockClear();
  vi.stubEnv("OPENAI_API_KEY", "test");
  vi.stubEnv("GEMINI_API_KEY", "test");
  vi.stubEnv("ANTHROPIC_API_KEY", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("on the website", () => {
  it.each([
    ["never asked", {}, "unset"],
    ["said no", { _aiConsent: "declined" }, "declined"],
    ["said yes to OpenAI only, before Google was added", { _aiConsent: "accepted", _aiConsentFor: ["OpenAI"] }, "unset"],
    ["said yes before the list was kept", { _aiConsent: "accepted" }, "unset"],
  ] as const)("%s: refused, and the photo goes nowhere", async (_name, c, reason) => {
    customization = c;
    const r = await scan();
    expect(r.status).toBe(403);
    expect(r.body).toMatchObject({ code: "AI_CONSENT_REQUIRED", reason });
    expect(vision).not.toHaveBeenCalled();
  });

  it("said yes to every company in use: the card is read", async () => {
    customization = { _aiConsent: "accepted", _aiConsentFor: ["OpenAI", "Google"] };
    const r = await scan();
    expect(r).toEqual({ status: 200, body: { name: "Jordan Rivera", email: "jordan@example.com" } });
    expect(vision).toHaveBeenCalledTimes(1);
  });

  it("an answer that can't be read sends nothing", async () => {
    readFails = true;
    expect((await scan()).status).toBe(403);
    expect(vision).not.toHaveBeenCalled();
  });

  it("with no AI company set up there is nothing to ask: the reader is simply unavailable", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    expect((await scan()).status).toBe(503);
  });
});

describe("in the app (unchanged)", () => {
  it("never asked: refused", async () => {
    expect((await scan(APP)).status).toBe(403);
    expect(vision).not.toHaveBeenCalled();
  });
  it("said yes to every company: read", async () => {
    customization = { _aiConsent: "accepted", _aiConsentFor: ["OpenAI", "Google"] };
    expect((await scan(APP)).status).toBe(200);
  });
});
