// ── The homepage hero, measured (2026-12 redesign, step 8a) ─────────────────
//
// The hero is the page's whole first impression and its one signup path, and
// what can go wrong is layout: the headline under the fixed nav, the name box
// too narrow to show a name, "See a real card" and the App Store badge a few
// pixels off each other, the frames' box running into the words beside it or
// off the screen, a sideways scroll on a 320px phone. None of that is visible
// to a source scan, so this renders the real hero (HomeHero, HeroClaim, the
// badge) with the app's compiled CSS and app/marketing.css, and measures it.
//
// The frames themselves are built in the browser after load (HomeLazy), so a
// static page holds their reserved box only. They are rendered here on their
// own and checked against the box they are drawn for.

import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import type { Browser } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement as h } from "react";
import { readFileSync } from "node:fs";
import { appCss, launchBrowser } from "./harness";
import { storeOsBoot } from "@/lib/store-os";
import { HERO_FRAMES_H, HERO_FRAMES_W } from "@/components/site/hero-frames-size";

process.env.NEXT_PUBLIC_APP_STORE_URL = "https://apps.apple.com/app/id6798875872";
process.env.NEXT_PUBLIC_PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=me.swiftcard.app";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

const { default: HomeHero } = await import("@/components/site/HomeHero");
const { default: HeroFrames, HeroFramesCompact } = await import("@/components/site/HeroFrames");
const MARKETING_CSS = readFileSync("src/app/marketing.css", "utf8");
const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const MAC_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";

let browser: Browser;
let css: string;
beforeAll(async () => { browser = await launchBrowser(); css = await appCss(); }, 120_000);
afterAll(async () => { await browser?.close(); });

