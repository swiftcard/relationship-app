// ── The eight /for pages, one template, measured (2026-12 redesign, step 11) ──
//
// Every /for/<profession> page is the same five parts (app/for/[slug]):
// 1. The headline with this profession's own sample SwiftCard.
// 2. "Sound familiar?" (three problems).
// 3. "Built for the way you work" (six ways they use it).
// 4. Questions.
// 5. One closing line.
// The redesign kept that structure and the words, and moved it onto paper.
//
// What could go wrong:
// - a section is lost or doubles;
// - the visible questions drift from the FAQPage JSON-LD Google reads;
// - a "Create your free card" button loses its src= (the per-page signup
//   count);
// - "See pricing" reaches the app;
// - a headline runs off a 320px phone.
//
// So this renders each page's server markup with the app's compiled CSS,
// home.css and marketing.css, and measures it at 320, 390 and 1440.

import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import type { Browser } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { appCss, launchBrowser } from "./harness";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/for/real-estate-agents",
  useSearchParams: () => new URLSearchParams(),
  notFound: () => { throw new Error("notFound"); },
}));

const { default: ForPage, generateStaticParams } = await import("@/app/for/[slug]/page");
const PAGE_CSS = ["src/app/home.css", "src/app/marketing.css"].map((f) => readFileSync(f, "utf8")).join("\n");
const SLUGS = generateStaticParams().map((p: { slug: string }) => p.slug);

let browser: Browser;
let css: string;
const html: Record<string, string> = {};
beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
  for (const slug of SLUGS) html[slug] = renderToStaticMarkup(await ForPage({ params: Promise.resolve({ slug }) }));
}, 120_000);
afterAll(async () => { await browser?.close(); });

async function open(width: number, body: string) {
  const phone = width < 1024;
  const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: phone, hasTouch: phone });
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<style>${css}</style><style>${PAGE_CSS}</style></head><body style="margin:0">${body}</body></html>`,
    { waitUntil: "load" },
  );
  await page.evaluate(() => document.fonts.ready);
  return page;
}

function measure() {
  const main = document.querySelector("main")!;
  const text = (e: Element | null) => (e?.textContent ?? "").trim();
  const all = (sel: string) => [...main.querySelectorAll(sel)];
  const sections = all("section");
  const closing = main.querySelector("section[aria-labelledby='get-started']");
  const ld = JSON.parse(document.querySelector("script[type='application/ld+json']")?.textContent ?? "{}");
  return {
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1s: all("h1").map(text),
    order: sections.map((s) => s.id || s.getAttribute("aria-labelledby")),
    pains: all("#pains li").length,
    scenes: all("#scenes li").length,
    asked: all("#questions dt").map(text),
    answered: all("#questions dd").map(text),
    ldAsked: (ld.mainEntity ?? []).map((q: { name: string }) => q.name),
    ldAnswered: (ld.mainEntity ?? []).map((q: { acceptedAnswer: { text: string } }) => q.acceptedAnswer.text),
    creates: all("a").filter((a) => text(a) === "Create your free card").map((a) => a.getAttribute("href")),
    pricing: all("a[href='/pricing']").map(text),
    closeTitle: text(closing?.querySelector("h2") ?? null),
    sample: all("figcaption").map(text),
    // A line the design ends with "…" on purpose (the sample email's subject,
    // as a mail app shows it) is not words running out of their box.
    overflowing: all("h1, h2, h3, dt, dd, p")
      .filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== "ellipsis")
      .map((e) => text(e).slice(0, 40)),
    small: all("#pains p, #scenes p, #questions dd").filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).length,
    oldDecoration: main.querySelectorAll(".hp-fill, .hp-kicker, .hp-card, .rd-display, .rd-h2, [data-hp-head], details").length,
    price: /\$\s?\d/.test(main.textContent ?? ""),
  };
}

describe("every /for page is the one template", () => {
  it("there are eight, and the four new professions are not built yet", () => {
    expect([...SLUGS].sort()).toEqual([
      "barbers-and-stylists", "car-salespeople", "contractors", "insurance-agents",
      "lawyers", "loan-officers", "photographers", "real-estate-agents",
    ]);
  });

  it("the best pain copy on the site is still there (plan: keep it)", () => {
    expect(html["real-estate-agents"]).toContain("The sign-in sheet lies");
    expect(html["car-salespeople"]).toContain("Be-backs don&#x27;t come back");
  });

  for (const width of [320, 390, 1440]) {
    it(`${width}px`, async () => {
      for (const slug of SLUGS) {
        const page = await open(width, html[slug]);
        try {
          const m = await page.evaluate(measure);
          const at = `${slug} @${width}`;
          expect(m.doc, `${at}: sideways scroll`).toBeLessThanOrEqual(0);
          expect(m.h1s.length, `${at}: one h1`).toBe(1);
          expect(m.order, at).toEqual(["for-title", "pains", "scenes", "questions", "get-started"]);
          expect(m.pains, `${at}: three problems`).toBe(3);
          expect(m.scenes, `${at}: six ways they use it`).toBe(6);
          // What Google reads is what the visitor reads.
          expect(m.asked.length, at).toBeGreaterThanOrEqual(5);
          expect(m.ldAsked, `${at}: FAQPage JSON-LD questions`).toEqual(m.asked);
          expect(m.ldAnswered, `${at}: FAQPage JSON-LD answers`).toEqual(m.answered);
          // Both "Create your free card" buttons count this page's signups.
          expect(m.creates.length, at).toBe(2);
          for (const href of m.creates) expect(href, at).toMatch(new RegExp(`^/cards/new\\?src=for_${slug.replace(/-/g, "_")}(&|$)`));
          // "See pricing" at the top and the end (NativeHidden renders it on
          // the web and nowhere in the app), and no price on the page.
          expect(m.pricing, at).toEqual(["See pricing", "See pricing"]);
          expect(m.price, `${at}: a price on a page the app shows`).toBe(false);
          expect(m.closeTitle, at).toBe("Your next client is one tap away.");
          expect(m.sample, `${at}: the made-up business is labeled`).toContain("Sample card");
          expect(m.overflowing.join(" | "), `${at}: words running out of their box`).toBe("");
          expect(m.small, `${at}: body text under 15px`).toBe(0);
          expect(m.oldDecoration, `${at}: the old gradient headline, kicker, cards or accordions`).toBe(0);
        } finally {
          await page.close();
        }
      }
    }, 120_000);
  }
});
