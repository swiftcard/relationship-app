// ── /press and /testimonials ("Why SwiftCard") on paper, measured ────────────
//
// 2026-12 redesign, step 12. Owner, 2026-12-24: no invented quotes, names,
// logos, numbers or press mentions; About, Contact and Press are about the
// company, Swift Card Inc., with no founder named or pictured and no personal
// contact; no fake statistics anywhere.
//
// - /press lost the founder story ("started in a classroom", "its founder, a
//   college student"), the offer of founder interviews and a founder photo,
//   and "We reply to press within 24 hours". Its App Store date is Apple's own
//   (lookup releaseDate 2026-09-02, checked 2026-12-24). "Web: summer 2026"
//   is gone: no record says when the site went public.
// - /testimonials lost its "Free / 1 tap / No app / Cancel" tiles (stat-styled
//   with no measurement behind them, and billing words in the iOS shell). The
//   one proof left is Apple's own reviews, and the section that shows them
//   still says they're a selection.
//
// Each page's server markup is rendered with the app's compiled CSS, home.css
// and marketing.css, and measured at 320, 390 and 1440.

import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import type { Browser } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement, type ReactElement } from "react";
import { readFileSync } from "node:fs";
import { appCss, launchBrowser } from "./harness";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/press",
  useSearchParams: () => new URLSearchParams(),
}));
// The reviews section is an async server component that reads Apple's feed;
// on the page it is stood in for, and below it is rendered on its own with
// clearly fake fixtures (never a request to Apple from a test).
vi.mock("@/components/site/AppStoreReviews", () => ({ default: () => null }));
vi.mock("@/lib/app-store-reviews", () => ({
  MIN_DISPLAY_RATING: 4.5,
  fetchAppStoreReviews: async () => [
    { id: "t1", rating: 5, title: "TEST fixture title", body: "TEST fixture review text, used only to measure the layout of this section.", author: "TEST reviewer A" },
    { id: "t2", rating: 5, title: "", body: "TEST fixture review text two.", author: "TEST reviewer B" },
  ],
  fetchAppStoreRating: async () => ({ average: 4.8, count: 9 }),
}));

const { default: PressPage } = await import("@/app/press/page");
const { default: WhyPage } = await import("@/app/testimonials/page");
const { default: AppStoreReviews } = await vi.importActual<{ default: () => Promise<ReactElement | null> }>("@/components/site/AppStoreReviews");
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
  const root = document.querySelector("main") ?? document.body;
  const all = (sel: string) => [...root.querySelectorAll(sel)];
  const text = (e: Element) => (e.textContent ?? "").trim();
  return {
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1s: all("h1").map(text),
    sections: all("section").map((s) => s.id || s.getAttribute("aria-labelledby")),
    words: root.textContent ?? "",
    mailto: [...new Set(all("a[href^='mailto:']").map((a) => a.getAttribute("href")))],
    blockquotes: all("blockquote").length,
    cta: all("a").filter((a) => /Create your free card/.test(text(a))).map((a) => a.getAttribute("href")),
    overflowing: all("h1, h2, h3, p, dt, dd, li")
      .filter((e) => e.scrollWidth > e.clientWidth + 1 && !/line-clamp/.test(e.className))
      .map((e) => text(e).slice(0, 40)),
    small: all(".mk-body, .mk-lede, .mk-link, .mk-sample").filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).length,
    oldDecoration: root.querySelectorAll(".hp-fill, .hp-kicker, .hp-card, .hp-soft, .hp-page-hero, .rd-display, .rd-h2, .rd-btn, .rd-eyebrow, [data-hp-head]").length,
    gradients: all("*").filter((e) => /gradient\(/.test(getComputedStyle(e).backgroundImage)).length,
  };
}

