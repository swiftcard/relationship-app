// ── The marketing nav and footer on paper, measured ─────────────────────────
//
// Step 7 of the 2026-12 redesign moved the nav from a graphite bar to cream
// glass and gave every marketing page one cream footer. What can go wrong is
// layout, which a source scan can't see: the bar's right-hand cluster (store
// badge, Log in, Get started free) running off a 1024px screen, the phone bar's
// logo, Get started and menu button not fitting in 320px, a footer link too
// small to tap. So this renders both in Chromium with the real CSS and
// measures them at the widths people use.

import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import type { Browser } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement as h } from "react";
import { readFileSync } from "node:fs";
import { appCss, launchBrowser } from "./harness";
import { storeOsBoot } from "@/lib/store-os";

// The badge module reads the store URLs at import time; with both stores live
// each device is shown its own badge (a Mac here: the App Store one).
process.env.NEXT_PUBLIC_APP_STORE_URL = "https://apps.apple.com/app/id6798875872";
process.env.NEXT_PUBLIC_PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=me.swiftcard.app";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

const { default: SiteNav } = await import("@/components/site/SiteNav");
const { default: SiteFooter } = await import("@/components/site/SiteFooter");
const MARKETING_CSS = readFileSync("src/app/marketing.css", "utf8");
const MAC_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";

let browser: Browser;
let css: string;
beforeAll(async () => { browser = await launchBrowser(); css = await appCss(); }, 120_000);
afterAll(async () => { await browser?.close(); });

async function open(width: number, body: string) {
  const phone = width < 768;
  const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: phone, hasTouch: phone, userAgent: phone ? undefined : MAC_UA });
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<script>${storeOsBoot({ apple: true, play: true })}</script>` +
      `<style>${css}</style><style>${MARKETING_CSS}</style></head><body style="margin:0">${body}</body></html>`,
    { waitUntil: "load" },
  );
  await page.evaluate(() => document.fonts.ready);
  return page;
}

describe("the nav fits and reads at every width", () => {
  for (const width of [320, 375, 390, 1024, 1280, 1440]) {
    it(`${width}px`, async () => {
      const page = await open(width, renderToStaticMarkup(h(SiteNav)) + `<main style="height:1200px"></main>`);
      try {
        const m = await page.evaluate(() => {
          const hdr = document.querySelector<HTMLElement>("header.sc-site-nav")!;
          const vis = (e: Element) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && !e.closest(".invisible"); };
          // The bar's own controls, not the closed dropdown panels.
          const controls = [...hdr.querySelectorAll("nav > * a, nav > * button, nav > a")].filter(vis).map((e) => {
            const r = e.getBoundingClientRect();
            return { t: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 40), left: r.left, right: r.right, h: r.height, color: getComputedStyle(e).color };
          });
          return {
            h: hdr.getBoundingClientRect().height,
            bg: getComputedStyle(hdr).backgroundColor,
            borderBottom: getComputedStyle(hdr).borderBottomColor,
            controls, vw: innerWidth,
            overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        expect(m.h).toBeLessThanOrEqual(65);
        expect(m.bg).toBe("rgba(250, 247, 242, 0.92)");
        expect(m.borderBottom).toBe("rgb(228, 221, 212)");
        expect(m.overflowX).toBeLessThanOrEqual(0);
        const labels = m.controls.map((c) => c.t);
        if (width < 1024) {
          expect(labels).toEqual(expect.arrayContaining(["Get started", "Open menu"]));
        } else {
          for (const l of ["Home", "Products", "Solutions", "Resources", "Pricing", "Log in", "Get started free"]) expect(labels).toContain(l);
          expect(labels.some((l) => /App Store/.test(l)), "the store badge is in the desktop bar").toBe(true);
        }
        for (const c of m.controls) {
          expect(c.left, `${c.t} starts off screen`).toBeGreaterThanOrEqual(0);
          expect(c.right, `${c.t} runs off screen`).toBeLessThanOrEqual(m.vw);
          if (c.t !== "SwiftCard") expect(c.h, `${c.t} is ${c.h}px tall`).toBeGreaterThanOrEqual(40);
        }
        const getStarted = m.controls.find((c) => c.t.startsWith("Get started"))!;
        expect(getStarted.color).toBe("rgb(255, 255, 255)");
        const pricing = m.controls.find((c) => c.t === "Pricing");
        if (pricing) expect(pricing.color).toBe("rgb(51, 65, 85)");
      } finally { await page.close(); }
    });
  }
});

describe("the footer is cream, readable and easy to tap", () => {
  for (const width of [320, 390, 1440]) {
    it(`${width}px`, async () => {
      const page = await open(width, renderToStaticMarkup(h(SiteFooter)));
      try {
        const m = await page.evaluate(() => {
          const f = document.querySelector<HTMLElement>("footer.sc-site-footer")!;
          const links = [...f.querySelectorAll<HTMLAnchorElement>("a.mk-footer-link")].map((a) => { const r = a.getBoundingClientRect(); return { t: a.textContent!.trim(), h: r.height, right: r.right, color: getComputedStyle(a).color, size: getComputedStyle(a).fontSize }; });
          const titles = [...f.querySelectorAll(".mk-footer-title")].map((p) => ({ t: p.textContent, color: getComputedStyle(p).color, transform: getComputedStyle(p).textTransform }));
          return { bg: getComputedStyle(f).backgroundColor, links, titles, vw: innerWidth, overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        expect(m.bg).toBe("rgb(243, 238, 230)");
        expect(m.overflowX).toBeLessThanOrEqual(0);
        expect(m.titles.map((t) => t.t)).toEqual(["Product", "Solutions", "Who it's for", "Resources"]);
        for (const t of m.titles) { expect(t.color).toBe("rgb(15, 23, 42)"); expect(t.transform).toBe("none"); }
        expect(m.links.length).toBeGreaterThan(30);
        for (const l of m.links) {
          expect(l.h, `${l.t} is ${l.h}px tall`).toBeGreaterThanOrEqual(24);
          expect(l.right, `${l.t} runs off screen`).toBeLessThanOrEqual(m.vw);
          expect(l.size).toBe("15px");
          expect(l.color).toBe("rgb(51, 65, 85)");
        }
      } finally { await page.close(); }
    });
  }
});
