// ── The nine product pages, one template, measured (2026-12 redesign, step 10) ─
//
// Every /products/<slug> page is the same six parts (app/products/[slug]): the
// problem as the headline and what it does, the real product, three
// specifics, how it connects to the rest, questions, and one closing line with
// one button. What can go wrong is a page drifting from that (a fourth
// specific, a lost section, the old "Ready to be unforgettable?" back on every
// page), a long headline or answer running off a phone, or a price reaching a
// page the iOS app also shows. So this renders each page's server markup with
// the app's compiled CSS, home.css and marketing.css, and measures it at 320,
// 390 and 1440.
//
// The demos are built from their own chunks (ProductDemos), so here each is
// the box that holds its place; the words around them are what is measured.
// The demos themselves are pinned by their own tests.

import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import type { Browser } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { appCss, launchBrowser } from "./harness";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/products/digital-cards",
  useSearchParams: () => new URLSearchParams(),
  notFound: () => { throw new Error("notFound"); },
}));

const { default: ProductPage, generateStaticParams } = await import("@/app/products/[slug]/page");
const PAGE_CSS = ["src/app/home.css", "src/app/marketing.css"].map((f) => readFileSync(f, "utf8")).join("\n");
const SLUGS = generateStaticParams().map((p) => p.slug);
const GET_OFFICE = "/cards/new?plan=office&interval=monthly&seats=";

let browser: Browser;
let css: string;
const html: Record<string, string> = {};
beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
  for (const slug of SLUGS) html[slug] = renderToStaticMarkup(await ProductPage({ params: Promise.resolve({ slug }) }));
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
  const sections = [...main.querySelectorAll("section")];
  const h = (sel: string) => [...main.querySelectorAll(sel)];
  const text = (e: Element | null) => (e?.textContent ?? "").trim();
  const closing = main.querySelector("section[aria-labelledby='get-started']");
  const overflowing = [...main.querySelectorAll("h1, h2, h3, dt, dd, p")]
    .filter((e) => e.scrollWidth > e.clientWidth + 1)
    .map((e) => text(e).slice(0, 40));
  const small = [...main.querySelectorAll("#specifics p, #connects p, #questions dd")]
    .map((e) => parseFloat(getComputedStyle(e).fontSize))
    .filter((px) => px < 15);
  return {
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1s: h("h1").map(text),
    label: text(main.querySelector("h1")?.previousElementSibling ?? null),
    order: sections.map((s) => s.id || s.getAttribute("aria-labelledby")),
    specifics: h("#specifics li").length,
    connects: h("#connects li").length,
    faq: h("#questions dt").length,
    emptyAnswers: h("#questions dd").filter((d) => !text(d)).length,
    pricing: h("a[href='/pricing']").map(text),
    closeTitle: text(closing?.querySelector("h2") ?? null),
    closeLinks: [...(closing?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href")),
    heroLinks: [...(sections[0]?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href")),
    overflowing,
    small: small.length,
    oldDecoration: main.querySelectorAll(".hp-fill, .hp-kicker, .hp-card, .rd-display, [data-hp-head]").length,
    price: /\$\s?\d/.test(main.textContent ?? ""),
  };
}

describe("every product page is the one template", () => {
  it("Teams says who it is for (owner, 2026-12-24)", () => {
    expect(html.teams).toContain("Built for brokerages, home-service companies and sales teams.");
  });

  it("there are nine", () => {
    expect(SLUGS.sort()).toEqual(["analytics", "digital-cards", "email-signatures", "integrations", "lead-capture", "swiftlinks", "teams", "wallet", "watch"]);
  });

  for (const width of [320, 390, 1440]) {
    it(`${width}px`, async () => {
      const titles = new Set<string>();
      for (const slug of SLUGS) {
        const page = await open(width, html[slug]);
        try {
          const m = await page.evaluate(measure);
          const at = `${slug} @${width}`;
          expect(m.doc, `${at}: sideways scroll`).toBeLessThanOrEqual(0);
          expect(m.h1s.length, `${at}: one h1`).toBe(1);
          expect(m.label, `${at}: the product's name over the headline`).toBeTruthy();
          expect(m.order, at).toEqual(["product-title", "specifics", "connects", "questions", "get-started"]);
          expect(m.specifics, `${at}: three specifics`).toBe(3);
          expect(m.connects, `${at}: how it connects`).toBeGreaterThanOrEqual(3);
          expect(m.faq, `${at}: questions`).toBeGreaterThanOrEqual(3);
          expect(m.emptyAnswers, at).toBe(0);
          // One quiet route to pricing (hidden in the app by NativeHidden,
          // which renders it on the web), and no price on the page.
          expect(m.pricing, at).toEqual(["Compare plans →"]);
          expect(m.price, `${at}: a price on a page the app shows`).toBe(false);
          // One closing line written for this page, one button (Teams: two).
          expect(m.closeTitle, at).not.toMatch(/Ready to be unforgettable/);
          titles.add(m.closeTitle);
          expect(m.closeLinks[0], at).toBe("/cards/new");
          if (slug === "teams") {
            expect(m.closeLinks.length).toBe(2);
            expect(m.closeLinks[1]).toContain(GET_OFFICE);
            expect(m.heroLinks.some((h) => h?.startsWith(GET_OFFICE)), `${at}: Get Office at the top`).toBe(true);
          } else {
            expect(m.closeLinks.length, at).toBe(1);
          }
          expect(m.overflowing, `${at}: words running out of their box`).toEqual([]);
          expect(m.small, `${at}: body text under 15px`).toBe(0);
          expect(m.oldDecoration, `${at}: the old gradient headline, eyebrow or cards`).toBe(0);
        } finally {
          await page.close();
        }
      }
      expect(titles.size, "every page has its own closing line").toBe(SLUGS.length);
    }, 120_000);
  }
});
