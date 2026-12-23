// ── The homepage's How it works and pain sections, measured (2026-12, step 8b) ──
//
// What can go wrong here is layout, which no source scan sees: the three How it
// works scenes squeezed into thirds of a tablet (at 768 the first phone was cut
// off and the notification's title truncated, found while building this), a
// pain section's words and its screen landing on top of each other, the whole
// dashboard shrunk onto a phone instead of the one readable piece meant for it,
// a sideways scroll at 320. So this renders the real homepage (app/page.tsx,
// server markup, with the app's compiled CSS, home.css and marketing.css) and
// measures the sections; then the two small replicas a phone sees on their own
// (the follow-up panel and the dashboard's Traffic box) at phone widths.
//
// The scenes, phones and dashboard are built in the browser after load
// (HomeLazy), so in the server markup each is the box that holds its place;
// the boxes are what decide the layout, and they are what is measured.

import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import type { Browser } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement as h } from "react";
import { readFileSync } from "node:fs";
import { appCss, launchBrowser } from "./harness";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

const { default: Home } = await import("@/app/page");
const { default: FollowUpDemo } = await import("@/components/site/FollowUpDemo");
const { DashboardTrafficDemo } = await import("@/components/site/DashboardDemo");
const PAGE_CSS = ["src/app/home.css", "src/app/marketing.css"].map((f) => readFileSync(f, "utf8")).join("\n");

let browser: Browser;
let css: string;
let homeHtml: string;
beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
  homeHtml = renderToStaticMarkup(h(Home));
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

const PAINS: [id: string, links: string[]][] = [
  ["your-card", ["/products/digital-cards", "/templates"]],
  ["their-details", ["/products/lead-capture"]],
  ["follow-up", ["/products/lead-capture"]],
  ["views", ["/products/analytics", "/preview"]],
  ["contacts", ["/products/integrations"]],
];