// A founder, a promise nobody measures, a statistic nobody measured, or a
// quote or mention nobody gave. ("founders" as an audience would be fine.)
const NEVER = /\bfounder\b|founded by|college student|classroom|interview|24 hours|summer 2026|\b\d[\d,.]*\+?\s*(users|customers|downloads|cards created|teams)\b|as seen in|featured in|trusted by|1 tap\b|60 seconds/i;

const PAGES = [
  { name: "/press", Page: PressPage, h1: "Press & media kit", order: ["press-title", "facts", "what-it-does", "logo", "screenshots", "boilerplate", "contact"], cta: [] as string[] },
  { name: "/testimonials", Page: WhyPage, h1: "Built for people who never want to lose a contact.", order: ["why-title", "use-cases", "get-started"], cta: ["/cards/new"] },
];

for (const { name, Page, h1, order, cta } of PAGES) {
  describe(`${name} on paper, with nothing invented`, () => {
    const html = renderToStaticMarkup(createElement(Page));
    for (const width of [320, 390, 1440]) {
      it(`${width}px`, async () => {
        const page = await open(html, width);
        try {
          const m = await page.evaluate(measure);
          const at = `${name}@${width}`;
          expect(m.doc, `${at}: sideways scroll`).toBeLessThanOrEqual(0);
          expect(m.h1s, at).toEqual([h1]);
          expect(m.sections, at).toEqual(order);
          expect(m.words.match(NEVER)?.[0] ?? null, `${at}: a founder, a promise, a statistic or a mention`).toBeNull();
          expect(m.blockquotes, `${at}: something dressed as a quote`).toBe(0);
          expect(m.mailto.filter((h) => h !== "mailto:hello@swiftcard.me"), `${at}: an email other than the company inbox`).toEqual([]);
          expect(m.cta, at).toEqual(cta);
          expect(m.overflowing.join(" | "), `${at}: words running out of their box`).toBe("");
          expect(m.small, `${at}: text under 15px`).toBe(0);
          expect(m.oldDecoration, `${at}: the old gradient headline, kicker, cards or hero glow`).toBe(0);
          expect(m.gradients, `${at}: a gradient`).toBe(0);
          if (name === "/press") {
            expect(m.words, at).toContain("Swift Card Inc.");
            expect(m.words, `${at}: the App Store date Apple gives`).toContain("September 2, 2026");
            // The App Store screenshots carry made-up names and numbers (a
            // dashboard showing 4,336 views); the page says so.
            expect(m.words, `${at}: the screenshots' numbers are labelled sample data`).toMatch(/sample data/);
          }
        } finally {
          await page.close();
        }
      }, 120_000);
    }
  });
}

describe("the App Store reviews section, on paper, still says it's a selection", () => {
  for (const width of [320, 1440]) {
    it(`${width}px`, async () => {
      const el = await AppStoreReviews();
      expect(el).not.toBeNull();
      const html = `<div class="mk">${renderToStaticMarkup(el!)}</div>`;
      const page = await open(html, width);
      try {
        const m = await page.evaluate(() => ({
          doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          words: document.body.textContent ?? "",
          cards: document.querySelectorAll("#app-store-reviews li.mk-panel").length,
          small: [...document.querySelectorAll(".mk-body, .mk-sample")].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).length,
          old: document.querySelectorAll(".hp-fill, .hp-kicker, .hp-card, .rd-h2, .rd-btn, [data-hp-head]").length,
        }));
        const at = `reviews@${width}`;
        expect(m.doc, at).toBeLessThanOrEqual(0);
        expect(m.cards, at).toBe(2);
        expect(m.words, `${at}: Apple's own score and count`).toMatch(/4\.8 on the App Store, across 9 ratings/);
        expect(m.words, `${at}: the disclosure`).toMatch(/shown here when they're rated 4\.5 stars or higher/);
        expect(m.words, `${at}: the disclosure`).toMatch(/The score above is Apple's own, across every rating/);
        expect(m.small, `${at}: text under 15px`).toBe(0);
        expect(m.old, at).toBe(0);
      } finally {
        await page.close();
      }
    }, 120_000);
  }
});
