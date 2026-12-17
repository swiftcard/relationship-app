import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { build } from "esbuild";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Browser, Page } from "playwright";
import { appCss, launchBrowser } from "./harness";

// ── "Paused: they replied", on the real contact screen ───────────────────────
// A text reply pauses the contact's follow-ups (lib/pause-on-reply). The REAL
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
  tmp = mkdtempSync(join(cache, "contact-replied-pause-"));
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

async function open(width: number) {
  const ctx = await browser.newContext({ viewport: { width, height: 1000 }, hasTouch: width < 768, isMobile: width < 768 });
  const page = await ctx.newPage();
  const saves: Record<string, unknown>[] = [];
  await page.route(`${ORIGIN}/api/**`, (r) => {
    if (r.request().method() === "PATCH") saves.push(r.request().postDataJSON() as Record<string, unknown>);
    return r.fulfill({ status: 200, contentType: "application/json", body: r.request().method() === "PATCH" ? "{\"success\":true}" : "[]" });
  });
  await page.route(`${ORIGIN}/contacts*`, (r) => r.fulfill({
    status: 200, contentType: "text/html",
    body: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head>
           <body class="sc-app bg-gray-950"><div id="root"></div><script>${bundle}</script></body></html>`,
  }));
  await page.goto(`${ORIGIN}/contacts`);
  await page.evaluate((l) => (window as unknown as { mount: (l: unknown) => void }).mount(l), LEAD);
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