describe("How it works and the five pain sections", () => {
  for (const width of [320, 390, 768, 900, 1024, 1440]) {
    it(`${width}px`, async () => {
      const page = await open(width, homeHtml);
      try {
        const m = await page.evaluate((pains) => {
          const box = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
          const shown = (e: Element | null) => !!e && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().width > 0;
          const steps = [...document.querySelectorAll("#how-it-works ol > li")].map((li) => ({
            li: box(li),
            stage: box(li.querySelector(":scope > div[aria-hidden]")!),
            words: box(li.querySelector(":scope > div:last-child")!),
            title: li.querySelector("h3")?.textContent,
          }));
          const sections = pains.map(([id]) => {
            const sec = document.getElementById(id)!;
            const h2 = sec.querySelector("h2")!;
            const hs = getComputedStyle(h2);
            const row = h2.closest(".grid");
            const kids = row && row.children.length === 2 ? [...row.children].map(box) : null;
            return {
              id,
              labelled: sec.getAttribute("aria-labelledby") === h2.id,
              h2: { color: hs.color, weight: hs.fontWeight, size: parseFloat(hs.fontSize) },
              links: [...sec.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
              row: kids ? { text: kids[0], visual: kids[1] } : null,
              overflow: sec.scrollWidth - sec.clientWidth,
            };
          });
          const views = document.getElementById("views")!;
          return {
            docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            steps,
            sections,
            dashboard: shown(views.querySelector(".hidden.md\\:block")),
            traffic: shown(views.querySelector(".md\\:hidden")),
            pulses: document.querySelectorAll(".hp-pulse").length,
          };
        }, PAINS);

        expect(m.docOverflow, "sideways scroll").toBeLessThanOrEqual(0);

        // How it works: three steps, each over a 272px stage.
        expect(m.steps.map((s) => s.title)).toEqual(["Share your card.", "They save you and send theirs.", "SwiftCard follows up."]);
        expect(m.pulses, "the pulse rings left with the redesign").toBe(0);
        for (const s of m.steps) {
          expect(Math.round(s.stage.h)).toBe(272);
          expect(s.stage.l).toBeGreaterThanOrEqual(s.li.l - 0.5);
          expect(s.words.r).toBeLessThanOrEqual(s.li.r + 0.5);
        }
        if (width >= 1024) {
          // One row of three, wide enough for the scenes (drawn for ~300px).
          for (const s of m.steps) {
            expect(Math.abs(s.stage.t - m.steps[0].stage.t)).toBeLessThan(1);
            expect(s.stage.w).toBeGreaterThanOrEqual(280);
            expect(s.words.t).toBeGreaterThanOrEqual(s.stage.b);
          }
        } else if (width >= 768) {
          // A tablet: each step a row, the 340px scene with its words beside it.
          for (const [i, s] of m.steps.entries()) {
            expect(Math.round(s.stage.w)).toBe(340);
            expect(s.words.l - s.stage.r).toBeGreaterThanOrEqual(24);
            if (i) expect(s.li.t).toBeGreaterThanOrEqual(m.steps[i - 1].li.b);
          }
        } else {
          // A phone: stacked, the scene the full width, its words under it.
          for (const s of m.steps) {
            expect(Math.abs(s.stage.w - s.li.w)).toBeLessThan(1);
            expect(s.words.t).toBeGreaterThanOrEqual(s.stage.b);
          }
        }

        // The pain sections: each named by its ink headline, each with its
        // "how it works" link, none overflowing.
        for (const [i, sec] of m.sections.entries()) {
          expect(sec.labelled, sec.id).toBe(true);
          expect(sec.h2.color, sec.id).toBe("rgb(15, 23, 42)");
          expect(sec.h2.weight, sec.id).toBe("600");
          expect(sec.links, sec.id).toEqual(PAINS[i][1]);
          expect(sec.overflow, sec.id).toBeLessThanOrEqual(0);
        }
        // Words and screen side by side from 768 (the follow-up row mirrored),
        // the screen under the words on a phone; never on top of each other.
        for (const id of ["their-details", "follow-up", "contacts"]) {
          const { row } = m.sections.find((s) => s.id === id)!;
          expect(row, id).not.toBeNull();
          if (width >= 768) {
            if (id === "follow-up") expect(row!.visual.r, id).toBeLessThanOrEqual(row!.text.l - 24);
            else expect(row!.visual.l, id).toBeGreaterThanOrEqual(row!.text.r + 24);
          } else {
            expect(row!.visual.t, id).toBeGreaterThanOrEqual(row!.text.b);
          }
        }

        // The whole dashboard from 768; below it, only the Traffic box.
        expect(m.dashboard).toBe(width >= 768);
        expect(m.traffic).toBe(width < 768);
      } finally {
        await page.close();
      }
    });
  }
});

describe("the replicas a phone sees, at full size", () => {
  // Inside the page's own gutters: the .mk container the sections use.
  const inPage = (inner: string) => `<div class="mk"><div class="mk-container">${inner}</div></div>`;

  for (const width of [320, 375, 390]) {
    it(`the follow-up panel fits a ${width}px phone and stays readable`, async () => {
      const page = await open(width, inPage(renderToStaticMarkup(h(FollowUpDemo))));
      try {
        const m = await page.evaluate(() => {
          const root = document.querySelector(".mk-container > [inert]")!;
          const holder = root.parentElement!.getBoundingClientRect();
          const r = root.getBoundingClientRect();
          const sizes = [...root.querySelectorAll("p, span")].filter((e) => e.textContent?.trim()).map((e) => ({ t: e.textContent!.trim(), px: parseFloat(getComputedStyle(e).fontSize) }));
          const spill = [...root.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > r.right + 0.5).length;
          return { inert: root.hasAttribute("inert"), hidden: root.getAttribute("aria-hidden"), within: r.left >= holder.left - 0.5 && r.right <= holder.right + 0.5, spill, sizes };
        });
        expect(m.inert).toBe(true);
        expect(m.hidden).toBe("true");
        expect(m.within).toBe(true);
        expect(m.spill).toBe(0);
        for (const s of m.sizes) expect(s.px, s.t).toBeGreaterThanOrEqual(s.t === "PRO" ? 10 : 11);
        expect(m.sizes.map((s) => s.t)).toEqual(expect.arrayContaining(["Email automation", "On · Medium · auto-sending emails", "PRO", "Automatic texts to this contact, on a cadence you pick"]));
      } finally {
        await page.close();
      }
    });

    it(`the dashboard's Traffic box fits a ${width}px phone`, async () => {
      const page = await open(width, inPage(renderToStaticMarkup(h(DashboardTrafficDemo))));
      try {
        const m = await page.evaluate(() => {
          const root = document.querySelector("[data-sc-theme]")!;
          const holder = root.parentElement!.getBoundingClientRect();
          const r = root.getBoundingClientRect();
          const spill = [...root.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > r.right + 0.5).length;
          const tiles = [...root.querySelectorAll("p")].map((p) => p.textContent);
          return { within: r.left >= holder.left - 0.5 && r.right <= holder.right + 0.5, spill, tiles, doc: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        expect(m.within).toBe(true);
        expect(m.spill).toBe(0);
        expect(m.doc).toBeLessThanOrEqual(0);
        expect(m.tiles).toEqual(expect.arrayContaining(["SwiftCard views", "Swift Links views"]));
      } finally {
        await page.close();
      }
    });
  }
});
