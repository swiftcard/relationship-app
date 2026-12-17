import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// ── The AI notice names every company that can receive people's data ─────────
// Text and photo reading go to the first key set (OpenAI, then Gemini, then
// Anthropic); redrawing a card design always goes to Google. With OpenAI and
// Gemini keys both set, the notice said "OpenAI, and no one else".

const KEYS = ["OPENAI_API_KEY", "GEMINI_API_KEY", "ANTHROPIC_API_KEY"] as const;
type Key = (typeof KEYS)[number];
vi.mock("@/lib/supabase-server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) } }) }));
vi.mock("@/lib/supabase-admin", () => ({ getAdminSupabase: () => ({ from: (t: string) => ({ select: () => ({ eq: () => (t === "cards" ? Promise.resolve({ count: 1, error: null }) : { single: async () => ({ data: { plan: "pro" } }) }) }) }) }) }));
vi.mock("@/lib/report-error", () => ({ reportError: async () => {} }));

const ai = await import("@/lib/ai");
const { GET } = await import("@/app/api/account/ai-consent/route");

const HOSTS: Record<string, string> = { "api.openai.com": "OpenAI", "generativelanguage.googleapis.com": "Google", "api.anthropic.com": "Anthropic" };
const reached = new Set<string>();
const setKeys = (...on: Key[]) => { for (const k of KEYS) vi.stubEnv(k, on.includes(k) ? "test" : ""); };

beforeEach(() => {
  reached.clear();
  vi.stubGlobal("fetch", async (url: string | URL) => {
    const host = new URL(String(url)).host;
    reached.add(HOSTS[host] ?? `UNNAMED:${host}`);
    return new Response("{}", { status: 200 });
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const COMBINATIONS: [string | null, Key[]][] = [
  [null, []],
  ["OpenAI", ["OPENAI_API_KEY"]],
  ["Google", ["GEMINI_API_KEY"]],
  ["Anthropic", ["ANTHROPIC_API_KEY"]],
  ["OpenAI and Google", ["OPENAI_API_KEY", "GEMINI_API_KEY"]],
  ["OpenAI", ["OPENAI_API_KEY", "ANTHROPIC_API_KEY"]],
  ["Google", ["GEMINI_API_KEY", "ANTHROPIC_API_KEY"]],
  ["OpenAI and Google", ["OPENAI_API_KEY", "GEMINI_API_KEY", "ANTHROPIC_API_KEY"]],
];

describe.each(COMBINATIONS)("named as %s", (name, keys) => {
  it(`with ${keys.join(" + ") || "no keys"}: exactly the companies the calls really reach`, async () => {
    setKeys(...keys);
    const image = { imageBase64: "AA==", mediaType: "image/jpeg", prompt: "x" };
    await ai.aiComplete("x");
    await ai.aiVision(image);
    await ai.aiImageEdit(image);
    expect(ai.aiRecipientNames()).toBe(name);
    expect([...reached].sort()).toEqual((name?.split(" and ") ?? []).sort());
  });

  it("and the app's notice says the same", async () => {
    setKeys(...keys);
    const body = await (await GET()).json();
    expect(body.provider).toBe(name);
    if (name) expect(body.copy.who).toContain(`sent to ${name} to produce the result`);
  });
});

describe("the privacy page", () => {
  const page = readFileSync("src/app/privacy/page.tsx", "utf8").replace(/\s+/g, " ");

  it.each(Object.values(HOSTS))("names %s as an AI provider", (company) => {
    const block = page.slice(page.indexOf("<strong>OpenAI</strong>"), page.indexOf("We use the Gemini API under"));
    expect(block).toContain(`<strong>${company}</strong>`);
  });

  it("covers the website chat and our internal tools", () => {
    expect(page).toContain("the chat on our website");
    expect(page).toMatch(/internal tools also use Anthropic and OpenAI/);
  });

  // A new AI company added in code fails here until the notice and the page name it.
  it("no other AI company is reachable from the code", () => {
    const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
    const KNOWN = /api\.openai\.com|generativelanguage\.googleapis\.com|api\.anthropic\.com/;
    const OTHER = /api\.(mistral|groq|perplexity|deepseek|cohere|x)\.ai|api\.groq\.com|openrouter\.ai|ai-gateway\.vercel|aiplatform\.googleapis|api\.replicate\.com|api\.together\.xyz/;
    const direct = files.filter((f) => KNOWN.test(readFileSync(join("src", f), "utf8")));
    const other = files.filter((f) => OTHER.test(readFileSync(join("src", f), "utf8")));
    expect(direct.map((f) => f.replaceAll("\\", "/"))).toEqual(["lib/ai.ts"]);
    expect(other).toEqual([]);
  });
});
