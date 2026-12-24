// ── /about and /contact on paper, measured (2026-12 redesign, step 12) ────────
//
// Owner, 2026-12-24: About and Contact are about the company, Swift Card Inc.
// No founder is named or pictured, and there is no personal phone number,
// personal email or street address. The only ways to reach the company are
// the contact form and the company inbox, hello@swiftcard.me. And nothing on
// either page promises what nobody measures: "within 24 hours", "weekdays,
// US Eastern time" and "one business day" are gone.
//
// This renders each page's server markup with the app's compiled CSS,
// home.css and marketing.css, and measures it at 320, 390 and 1440.

import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import type { Browser } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { readFileSync } from "node:fs";
import { appCss, launchBrowser } from "./harness";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/contact",
  useSearchParams: () => new URLSearchParams(),
}));

const { default: AboutPage } = await import("@/app/about/page");
const { default: ContactPage } = await import("@/app/contact/page");
const PAGE_CSS = ["src/app/home.css", "src/app/marketing.css"].map((f) => readFileSync(f, "utf8")).join("\n");

let browser: Browser;
let css: string;
beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
}, 120_000);
afterAll(async () => { await browser?.close(); });

async function open(html: string, width: number) {
  const phone = width < 1024;
  const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: phone, hasTouch: phone });
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<style>${css}</style><style>${PAGE_CSS}</style></head><body style="margin:0">${html}</body></html>`,
    { waitUntil: "load" },
  );
  await page.evaluate(() => document.fonts.ready);
  return page;
}

function measure() {
  const main = document.querySelector("main")!;
  const all = (sel: string) => [...main.querySelectorAll(sel)];
  const words = main.textContent ?? "";
  return {
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1s: all("h1").map((e) => (e.textContent ?? "").trim()),
    words,
    // Every way off the page to a person: mail and phone links.
    mailto: all("a[href^='mailto:']").map((a) => a.getAttribute("href")),
    tel: all("a[href^='tel:']").length,
    forms: all("form").length,
    images: all("img").length,
    overflowing: all("h1, h2, h3, p, dt, dd, label")
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => (e.textContent ?? "").trim().slice(0, 40)),
    small: all(".mk-body, .mk-lede, .mk-field-label, .mk-sample, .mk-field").filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).length,
    // iPhone zooms in on a field under 16px.
    fieldsUnder16: all("input, select, textarea").filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).length,
    oldDecoration: main.querySelectorAll(".hp-fill, .hp-kicker, .hp-card, .hp-feat-ico, .rd-display, .rd-btn, [data-hp-head]").length,
    gradients: all("*").filter((e) => /gradient\(/.test(getComputedStyle(e).backgroundImage)).length,
  };
}

// Promises nobody measures, a founder, or a way to reach a person rather than
// the company. ("founders" as an audience, "built for ... founders", is fine;
// "our founder", "founded by" is not.)
const NOT_ON_THESE_PAGES = /24 hours|one business day|weekdays|US Eastern|\bfounder\b|founded by|college student|real person|\(\d{3}\)|\+1[\s-]?\d{3}|\b\d{1,5}\s+\w+\s+(street|st\.|avenue|ave\.|road|rd\.|suite)\b/i;

const PAGES = [
  { name: "/about", Page: AboutPage, h1: "About SwiftCard", forms: 0 },
  { name: "/contact", Page: ContactPage, h1: "Contact us.", forms: 1 },
];

for (const { name, Page, h1, forms } of PAGES) {
  describe(`${name} is about the company, on paper`, () => {
    const html = renderToStaticMarkup(createElement(Page));
    for (const width of [320, 390, 1440]) {
      it(`${width}px`, async () => {
        const page = await open(html, width);
        try {
          const m = await page.evaluate(measure);
          const at = `${name}@${width}`;
          expect(m.doc, `${at}: sideways scroll`).toBeLessThanOrEqual(0);
          expect(m.h1s, at).toEqual([h1]);
          expect(m.words, `${at}: names the company`).toContain("Swift Card Inc.");
          expect(m.words.match(NOT_ON_THESE_PAGES)?.[0] ?? null, `${at}: a promise, a founder or a personal contact`).toBeNull();
          expect([...new Set(m.mailto)], `${at}: the company inbox is the only email`).toEqual(["mailto:hello@swiftcard.me"]);
          expect(m.tel, `${at}: a phone number`).toBe(0);
          expect(m.images, `${at}: a photo`).toBe(0);
          expect(m.forms, at).toBe(forms);
          expect(m.overflowing.join(" | "), `${at}: words running out of their box`).toBe("");
          expect(m.small, `${at}: text under 15px`).toBe(0);
          expect(m.fieldsUnder16, `${at}: a field an iPhone zooms into`).toBe(0);
          expect(m.oldDecoration, `${at}: the old gradient headline, kicker or icon boxes`).toBe(0);
          expect(m.gradients, `${at}: a gradient`).toBe(0);
        } finally {
          await page.close();
        }
      }, 120_000);
    }
  });
}

describe("/contact's form still posts to /api/contact, and keeps report mode", () => {
  const src = readFileSync("src/app/contact/page.tsx", "utf8");
  it("sends name, email and the topic-prefixed message to /api/contact", () => {
    expect(src).toMatch(/fetch\("\/api\/contact",\s*\{\s*method: "POST"/);
    expect(src).toMatch(/message: `Topic: \$\{form\.topic\}\\n\\n\$\{form\.message\}`/);
  });
  it("?topic=office and ?topic=report still preselect", () => {
    expect(src).toMatch(/topic === "office"\) setForm/);
    expect(src).toMatch(/topic === "report"/);
  });
  it("the share description promises no reply time either", () => {
    const layout = readFileSync("src/app/contact/layout.tsx", "utf8");
    expect(layout).not.toMatch(NOT_ON_THESE_PAGES);
    expect(layout).toMatch(/hello@swiftcard\.me/);
  });
});
