// ── /faq on paper, measured (2026-12 redesign, step 12) ──────────────────────
//
// The FAQ is where search engines and AI assistants lift answers from, so
// every question is an h2 with its answer as plain text under it, and the
// FAQPage JSON-LD carries exactly the questions on the page (SEO audit
// 2026-10-14). The redesign moved it onto paper and re-checked every answer
// against PLAN_FEATURES and the knowledge base. Fixed:
// - "Pro adds viewer cities and the full view history": Pro shows the cities
//   views come from, and who viewed only when they shared their details.
// - "templates with your photo, logo and colors" on every plan: your own
//   colors are Pro.
// - "SwiftCard can send the follow-up email and text": follow-up is switched
//   on per contact, and texts are Pro.
// - "replies come back into the same thread" and "a registered sender": a
//   text reply shows in the contact's Conversation tab and pauses follow-up.
// - NFC cards "from Popl, Blinq, Dot": a card works only if its maker hasn't
//   locked it, and no brand is named.
// - "Ask a real person. We reply within 24 hours": no reply time.
// - The "Pricing" link under the questions sat outside NativeHidden, so the
//   iOS shell showed it (App Review 3.1.1).

import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import type { Browser } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { readFileSync } from "node:fs";
import { appCss, launchBrowser } from "./harness";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/faq",
  useSearchParams: () => new URLSearchParams(),
}));

const { default: FaqPage } = await import("@/app/faq/page");
const PAGE_CSS = ["src/app/home.css", "src/app/marketing.css"].map((f) => readFileSync(f, "utf8")).join("\n");
const SRC = readFileSync("src/app/faq/page.tsx", "utf8");

let browser: Browser;
let css: string;
let html: string;
beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
  html = renderToStaticMarkup(createElement(FaqPage));
}, 120_000);
afterAll(async () => { await browser?.close(); });

async function open(width: number) {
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
  const text = (e: Element) => (e.textContent ?? "").trim();
  const ld = JSON.parse(document.querySelector('script[type="application/ld+json"]')?.textContent ?? "{}");
  return {
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1s: all("h1").map(text),
    questions: all("article > h2").map(text),
    answered: all("article").filter((a) => text(a.querySelector("p") ?? a).length > 40).length,
    ldQuestions: (ld.mainEntity ?? []).map((q: { name: string }) => q.name),
    // Every group is a landmark with a name.
    groups: all("section[aria-labelledby]").map((s) => document.getElementById(s.getAttribute("aria-labelledby")!)?.textContent?.trim()),
    cta: all("a").filter((a) => /Create your free card/.test(text(a))).map((a) => a.getAttribute("href")),
    words: main.textContent ?? "",
    overflowing: all("h1, h2, h3, p, li")
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => text(e).slice(0, 40)),
    small: all(".mk-body, .mk-lede, .mk-link").filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).length,
    oldDecoration: main.querySelectorAll(".hp-kicker, .hp-soft, .rd-card-l, .rd-display, .rd-btn, [data-hp-head], .hp-page-hero").length,
    gradients: all("*").filter((e) => /gradient\(/.test(getComputedStyle(e).backgroundImage)).length,
  };
}

// What the old answers said that the product doesn't do, or promises nobody
// measures.
const NOT_TRUE = /full view history|viewer cities|photo, logo and colors|replies come back|registered sender|24 hours|real person|Popl|Blinq|\bDot\b|the moment it happens|few dollars/i;

describe("/faq is every question as a heading, on paper", () => {
  for (const width of [320, 390, 1440]) {
    it(`${width}px`, async () => {
      const page = await open(width);
      try {
        const m = await page.evaluate(measure);
        const at = `@${width}`;
        expect(m.doc, `${at}: sideways scroll`).toBeLessThanOrEqual(0);
        expect(m.h1s, at).toEqual(["Frequently asked questions"]);
        expect(m.questions.length, at).toBeGreaterThanOrEqual(18);
        expect(m.answered, `${at}: a question with no answer under it`).toBe(m.questions.length);
        expect(m.ldQuestions, `${at}: the structured data is the questions on the page`).toEqual(m.questions);
        expect(m.groups, at).toEqual(expect.arrayContaining(["Getting started", "Sharing your card", "Leads and follow-up", "Design and teams"]));
        expect(m.cta, at).toEqual(["/cards/new?src=faq_page"]);
        expect(m.words.match(NOT_TRUE)?.[0] ?? null, `${at}: an answer the product doesn't back`).toBeNull();
        expect(m.words, at).toMatch(/locked/);
        expect(m.words, at).toMatch(/when they've shared their details/);
        expect(m.overflowing.join(" | "), `${at}: words running out of their box`).toBe("");
        expect(m.small, `${at}: text under 15px`).toBe(0);
        expect(m.oldDecoration, `${at}: the old cards, kicker or hero glow`).toBe(0);
        expect(m.gradients, `${at}: a gradient`).toBe(0);
      } finally {
        await page.close();
      }
    }, 120_000);
  }
});

describe("/faq keeps selling out of the iOS shell", () => {
  it("the Pricing link sits inside NativeHidden", () => {
    expect(SRC).toMatch(/<NativeHidden><li><TextLink href="\/pricing">Pricing<\/TextLink><\/li><\/NativeHidden>/);
    // and no other /pricing link outside it
    expect(SRC.match(/href="\/pricing"/g)?.length).toBe(1);
  });
  it("every answer that names a price, a plan cost or Pro-only integrations is marked pricing", () => {
    const blocks = SRC.split(/\n\s*\{\n\s*q: /).slice(1);
    const pricey = blocks.filter((b) => /PRO_MONTHLY|PRO_ANNUAL|OFFICE_SEAT|FREE_LEADS_PER_MONTH|Switch to Free|integrationNames/.test(b.split(/\n\s*\},/)[0]));
    expect(pricey.length).toBe(5);
    for (const b of pricey) expect(b.split(/\n\s*\},/)[0], b.slice(0, 60)).toMatch(/pricing: true/);
  });
});
