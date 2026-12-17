import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { build } from "esbuild";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Browser, Page } from "playwright";
import { appCss, launchBrowser } from "./harness";

// ── A contact's follow-ups, on the real contact screen ───────────────────────
// "Paused: they replied": a text reply pauses the contact's follow-ups (lib/pause-on-reply). The REAL
// ContactsClient in Chromium at phone and computer widths: the words are there,
// nothing spills, and switching a row on sends exactly what lifts the pause.

const ORIGIN = "https://sc.test";
const step = (day: number, channel: string) => ({ day, time: "10:06", message: `Hello on day ${day}`, subject: "Hi", channel, sent_at: null, anchor: "2026-12-01T12:00:00.000Z" });
const LEAD = {
  id: "l1", name: "Sam Ortiz", email: "sam@example.com", phone: "(212) 555-0134", created_at: "2026-12-01T12:00:00Z",
  company: null, company_description: null, location: null, notes: null, source: "card", visitor_id: null, status: "new",
  follow_up_date: null, card_owner: "demo", where_met: null, convo_details: null, message: null,
  tags: ["sms-ok", "flow-replied-email", "flow-replied-sms"],
  follow_up_sequence: [step(14, "sms"), step(28, "sms"), step(14, "email"), step(28, "email")],
};

let browser: Browser;
let bundle = "";
let css = "";
let tmp: string;

beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
  const cache = resolve("node_modules/.cache");
  mkdirSync(cache, { recursive: true });
  tmp = mkdtempSync(join(cache, "contact-follow-ups-"));
  writeFileSync(join(tmp, "nav-stub.ts"), `
    export const useRouter = () => ({ push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} });
    export const usePathname = () => "/contacts";
    export const useSearchParams = () => new URLSearchParams();
  `);
  writeFileSync(join(tmp, "link-stub.tsx"), `
    import { createElement } from "react";
    export default function Link(props: any) {
      const { href, children, prefetch, scroll, replace, ...rest } = props;
      return createElement("a", { href: typeof href === "string" ? href : "#", ...rest }, children);
    }
  `);
  writeFileSync(join(tmp, "entry.tsx"), `
    import { createRoot } from "react-dom/client";
    import { createElement as h } from "react";
    import ContactsClient from "@/components/ContactsClient";
    (window as any).mount = (lead: any) => createRoot(document.getElementById("root")!).render(
      h("main", { className: "sc-app bg-gray-950 min-h-screen" },
        h(ContactsClient, { leads: [lead], primaryUsername: "demo", isPro: true, initialSelectedId: lead.id, userCards: [{ username: "demo", name: "Demo" }] })));
  `);
  const out = await build({
    entryPoints: [join(tmp, "entry.tsx")], bundle: true, write: false, format: "iife", platform: "browser", jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    alias: { "@": resolve("src"), "next/navigation": join(tmp, "nav-stub.ts"), "next/link": join(tmp, "link-stub.tsx") },
    loader: { ".svg": "text" },
    banner: { js: "var process = { env: { NODE_ENV: \"production\", NEXT_PUBLIC_SUPABASE_URL: \"https://x.supabase.co\", NEXT_PUBLIC_SUPABASE_ANON_KEY: \"k\" } };" },
  });
  bundle = out.outputFiles[0].text;
}, 240_000);
afterAll(async () => { await browser?.close(); if (tmp) rmSync(tmp, { recursive: true, force: true }); });