async function open(width: number, body: string) {
  const phone = width < 1024;
  const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: phone, hasTouch: phone, userAgent: phone ? IPHONE_UA : MAC_UA });
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<script>${storeOsBoot({ apple: true, play: true })}</script>` +
      `<style>${css}</style><style>${MARKETING_CSS}</style></head><body style="margin:0">${body}</body></html>`,
    { waitUntil: "load" },
  );
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const WIDTHS = [320, 375, 390, 768, 1024, 1280, 1440];

describe("the hero at every width", () => {
  for (const width of WIDTHS) {
    it(`${width}px`, async () => {
      const page = await open(width, `<div class="mk">${renderToStaticMarkup(h(HomeHero))}</div>`);
      try {
        const m = await page.evaluate(() => {
          const r = (e: Element | null) => (e ? e.getBoundingClientRect() : null);
          const vis = (e: Element | null) => !!e && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().width > 0;
          const h1 = document.querySelector("h1")!;
          const form = document.querySelector("form.sc-claim")!;
          const input = form.querySelector<HTMLInputElement>("#hero-claim-name")!;
          const cta = document.querySelector<HTMLAnchorElement>("#hero-cta")!;
          const badge = [...document.querySelectorAll(".sc-store-apple, .sc-store-play, .sc-store-get")].find(vis) ?? null;
          const frames = document.querySelector(".sc-hero-frames");
          const desktopFig = frames?.closest("figure") ?? null;
          const compactFig = [...document.querySelectorAll("figure")].find((f) => f !== desktopFig) ?? null;
          const ruler = document.createElement("span");
          const is = getComputedStyle(input);
          ruler.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${is.fontWeight} ${is.fontSize}/${is.lineHeight} ${is.fontFamily}`;
          ruler.textContent = "Alex Morgan";
          document.body.appendChild(ruler);
          const needs = Math.ceil(ruler.getBoundingClientRect().width);
          ruler.remove();
          const hs = getComputedStyle(h1);
          return {
            vw: innerWidth,
            overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            h1: { top: r(h1)!.top, right: r(h1)!.right, size: hs.fontSize, weight: hs.fontWeight, color: hs.color, family: hs.fontFamily, text: h1.textContent },
            form: { left: r(form)!.left, right: r(form)!.right, inputW: r(input)!.width, needs },
            cta: { href: cta.getAttribute("href"), h: r(cta)!.height, top: r(cta)!.top, right: r(cta)!.right, text: cta.textContent!.trim() },
            badge: badge ? { h: r(badge)!.height, top: r(badge)!.top, right: r(badge)!.right } : null,
            desktop: vis(desktopFig) ? { box: r(frames)!.toJSON(), caption: desktopFig!.querySelector("figcaption")!.textContent } : null,
            compact: vis(compactFig) ? { box: r(compactFig!.firstElementChild)!.toJSON(), caption: compactFig!.querySelector("figcaption")!.textContent } : null,
            textRight: Math.max(r(h1)!.right, r(form)!.right, r(cta)!.right),
          };
        });

        expect(m.overflowX, "no sideways scroll").toBeLessThanOrEqual(0);
        // The headline: below the 65px nav, the display size, ink, Geist.
        expect(m.h1.text).toBe("Meet someone. Keep them.");
        expect(m.h1.top).toBeGreaterThanOrEqual(65 + 32);
        expect(m.h1.size).toBe(width >= 768 ? "56px" : "40px");
        expect(m.h1.weight).toBe("600");
        expect(m.h1.color).toBe("rgb(15, 23, 42)");
        expect(m.h1.family).toMatch(/Geist/i);
        // The name box: inside the page, wide enough for a real name.
        expect(m.form.left).toBeGreaterThanOrEqual(19.5);
        expect(m.form.right).toBeLessThanOrEqual(m.vw - 19.5);
        // From 375 up, as tests/render/hero-claim.test.ts has it: at 320 the
        // pill's "SwiftCard.me/" and button leave the field its 64px minimum
        // (as before the redesign), and a long name scrolls inside it.
        if (width >= 375) expect(m.form.inputW, `field ${m.form.inputW}px, "Alex Morgan" needs ${m.form.needs}px`).toBeGreaterThanOrEqual(m.form.needs);
        else expect(m.form.inputW).toBeGreaterThanOrEqual(64);
        // The quiet second action: the live demo card, at the badge's height.
        expect(m.cta.text).toBe("See a real card");
        expect(m.cta.href).toBe("/demo-realty");
        expect(m.cta.h).toBe(52);
        expect(m.cta.right).toBeLessThanOrEqual(m.vw - 19.5);
        if (width < 1024) {
          // Phones and tablets: the badge is here (the nav's is desktop-only)…
          expect(m.badge, "a phone sees the App Store badge in the hero").not.toBeNull();
          expect(m.badge!.h).toBe(m.cta.h);
          expect(m.badge!.right).toBeLessThanOrEqual(m.vw - 19.5);
          // …level with the button when they share a row (they wrap below ~375).
          if (Math.abs(m.badge!.top - m.cta.top) < 25) expect(Math.abs(m.badge!.top - m.cta.top)).toBeLessThanOrEqual(0.5);
          expect(m.desktop).toBeNull();
          expect(m.compact, "one screen under the words").not.toBeNull();
          expect(m.compact!.box.height).toBe(440);
          expect(m.compact!.box.right).toBeLessThanOrEqual(m.vw - 19.5);
          expect(m.compact!.caption).toBe("Sample card");
        } else {
          expect(m.badge, "desktop: the nav carries the badge, not the hero").toBeNull();
          expect(m.compact).toBeNull();
          expect(m.desktop, "the frames beside the words").not.toBeNull();
          const hf = width >= 1440 ? 1 : width >= 1280 ? 0.9 : 0.78;
          expect(m.desktop!.box.width).toBeCloseTo(560 * hf, 0);
          expect(m.desktop!.box.height).toBeCloseTo(600 * hf, 0);
          expect(m.desktop!.box.right).toBeLessThanOrEqual(m.vw - 31.5);
          expect(m.textRight, "the words never run under the frames").toBeLessThanOrEqual(m.desktop!.box.left - 24);
          expect(m.desktop!.caption).toBe("Sample card");
        }
      } finally { await page.close(); }
    });
  }

  it("the name box takes the site's blue focus ring, the button is the flat blue", async () => {
    const page = await open(390, `<div class="mk">${renderToStaticMarkup(h(HomeHero))}</div>`);
    try {
      const rest = await page.evaluate(() => {
        const btn = document.querySelector("form.sc-claim button[type=submit]")!;
        const cs = getComputedStyle(btn);
        return { pill: getComputedStyle(document.querySelector("form.sc-claim")!).boxShadow, bg: cs.backgroundColor, image: cs.backgroundImage, color: cs.color };
      });
      expect(rest.bg).toBe("rgb(20, 53, 159)");
      expect(rest.image).toBe("none");
      expect(rest.color).toBe("rgb(255, 255, 255)");
      expect(rest.pill).toBe("rgb(207, 197, 184) 0px 0px 0px 1px inset");
      await page.focus("#hero-claim-name");
      await page.waitForTimeout(400);
      const ring = await page.evaluate(() => getComputedStyle(document.querySelector("form.sc-claim")!).boxShadow);
      expect(ring).toContain("rgb(20, 53, 159) 0px 0px 0px 2px inset");
    } finally { await page.close(); }
  });
});

