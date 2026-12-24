// ── /templates on paper, measured (2026-12 redesign, step 12) ────────────────
//
// The page is the AI card designer (two panels and four steps) and the six
// templates. The redesign moved it onto paper and fixed what it claimed:
// - the designer is a Pro feature, and the page never said so;
// - "Copy any card, exactly" and "a polished card in seconds" were not what
//   the designer promises (it redraws the design with your details, and you
//   review it before you keep it).
//
// What could go wrong: a template tile goes missing or stops being one
// button; the headline or a tile runs off a 320px phone; the old gradient
// border, icons in boxes or gradient headline come back; a claim creeps back.
//
// So this renders the page's server markup with the app's compiled CSS,
// home.css and marketing.css, and measures it at 320, 375 (one column), 390
// (two columns) and 1440.

import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import type { Browser } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { readFileSync } from "node:fs";
import { appCss, launchBrowser } from "./harness";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/templates",
  useSearchParams: () => new URLSearchParams(),
}));

const { default: TemplatesPage } = await import("@/app/templates/page");
const PAGE_CSS = ["src/app/home.css", "src/app/marketing.css"].map((f) => readFileSync(f, "utf8")).join("\n");

let browser: Browser;
let css: string;
let html: string;
beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
  html = renderToStaticMarkup(createElement(TemplatesPage));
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
  const text = (e: Element | null) => (e?.textContent ?? "").trim();
  const all = (sel: string) => [...main.querySelectorAll(sel)];
  return {
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1s: all("h1").map(text),
    label: text(main.querySelector("#ai-designer .mk-label")),
    order: all("section").map((s) => s.id || s.getAttribute("aria-labelledby")),
    panels: all(".mk-ai-panel h3").map(text),
    steps: all(".mk-ai-steps li").length,
    tiles: all("#templates button[aria-pressed]").map((b) => b.getAttribute("aria-label")),
    tileNames: all("#templates button[aria-pressed] .mk-h4").map(text),
    // Nothing inside a tile can take a tap or a Tab stop from the tile itself:
    // the card preview's own links sit inside an inert box.
    liveInTiles: all("#templates button[aria-pressed] a, #templates button[aria-pressed] button").filter((e) => !e.closest("[inert]")).length,
    inertPreviews: all("#templates button[aria-pressed] [inert]").length,
    cta: all("a").filter((a) => text(a) === "Get started").map((a) => a.getAttribute("href")),
    gradients: all("*").filter((e) => /gradient\(/.test(getComputedStyle(e).backgroundImage) && !e.closest("[inert]")).map((e) => e.className.toString().slice(0, 40)),
    words: main.textContent ?? "",
    overflowing: all("h1, h2, h3, p")
      .filter((e) => !e.closest("[inert]") && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== "ellipsis")
      .map((e) => text(e).slice(0, 40)),
    small: all(".mk-body, .mk-sample, .mk-ai-brief-item, .mk-lede").filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).length,
    oldDecoration: main.querySelectorAll(".hp-fill, .hp-kicker, .hp-card, .rd-display, .rd-h2, .rd-btn, [data-hp-head], .hp-ai-panel, .hp-ai-ico, .hp-ai-scan, .hp-feat-ico, .hp-track").length,
  };
}

describe("/templates is the AI designer and the six templates, on paper", () => {
  for (const width of [320, 375, 390, 1440]) {
    it(`${width}px`, async () => {
      const page = await open(width);
      try {
        const m = await page.evaluate(measure);
        const at = `@${width}`;
        expect(m.doc, `${at}: sideways scroll`).toBeLessThanOrEqual(0);
        expect(m.h1s, at).toEqual(["Your card, designed by AI."]);
        expect(m.label, `${at}: the designer says it is Pro`).toMatch(/on Pro/);
        expect(m.order, at).toEqual(["ai-designer", "templates"]);
        expect(m.panels, at).toEqual(["Create with AI", "Copy a card you like"]);
        expect(m.steps, at).toBe(4);
        expect(m.tiles.length, at).toBe(6);
        expect(m.tileNames, at).toEqual(["Classic Professional", "Modern Bold", "Photo First", "Local Business", "Luxury Minimal", "Logo First"]);
        expect(m.liveInTiles, `${at}: a control inside a tile`).toBe(0);
        expect(m.inertPreviews, `${at}: each card preview is inert`).toBe(6);
        expect(m.cta, at).toEqual(["/cards/new"]);
        expect(m.words, `${at}: a claim the designer doesn't make`).not.toMatch(/exactly|in seconds/i);
        expect(m.gradients, `${at}: a gradient on the page around the cards`).toEqual([]);
        expect(m.overflowing.join(" | "), `${at}: words running out of their box`).toBe("");
        expect(m.small, `${at}: text under 15px`).toBe(0);
        expect(m.oldDecoration, `${at}: the old gradient headline, icons in boxes, scan light or track`).toBe(0);
      } finally {
        await page.close();
      }
    }, 120_000);
  }
});
