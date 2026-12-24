// ── The template gallery never moves while the page is loading ──────────────
//
// /products/digital-cards opens with this gallery: six template tiles and a
// phone showing the one you pick. On a phone the tiles sit above the phone.
// They used to come AFTER the phone in the HTML and be moved above it with
// CSS order. A browser paints a long page before it has read all of it, so a
// paint mid-load showed the phone high up, then pushed it down as each row of
// tiles arrived. Lighthouse measured a 0.14 layout shift on that page
// (2026-12-24; Google counts over 0.1 as poor).
//
// So: the tiles come first in the HTML, a page cut off partway through the
// tiles has no phone in it yet (nothing on screen can be pushed down), on a
// computer the tiles are in their own column from the first byte, and the
// finished layout is unchanged: tiles above the phone on a phone, the phone
// in the left column on a computer.

import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import type { Browser } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement as h } from "react";
import { readFileSync } from "node:fs";
import { appCss, launchBrowser } from "./harness";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/products/digital-cards",
  useSearchParams: () => new URLSearchParams(),
}));

const { default: TemplateGallery } = await import("@/components/site/TemplateGallery");
const PAGE_CSS = ["src/app/home.css", "src/app/marketing.css"].map((f) => readFileSync(f, "utf8")).join("\n");
const MARKUP = renderToStaticMarkup(h(TemplateGallery));
const PHONE_LABEL = "Scroll on phone to view";

let browser: Browser;
let css: string;
beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
}, 120_000);
afterAll(async () => { await browser?.close(); });

async function open(width: number, body: string) {
  const phone = width < 1024;
  const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: phone, hasTouch: phone });
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<style>${css}</style><style>${PAGE_CSS}</style></head><body style="margin:0"><main class="hp"><div class="mk" style="padding:240px 20px 0">${body}</div></main></body></html>`,
    { waitUntil: "load" },
  );
  return page;
}

function columns() {
  const label = [...document.querySelectorAll("div")].find((d) => d.children.length === 1 && d.textContent?.trim() === "Scroll on phone to view")!;
  const phoneCol = label.parentElement!;
  const tileCol = document.querySelector("button[aria-pressed]")!.closest(".grid")!.parentElement!;
  const r = (e: Element) => e.getBoundingClientRect();
  return {
    tilesFirstInHtml: !!(tileCol.compareDocumentPosition(phoneCol) & Node.DOCUMENT_POSITION_FOLLOWING),
    sameGrid: tileCol.parentElement === phoneCol.parentElement,
    tiles: { top: Math.round(r(tileCol).top), left: Math.round(r(tileCol).left), bottom: Math.round(r(tileCol).bottom) },
    phone: { top: Math.round(r(phoneCol).top), left: Math.round(r(phoneCol).left) },
  };
}

describe("template gallery: no layout shift while loading", () => {
  it("the tiles come before the phone in the HTML", () => {
    const tiles = MARKUP.indexOf("aria-pressed");
    const phone = MARKUP.indexOf(PHONE_LABEL);
    expect(tiles).toBeGreaterThan(-1);
    expect(phone).toBeGreaterThan(-1);
    expect(tiles).toBeLessThan(phone);
  });

  it("a page cut off partway through the tiles has no phone to push down", async () => {
    // Everything up to the third tile: what a browser may paint mid-load.
    const third = MARKUP.split("<button").slice(0, 3).join("<button");
    const page = await open(390, third);
    const phoneThere = await page.evaluate((t) => document.body.textContent?.includes(t), PHONE_LABEL);
    await page.close();
    expect(phoneThere).toBe(false);
  });

  it("390px: the tiles sit above the phone", async () => {
    const page = await open(390, MARKUP);
    const c = await page.evaluate(columns);
    await page.close();
    expect(c.tilesFirstInHtml).toBe(true);
    expect(c.sameGrid).toBe(true);
    expect(c.phone.top).toBeGreaterThanOrEqual(c.tiles.bottom);
  });

  it("1440px: mid-load, the tiles are already in their own column, at their own size", async () => {
    // A computer is the other half. If the tiles were only ORDERED into the
    // right-hand column, then while the phone hadn't arrived yet they would
    // sit alone in the narrow left column, CardScaler's first-paint script
    // would size each card for that width, and they would jump right and
    // grow when the phone came in.
    const first = (body: string) => async () => {
      const page = await open(1440, body);
      const m = await page.evaluate(() => {
        const b = document.querySelector("button[aria-pressed]")!.getBoundingClientRect();
        return { left: Math.round(b.left), width: Math.round(b.width), height: Math.round(b.height) };
      });
      await page.close();
      return m;
    };
    const partial = await first(MARKUP.split("<button").slice(0, 3).join("<button"))();
    const full = await first(MARKUP)();
    expect(partial).toEqual(full);
  });

  it("1440px: the phone is the left column, beside the tiles", async () => {
    const page = await open(1440, MARKUP);
    const c = await page.evaluate(columns);
    await page.close();
    expect(c.phone.left).toBeLessThan(c.tiles.left);
    expect(Math.abs(c.phone.top - c.tiles.top)).toBeLessThan(40);
  });
});
