// ── /compare and the six /compare/<x>-alternative pages, measured (step 12) ──
//
// Owner, 2026-12-24: every claim about another company must be checked on
// that company's live site, with "checked December 2026" on the page, and
// anything that can't be checked comes off. So each page now says only what
// the other company's own site lists, in words (no ticks or crosses), names
// the pages that were read, and puts SwiftCard's own features in a section of
// their own.
//
// What could go wrong:
// - a section is lost or doubles, or the table loses a row or a cell;
// - on a phone the table runs off the screen or a cell loses its company name;
// - the visible questions drift from the FAQPage JSON-LD Google reads;
// - a "Create your free card" button loses its src= (the per-page signup count);
// - a tick or a cross comes back.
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
  usePathname: () => "/compare",
  useSearchParams: () => new URLSearchParams(),
  notFound: () => { throw new Error("notFound"); },
}));

const { default: AlternativePage, generateStaticParams } = await import("@/app/compare/[slug]/page");
const { default: ComparePage } = await import("@/app/compare/page");
const PAGE_CSS = ["src/app/home.css", "src/app/marketing.css"].map((f) => readFileSync(f, "utf8")).join("\n");
const SLUGS = generateStaticParams().map((p: { slug: string }) => p.slug);

let browser: Browser;
let css: string;
const html: Record<string, string> = {};
beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
  for (const slug of SLUGS) html[slug] = renderToStaticMarkup(await AlternativePage({ params: Promise.resolve({ slug }) }));
  html.hub = renderToStaticMarkup(ComparePage());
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
  const table = main.querySelector("table.mk-vs");
  const ld = JSON.parse(document.querySelector("script[type='application/ld+json']")?.textContent ?? "{}");
  const tw = table?.getBoundingClientRect().width ?? 0;
  const cells = all("table.mk-vs tbody td");
  // The phone table keeps its header row for screen readers only (clipped to
  // a pixel), so words in it are not words running out of their box.
  const forReadersOnly = (e: Element) => {
    for (let n: Element | null = e; n && n !== main; n = n.parentElement) {
      if (n.classList.contains("sr-only") || getComputedStyle(n).clipPath !== "none") return true;
    }
    return false;
  };
  return {
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1s: all("h1").map(text),
    order: all("section").map((s) => s.id || s.getAttribute("aria-labelledby")),
    columns: all("table.mk-vs thead th").map(text),
    rows: all("table.mk-vs tbody tr").map((tr) => [...tr.children].map(text)),
    // On a phone each cell is a line of its own, named by its company.
    stacked: cells.length > 0 && cells.every((td) => td.getBoundingClientRect().width > tw * 0.9),
    namedCells: cells.filter((td) => getComputedStyle(td, "::before").content.includes(td.getAttribute("data-product") ?? "\u0000")).length,
    cellCount: cells.length,
    ticks: /[✓✗]/.test(main.textContent ?? ""),
    checked: (main.textContent ?? "").includes("Checked December 2026"),
    sourcesNote: text(main.querySelector("#side-by-side .mk-sample")),
    asked: all("#questions dt").map(text),
    answered: all("#questions dd").map(text),
    ldAsked: (ld.mainEntity ?? []).map((q: { name: string }) => q.name),
    ldAnswered: (ld.mainEntity ?? []).map((q: { acceptedAnswer: { text: string } }) => q.acceptedAnswer.text),
    creates: all("a").filter((a) => text(a) === "Create your free card").map((a) => a.getAttribute("href")),
    compareLinks: all("a[href^='/compare/']").map((a) => a.getAttribute("href")),
    overflowing: all("h1, h2, h3, dt, dd, p, th, td, li")
      .filter((e) => !forReadersOnly(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== "ellipsis")
      .map((e) => text(e).slice(0, 40)),
    small: all("table.mk-vs th, table.mk-vs td, #questions dd, .mk-body").filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).length,
    oldDecoration: main.querySelectorAll(".hp-fill, .hp-kicker, .hp-card, .rd-display, .rd-h2, .rd-btn, [data-hp-head], details").length,
  };
}

const DOMAIN: Record<string, string> = {
  "linktree-alternative": "linktr.ee", "popl-alternative": "popl.co", "blinq-alternative": "blinq.me",
  "hihello-alternative": "hihello.com", "mobilo-alternative": "mobilocard.com", "linq-alternative": "linqapp.com",
};

