import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { consentCovers, readAiConsent } from "@/lib/ai-consent";

// ── A "yes" covers the companies it named, and no more ───────────────────────
// When another AI company can receive people's data, everyone whose "Allow"
// named fewer is asked again; anyone who already agreed to the full list isn't.

const KEYS = ["OPENAI_API_KEY", "GEMINI_API_KEY", "ANTHROPIC_API_KEY"] as const;
const setKeys = (...on: (typeof KEYS)[number][]) => { for (const k of KEYS) vi.stubEnv(k, on.includes(k) ? "test" : ""); };

describe("what a stored answer covers", () => {
  const BOTH = ["OpenAI", "Google"];
  it.each([
    ["a yes to both", { _aiConsent: "accepted", _aiConsentFor: BOTH }, BOTH, "accepted"],
    ["a yes to one, now two", { _aiConsent: "accepted", _aiConsentFor: ["OpenAI"] }, BOTH, "unset"],
    ["a yes to one, still one", { _aiConsent: "accepted", _aiConsentFor: ["Google"] }, ["Google"], "accepted"],
    ["a yes to one, now a different one", { _aiConsent: "accepted", _aiConsentFor: ["Google"] }, ["OpenAI"], "unset"],
    ["a yes from before the list, one company", { _aiConsent: "accepted" }, ["OpenAI"], "accepted"],
    ["a yes from before the list, two companies", { _aiConsent: "accepted" }, BOTH, "unset"],
    ["a no stays a no", { _aiConsent: "declined", _aiConsentFor: BOTH }, BOTH, "declined"],
    ["no answer", {}, BOTH, "unset"],
    ["a yes to more than is used now", { _aiConsent: "accepted", _aiConsentFor: [...BOTH, "Anthropic"] }, ["OpenAI"], "accepted"],
  ] as const)("%s", (_name, customization, recipients, want) => {
    expect(readAiConsent(customization, recipients)).toBe(want);
  });

  it("garbage in the list covers nothing it doesn't name", () => {
    expect(consentCovers(["openai", 5, null], ["OpenAI"])).toBe(false);
  });

  // The list is only useful if every server check passes it.
  it("every server read of consent says which companies are in use", () => {
    const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !f.endsWith("lib/ai-consent.ts"));
    const calls = files.flatMap((f) => [...readFileSync(join("src", f), "utf8").matchAll(/readAiConsent\(([^\n]*)/g)].map((m) => `${f}: ${m[1]}`));
    expect(calls.length).toBeGreaterThanOrEqual(4);
    for (const c of calls) expect(c).toMatch(/, (aiRecipients\(\)|providers)\)/);
  });
});

// ── The real route and the real server check ─────────────────────────────────
let customization: Record<string, unknown> = {};
const admin = {
  from: (table: string) => ({
    select: () => ({
      eq: () => (table === "cards"
        ? Promise.resolve({ count: 1, error: null })
        : { single: async () => ({ data: { name: "Jane", plan: "pro", customization }, error: null }) }),
    }),
    update: (row: { customization: Record<string, unknown> }) => ({ eq: async () => { customization = row.customization; return { error: null }; } }),
  }),
};
vi.mock("@/lib/supabase-admin", () => ({ getAdminSupabase: () => admin }));
vi.mock("@/lib/supabase-server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) } }) }));

const { GET, POST } = await import("@/app/api/account/ai-consent/route");
const { aiConsentBlock } = await import("@/lib/ai-consent-server");
const read = async () => (await GET()).json() as Promise<{ consent: string; provider: string; providers: string[]; copy: { who: string } }>;
const answer = (body: unknown) => POST(new NextRequest("http://localhost/api/account/ai-consent", { method: "POST", body: JSON.stringify(body) }));
const app = new NextRequest("http://localhost/api/scanner", { headers: { "user-agent": "Mozilla/5.0 (iPhone) SwiftCardApp/1.0.7" } });
const web = new NextRequest("http://localhost/api/scanner", { headers: { "user-agent": "Mozilla/5.0 (Macintosh) Safari/605.1.15" } });

beforeEach(() => { customization = {}; });
afterEach(() => vi.unstubAllEnvs());

describe("adding a company asks again", () => {
  it("one company: a yes holds; a second company: asked again, naming both, and the app sends nothing meanwhile", async () => {
    setKeys("OPENAI_API_KEY");
    expect(await read()).toMatchObject({ consent: "unset", providers: ["OpenAI"] });
    await answer({ decision: "accepted", companies: ["OpenAI"] });
    expect(customization).toMatchObject({ _aiConsent: "accepted", _aiConsentFor: ["OpenAI"] });
    expect((await read()).consent).toBe("accepted");
    expect(await aiConsentBlock("u1", app)).toBeNull();

    setKeys("OPENAI_API_KEY", "GEMINI_API_KEY");
    const again = await read();
    expect(again).toMatchObject({ consent: "unset", provider: "OpenAI and Google", providers: ["OpenAI", "Google"] });
    expect(again.copy.who).toContain("OpenAI and Google");
    expect((await aiConsentBlock("u1", app))?.status).toBe(403);
    // The website has never asked (only its card scanner does), so it carries on.
    expect(await aiConsentBlock("u1", web)).toBeNull();

    await answer({ decision: "accepted", companies: ["OpenAI", "Google"] });
    expect((await read()).consent).toBe("accepted");
    expect(await aiConsentBlock("u1", app)).toBeNull();
  });

  it("someone who already agreed to the full list is not asked again", async () => {
    setKeys("OPENAI_API_KEY", "GEMINI_API_KEY");
    customization = { _aiConsent: "accepted", _aiConsentFor: ["OpenAI", "Google"] };
    expect((await read()).consent).toBe("accepted");
  });

  it("a yes given before the list was kept is asked again once two companies can receive data", async () => {
    customization = { _aiConsent: "accepted", _aiConsentAccepted: true };
    setKeys("GEMINI_API_KEY");
    expect((await read()).consent).toBe("accepted");
    setKeys("OPENAI_API_KEY", "GEMINI_API_KEY");
    expect((await read()).consent).toBe("unset");
  });

  it("a yes from a page showing an older list covers that list only", async () => {
    setKeys("OPENAI_API_KEY", "GEMINI_API_KEY");
    await answer({ decision: "accepted", companies: ["OpenAI", "Acme AI", 7] });
    expect(customization._aiConsentFor).toEqual(["OpenAI"]);
    expect((await read()).consent).toBe("unset");
  });

  it("an answer that names nothing agreed to what is shown now", async () => {
    setKeys("OPENAI_API_KEY", "GEMINI_API_KEY");
    await answer({});
    expect(customization).toMatchObject({ _aiConsent: "accepted", _aiConsentFor: ["OpenAI", "Google"] });
  });

  it("a no is kept as a no, whatever is added later", async () => {
    setKeys("OPENAI_API_KEY");
    await answer({ decision: "declined", companies: ["OpenAI"] });
    setKeys("OPENAI_API_KEY", "GEMINI_API_KEY");
    expect((await read()).consent).toBe("declined");
    expect((await aiConsentBlock("u1", web))?.status).toBe(403);
  });
});