describe("the frames fit the box drawn for them", () => {
  it("desktop: the card, the saved contact and the notification all inside the stage, the words readable", async () => {
    const page = await open(1440, `<div class="mk">${renderToStaticMarkup(h(HeroFrames))}</div>`);
    try {
      const m = await page.evaluate(() => {
        const stage = document.querySelector<HTMLElement>(".mk > div")!;
        const s = stage.getBoundingClientRect();
        const kids = [...stage.children].map((c) => { const r = c.getBoundingClientRect(); return { left: r.left - s.left, top: r.top - s.top, right: r.right - s.left, bottom: r.bottom - s.top }; });
        const note = [...stage.querySelectorAll("p")].find((p) => p.textContent?.startsWith("New contact:"))!;
        const body = [...stage.querySelectorAll("p")].find((p) => p.textContent?.includes("shared their info with you"))!;
        return { w: s.width, h: s.height, kids, inert: stage.hasAttribute("inert"), hidden: stage.getAttribute("aria-hidden"), noteSize: getComputedStyle(note).fontSize, bodySize: getComputedStyle(body).fontSize, text: stage.textContent };
      });
      expect(m.w).toBe(HERO_FRAMES_W);
      expect(m.h).toBe(HERO_FRAMES_H);
      expect(m.kids.length).toBe(3);
      for (const k of m.kids) {
        expect(k.left).toBeGreaterThanOrEqual(0);
        expect(k.top).toBeGreaterThanOrEqual(0);
        expect(k.right).toBeLessThanOrEqual(HERO_FRAMES_W + 0.5);
        expect(k.bottom).toBeLessThanOrEqual(HERO_FRAMES_H + 0.5);
      }
      // A picture of the product: out of the tab order and the reading order.
      expect(m.inert).toBe(true);
      expect(m.hidden).toBe("true");
      expect(parseFloat(m.noteSize)).toBeGreaterThanOrEqual(13);
      expect(parseFloat(m.bodySize)).toBeGreaterThanOrEqual(13);
      // The sample identities, with the fictional addresses.
      expect(m.text).toContain("Alex Morgan");
      expect(m.text).toContain("New contact: Sarah Chen");
      expect(m.text).toContain("alex@coastline.example");
    } finally { await page.close(); }
  });

  it("phone: the card and the notification inside a 350px panel", async () => {
    const page = await open(390, `<div class="mk" style="padding:0 20px"><div style="position:relative;height:440px;overflow:hidden">${renderToStaticMarkup(h(HeroFramesCompact))}</div></div>`);
    try {
      const m = await page.evaluate(() => {
        const panel = document.querySelector<HTMLElement>(".mk > div")!;
        const p = panel.getBoundingClientRect();
        const pic = panel.querySelector("[inert]")!;
        return [...pic.children].map((c) => { const r = c.getBoundingClientRect(); return { left: r.left - p.left, right: r.right - p.left, top: r.top - p.top }; });
      });
      expect(m.length).toBe(2);
      for (const k of m) {
        expect(k.left).toBeGreaterThanOrEqual(0);
        expect(k.right).toBeLessThanOrEqual(350.5);
        expect(k.top).toBeGreaterThanOrEqual(0);
        expect(k.top).toBeLessThan(440);
      }
    } finally { await page.close(); }
  });
});
