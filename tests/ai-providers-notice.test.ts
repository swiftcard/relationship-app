import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { AI_PROVIDERS_NOTICE_ID, AI_PROVIDERS_NOTICE_KEY, showsAiProvidersNotice } from "@/lib/ai-providers-notice";

// ── "Our AI providers have changed": once per account ────────────────────────

describe("who sees it", () => {
  it.each([
    ["an account from before the change", "2026-06-01T10:00:00Z", {}, true],
    ["one made on the day of the change", "2026-12-17T09:00:00Z", {}, false],
    ["one made after it", "2027-01-05T10:00:00Z", {}, false],
    ["an older account that dismissed it", "2026-06-01T10:00:00Z", { [AI_PROVIDERS_NOTICE_KEY]: AI_PROVIDERS_NOTICE_ID }, false],
    ["an older account that dismissed some other notice", "2026-06-01T10:00:00Z", { [AI_PROVIDERS_NOTICE_KEY]: "2025-old" }, true],
    ["an account with no date", null, null, true],
  ] as const)("%s", (_name, createdAt, customization, want) => {
    expect(showsAiProvidersNotice({ createdAt, customization })).toBe(want);
  });

  it("starts on the day the privacy policy says it changed", () => {
    const page = readFileSync("src/app/privacy/page.tsx", "utf8");
    // On or after the change: a later edit to the policy moves the date on
    // (December 22, 2026: the share form's Google / Apple fill).
    const updated = page.match(/const LAST_UPDATED = "([^"]+)"/)?.[1] ?? "";
    expect(Date.parse(updated)).toBeGreaterThanOrEqual(Date.parse("December 17, 2026"));
    expect(readFileSync("src/lib/ai-providers-notice.ts", "utf8")).toContain('AI_PROVIDERS_CHANGED_AT = "2026-12-17T');
  });

  it("is on the dashboard, gated by that rule", () => {
    const page = readFileSync("src/app/dashboard/page.tsx", "utf8");
    expect(page).toContain("showsAiProvidersNotice({ createdAt: user.created_at, customization: profileCust })");
    expect(page).toContain("{aiProvidersNotice && <AiProvidersNotice />}");
  });
});

const merged = vi.fn<(id: string, c: { set: Record<string, unknown>; remove: string[] }) => Promise<null>>(async () => null);
let signedIn = true;
vi.mock("@/lib/customization-merge", () => ({ mergeCustomization: (id: string, c: { set: Record<string, unknown>; remove: string[] }) => merged(id, c) }));
vi.mock("@/lib/supabase-server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: signedIn ? { id: "u1" } : null } }) } }) }));
const { POST } = await import("@/app/api/profile/ai-providers-notice/route");

describe("dismissing it", () => {
  beforeEach(() => { merged.mockClear(); signedIn = true; });

  it("is remembered on the account, and touches no other setting", async () => {
    expect((await POST()).status).toBe(200);
    expect(merged).toHaveBeenCalledWith("u1", { set: { [AI_PROVIDERS_NOTICE_KEY]: AI_PROVIDERS_NOTICE_ID }, remove: [] });
    expect(showsAiProvidersNotice({ createdAt: "2026-06-01T10:00:00Z", customization: merged.mock.calls[0][1].set })).toBe(false);
  });

  it("needs a signed-in account", async () => {
    signedIn = false;
    expect((await POST()).status).toBe(401);
    expect(merged).not.toHaveBeenCalled();
  });
});