describe("the comparison pages say only what each company's site says", () => {
  it("six pages; Dot is down until its site can be read", () => {
    expect([...SLUGS].sort()).toEqual(Object.keys(DOMAIN).sort());
  });

  for (const width of [320, 390, 1440]) {
    it(`/compare/<x>-alternative @${width}px`, async () => {
      for (const slug of SLUGS) {
        const page = await open(width, html[slug]);
        try {
          const m = await page.evaluate(measure);
          const at = `${slug} @${width}`;
          expect(m.doc, `${at}: sideways scroll`).toBeLessThanOrEqual(0);
          expect(m.h1s.length, `${at}: one h1`).toBe(1);
          expect(m.order, at).toEqual(["compare-title", "side-by-side", "with-swiftcard", "switching", "questions", "more", "get-started"]);
          // Two columns of words, every cell filled, no ticks or crosses.
          expect(m.columns.slice(1), at).toEqual(["SwiftCard", expect.any(String)]);
          expect(m.rows.length, `${at}: rows`).toBeGreaterThanOrEqual(4);
          for (const r of m.rows) expect(r.every((c) => c.length > 0), `${at}: an empty cell in ${r[0]}`).toBe(true);
          expect(m.ticks, `${at}: a tick or a cross`).toBe(false);
          expect(m.checked, `${at}: "Checked December 2026"`).toBe(true);
          expect(m.sourcesNote, at).toContain(DOMAIN[slug]);
          expect(m.sourcesNote, at).toContain("checked in December 2026");
          if (width < 640) {
            expect(m.stacked, `${at}: the table stacks on a phone`).toBe(true);
            expect(m.namedCells, `${at}: each stacked cell names its company`).toBe(m.cellCount);
          } else {
            expect(m.stacked, `${at}: side by side on a wide screen`).toBe(false);
          }
          // What Google reads is what the visitor reads.
          expect(m.asked.length, at).toBeGreaterThanOrEqual(4);
          expect(m.ldAsked, `${at}: FAQPage JSON-LD questions`).toEqual(m.asked);
          expect(m.ldAnswered, `${at}: FAQPage JSON-LD answers`).toEqual(m.answered);
          // Both buttons count this page's signups, exactly as before.
          expect(m.creates, at).toEqual([`/cards/new?src=alt_${slug.replace(/-/g, "_")}`, `/cards/new?src=alt_${slug.replace(/-/g, "_")}`]);
          // Its siblings are linked, and Dot's old page is not.
          expect(m.compareLinks.length, at).toBe(SLUGS.length - 1);
          expect(m.compareLinks, at).not.toContain("/compare/dot-alternative");
          expect(m.overflowing.join(" | "), `${at}: words running out of their box`).toBe("");
          expect(m.small, `${at}: text under 15px`).toBe(0);
          expect(m.oldDecoration, `${at}: the old gradient headline, kicker, cards or accordions`).toBe(0);
        } finally {
          await page.close();
        }
      }
    }, 120_000);

    it(`/compare @${width}px`, async () => {
      const page = await open(width, html.hub);
      try {
        const m = await page.evaluate(measure);
        const at = `/compare @${width}`;
        expect(m.doc, `${at}: sideways scroll`).toBeLessThanOrEqual(0);
        expect(m.h1s, at).toEqual(["SwiftCard vs Linktree, Popl & Blinq"]);
        expect(m.order, at).toEqual(["compare-title", "side-by-side", "one-by-one", "get-started"]);
        expect(m.columns.slice(1), at).toEqual(["SwiftCard", "Linktree", "Popl", "Blinq"]);
        expect(m.rows.length, at).toBe(4);
        for (const r of m.rows) expect(r.every((c) => c.length > 0), `${at}: an empty cell in ${r[0]}`).toBe(true);
        expect(m.ticks, `${at}: a tick or a cross`).toBe(false);
        expect(m.checked, at).toBe(true);
        for (const d of ["linktr.ee", "popl.co", "blinq.me"]) expect(m.sourcesNote, at).toContain(d);
        if (width < 640) expect(m.namedCells, `${at}: each stacked cell names its company`).toBe(m.cellCount);
        expect([...m.compareLinks].sort(), at).toEqual(SLUGS.map((s: string) => `/compare/${s}`).sort());
        expect(m.creates, at).toEqual(["/cards/new", "/cards/new"]);
        expect(m.overflowing.join(" | "), `${at}: words running out of their box`).toBe("");
        expect(m.small, `${at}: text under 15px`).toBe(0);
        expect(m.oldDecoration, at).toBe(0);
      } finally {
        await page.close();
      }
    }, 60_000);
  }
});
