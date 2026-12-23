// ── /pricing on paper, measured (2026-12 redesign, step 9) ────────────────────
//
// What a source scan cannot see: a four-column comparison table squeezed onto
// a 320px phone (a value spilling out of its column, the page scrolling
// sideways), the plan names scrolling away from a 25-row table, the questions
// running into each other. So this renders the real page (app/pricing/page,
// server markup, which is the signed-out web page before hydration) with the
// app's compiled CSS, home.css and marketing.css, and measures it.

import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import type { Browser } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement as h } from "react";
import { readFileSync } from "node:fs";
import { appCss, launchBrowser } from "./harness";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/pricing",
  useSearchParams: () => new URLSearchParams(),
}));

const { default: PricingPage } = await import("@/app/pricing/page");
const { PLAN_COMPARE } = await import("@/components/site/plan-compare");
const { PRICING_FAQ } = await import("@/components/site/pricing-faq");
const PAGE_CSS = ["src/app/home.css", "src/app/marketing.css"].map((f) => readFileSync(f, "utf8")).join("\n");

let browser: Browser;
let css: string;
let html: string;
beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
  html = renderToStaticMarkup(h(PricingPage));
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

const ROWS = PLAN_COMPARE.reduce((n, g) => n + g.rows.length, 0);

describe("/pricing, measured", () => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    it(`${width}px`, async () => {
      const page = await open(width);
      try {
        const m = await page.evaluate(() => {
          const box = (e: Element) => e.getBoundingClientRect();
          const table = document.querySelector("table.mk-compare")!;
          const wrap = table.parentElement!;
          const h1 = document.querySelector("h1")!;
          const cells = [...table.querySelectorAll("td")];
          // A cell whose content is wider than the cell: a value spilling out.
          const spill = cells.filter((td) => td.scrollWidth > td.clientWidth + 1).map((td) => td.textContent);
          const tinyText = [...table.querySelectorAll("th, td")]
            .filter((e) => e.textContent?.trim())
            .map((e) => parseFloat(getComputedStyle(e).fontSize))
            .filter((px) => px < 13);
          const heads = [...table.querySelectorAll("thead th")].map((e) => e.textContent?.trim());
          const names = [...table.querySelectorAll("tbody th[scope='row']")];
          const lines = (e: Element) => {
            const r = document.createRange(); r.selectNodeContents(e);
            return new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size;
          };
          return {
            doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            h1: h1.textContent,
            h1Color: getComputedStyle(h1).color,
            tableOverflow: Math.round(box(table).width - box(wrap).width),
            heads,
            // How much of the table's width a feature name gets, and its depth.
            nameShare: Math.min(...names.map((n) => box(n).width / box(table).width)),
            nameLines: Math.max(...names.map(lines)),
            rows: table.querySelectorAll("tbody th[scope='row']").length,
            groups: table.querySelectorAll("tbody th[scope='colgroup']").length,
            spill,
            tinyText: tinyText.length,
            ticks: table.querySelectorAll(".mk-compare-yes").length,
            noMarks: table.querySelectorAll(".mk-compare-no").length,
            srIncluded: [...table.querySelectorAll(".sr-only")].filter((e) => e.textContent === "Included").length,
            faq: [...document.querySelectorAll("#questions dt")].map((e) => e.textContent),
            faqBoxes: [...document.querySelectorAll("#questions dl > div")].map((d) => { const r = box(d); return [Math.round(r.left), Math.round(r.top), Math.round(r.bottom)]; }),
            close: [...document.querySelectorAll("section[aria-labelledby='get-started'] a")].map((a) => [a.textContent, a.getAttribute("href")]),
            gone: document.querySelectorAll("[data-hp-head], .hp-fill, .sc-scroll-progress").length,
          };
        });
        expect(m.doc, "sideways scroll").toBeLessThanOrEqual(0);
        expect(m.h1).toBe("Free to start. Unlimited on Pro.");
        expect(m.h1Color).toBe("rgb(15, 23, 42)");
        // The table fits its column at every width; nothing spills out of a cell.
        expect(m.tableOverflow).toBeLessThanOrEqual(0);
        expect(m.spill).toEqual([]);
        expect(m.tinyText, "table text under 13px").toBe(0);
        expect(m.heads).toEqual(["Feature", "Free", "Pro", "Office"]);
        // A phone gives each feature the full width (four columns left it a
        // third and five lines deep at 390); wider screens are a real table.
        if (width < 640) expect(m.nameShare).toBeGreaterThan(0.95);
        else expect(m.nameShare).toBeLessThan(0.7);
        expect(m.nameLines, "a feature name wraps too deep").toBeLessThanOrEqual(width < 640 ? 3 : 2);
        expect(m.rows).toBe(ROWS);
        expect(m.groups).toBe(PLAN_COMPARE.length);
        // Every tick says "Included" to a screen reader.
        expect(m.srIncluded).toBe(m.ticks);
        expect(m.ticks + m.noMarks).toBeGreaterThan(0);
        // The questions: all of them, and none drawn over another.
        expect(m.faq).toEqual(PRICING_FAQ.map((f) => f.q));
        for (let i = 0; i < m.faqBoxes.length; i++) {
          for (let j = i + 1; j < m.faqBoxes.length; j++) {
            const [la, ta, ba] = m.faqBoxes[i], [lb, tb, bb] = m.faqBoxes[j];
            if (la === lb) expect(tb >= ba || ta >= bb, `questions ${i} and ${j} overlap`).toBe(true);
          }
        }
        expect(m.close).toEqual([["Create your free card", "/cards/new"]]);
        expect(m.gone, "the old hero reveal, gradient word or scroll bar").toBe(0);
      } finally {
        await page.close();
      }
    });
  }

  it.each([390, 1024])("keeps the plan names in view under the nav while the table scrolls (%ipx)", async (width) => {
    const page = await open(width);
    try {
      const m = await page.evaluate(async () => {
        const table = document.querySelector("table.mk-compare")!;
        const th = table.querySelector("thead th:nth-child(2)")!;
        // Scroll to the middle of the table.
        const r = table.getBoundingClientRect();
        window.scrollTo(0, scrollY + r.top + r.height / 2);
        await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
        const t = th.getBoundingClientRect();
        return { top: Math.round(t.top), bg: getComputedStyle(th).backgroundColor };
      });
      expect(m.top, "Free/Pro/Office pinned 64px down, under the nav").toBe(64);
      expect(m.bg).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    } finally {
      await page.close();
    }
  });

  // What Chromium itself hands a screen reader, not what the markup implies:
  // with the rows laid out as grids on a phone, it must still be one table,
  // every feature a row header, and three cells to each.
  it.each([390, 1440])("is still a table to a screen reader (%ipx)", async (width) => {
    const page = await open(width);
    try {
      const cdp = await page.context().newCDPSession(page);
      const { nodes } = (await cdp.send("Accessibility.getFullAXTree")) as { nodes: { role?: { value?: string }; name?: { value?: string }; ignored?: boolean }[] };
      const live = nodes.filter((n) => !n.ignored);
      const role = (r: string) => live.filter((n) => n.role?.value === r);
      expect(role("table").length).toBe(1);
      expect(role("columnheader").map((n) => n.name?.value)).toEqual(expect.arrayContaining(["Free", "Pro", "Office"]));
      expect(role("rowheader").length).toBe(ROWS);
      expect(role("cell").length).toBe(ROWS * 3);
    } finally {
      await page.close();
    }
  });
});