type Answer = { status: number; body: unknown };
async function open(width: number, o: { lead?: object; answer?: (method: string, url: string) => Answer | null } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 1000 }, hasTouch: width < 768, isMobile: width < 768 });
  const page = await ctx.newPage();
  const saves: Record<string, unknown>[] = [];
  await page.route(`${ORIGIN}/api/**`, (r) => {
    if (r.request().method() === "PATCH") saves.push(r.request().postDataJSON() as Record<string, unknown>);
    const answer = o.answer?.(r.request().method(), r.request().url());
    if (answer) return r.fulfill({ status: answer.status, contentType: "application/json", body: JSON.stringify(answer.body) });
    return r.fulfill({ status: 200, contentType: "application/json", body: r.request().method() === "PATCH" ? "{\"success\":true}" : "[]" });
  });
  await page.route(`${ORIGIN}/contacts*`, (r) => r.fulfill({
    status: 200, contentType: "text/html",
    body: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head>
           <body class="sc-app bg-gray-950"><div id="root"></div><script>${bundle}</script></body></html>`,
  }));
  await page.goto(`${ORIGIN}/contacts`);
  await page.evaluate((l) => (window as unknown as { mount: (l: unknown) => void }).mount(l), { ...LEAD, ...o.lead });
  await page.getByRole("button", { name: "Contact info / Presets" }).click();
  await page.getByText("Email automation").waitFor();
  return { page, saves };
}
/** Its title reads "Resume email automation" when off, "Turn email automation off" when on. */
const toggle = (p: Page, word: string) => p.locator(`[role="switch"][title*="${word} automation"]`);

describe.each([390, 1280])("a contact who texted back, %ipx", (width) => {
  it("says so on the badge and on both rows, with both switches off and nothing spilling", async () => {
    const { page } = await open(width);
    try {
      await page.screenshot({ path: `node_modules/.cache/contact-replied-${width}.png`, fullPage: true });
      await expect.poll(() => page.getByText("Paused: they replied", { exact: true }).count()).toBe(1); // the badge by the name
      expect(await page.getByText("Paused: they replied. Switch on to send the remaining emails.").isVisible()).toBe(true);
      expect(await page.getByText("Paused: they replied. Switch on to send the remaining texts.").isVisible()).toBe(true);
      expect(await page.getByText("mid-flow").count()).toBe(0);
      for (const w of ["email", "text"]) expect(await toggle(page, w).getAttribute("aria-checked")).toBe("false");
      const spills = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(spills).toBe(false);
    } finally { await page.context().close(); }
  });

  it("switching email on lifts only email's pause", async () => {
    const { page, saves } = await open(width);
    try {
      await toggle(page, "email").click();
      await expect.poll(() => toggle(page, "email").getAttribute("aria-checked")).toBe("true");
      expect(saves.at(-1)).toMatchObject({ resume_email: true });
      expect(saves.at(-1)!.tags).not.toContain("email-paused");
      expect(saves.at(-1)).not.toHaveProperty("sms_consent");
      expect(await toggle(page, "text").getAttribute("aria-checked")).toBe("false");
      // Switched off again by hand, it is the owner's own Off.
      await toggle(page, "email").click();
      await expect.poll(() => page.getByText("Off — remaining emails won't send. Switch on to resume.").count()).toBe(1);
      expect(saves.at(-1)!.tags).toContain("email-paused");
      expect(saves.at(-1)).not.toHaveProperty("resume_email");
    } finally { await page.context().close(); }
  });

  it("switching text on lifts only the texts' pause", async () => {
    const { page, saves } = await open(width);
    try {
      await toggle(page, "text").click();
      await expect.poll(() => toggle(page, "text").getAttribute("aria-checked")).toBe("true");
      expect(saves.at(-1)).toMatchObject({ sms_consent: true });
      expect(saves.at(-1)).not.toHaveProperty("resume_email");
      expect(await toggle(page, "email").getAttribute("aria-checked")).toBe("false");
    } finally { await page.context().close(); }
  });
});

// The server checks every sequence (lib/follow-up-sequence). When it refuses
// one, trying again can't help, so the screen has to say what to change.
describe("setting a follow-up up", () => {
  const fresh = { tags: [], follow_up_sequence: null };
  const drafted = { sequence: [{ day: 1, time: "10:06", message: "Great to meet you", subject: "Hi" }], aiWritten: true };
  const start = async (page: Page) => {
    await page.locator('[role="switch"][title="Set up a email follow-up"]').click();
    await page.getByRole("button", { name: /Light/ }).click();
    await page.getByRole("button", { name: "Submit & activate" }).click();
  };

  it("a refused save says why, and the draft is still there to fix", async () => {
    const { page } = await open(390, { lead: fresh, answer: (m, url) =>
      url.endsWith("/generate-sequence") ? { status: 200, body: drafted }
      : m === "PATCH" ? { status: 400, body: { error: "invalid", message: "Keep each email under 6,000 characters." } } : null });
    try {
      await start(page);
      await page.getByText("Keep each email under 6,000 characters.").waitFor({ timeout: 5000 });
      expect(await page.getByRole("button", { name: "Submit & activate" }).isVisible()).toBe(true);
    } finally { await page.context().close(); }
  });

  it("drafting too many at once says to wait, not to tap again", async () => {
    const message = "You've drafted a lot of follow-ups in a short time. Wait a few minutes, then tap a cadence again.";
    const { page } = await open(390, { lead: fresh, answer: (_m, url) =>
      url.endsWith("/generate-sequence") ? { status: 429, body: { error: "rate_limited", message } } : null });
    try {
      await page.locator('[role="switch"][title="Set up a email follow-up"]').click();
      await page.getByRole("button", { name: /Light/ }).click();
      await page.getByText(message).waitFor({ timeout: 5000 });
    } finally { await page.context().close(); }
  });

  it("a saved one shows what the server stored, and switches email on", async () => {
    const stored = [{ ...drafted.sequence[0], channel: "email", sent_at: null, anchor: "2026-12-01T12:00:00.000Z" }];
    const { page, saves } = await open(390, { lead: fresh, answer: (m, url) =>
      url.endsWith("/generate-sequence") ? { status: 200, body: drafted }
      : m === "PATCH" ? { status: 200, body: { success: true, follow_up_sequence: stored } } : null });
    try {
      await start(page);
      await page.getByText("Sends Dec 2").waitFor({ timeout: 5000 });
      await expect.poll(() => saves.length).toBe(2);
      expect(saves[1]).toMatchObject({ resume_email: true });
    } finally { await page.context().close(); }
  });
});
