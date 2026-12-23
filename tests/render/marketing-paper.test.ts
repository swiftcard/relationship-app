// ── The marketing design system, measured ───────────────────────────────────
//
// tests/marketing-design-system.test.ts reads app/marketing.css as text. This
// renders the shared pieces (components/site/paper) in Chromium with the app's
// real compiled Tailwind plus marketing.css, at a phone and a desktop width,
// and measures what a visitor gets: the type scale, the section rhythm, the
// colours, 48px tap targets, a visible focus ring in the marketing blue, no
// sideways scroll, and Geist as the font actually used. It also checks the
// pieces stay inert outside `.mk`, which is what keeps them off the app.

import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement as h } from "react";
import { readFileSync } from "node:fs";
import { appCss } from "./harness";

const paper = await import("@/components/site/paper");
const { PaperMain, Section, SectionHeader, ButtonLink, TextLink, Frame, Specifics, FeatureRow, ClosingCta } = paper;

const MARKETING_CSS = readFileSync("src/app/marketing.css", "utf8");

function specimen() {
  return h(PaperMain, null,
    h(Section, { labelledBy: "hero" },
      h(SectionHeader, { as: "h1", id: "hero", label: "SwiftCard", title: "Meet someone. Keep them.", lede: "Your digital business card saves you to their phone in one tap." }),
      h("div", { className: "mt-8 flex flex-wrap items-center gap-4" },
        h(ButtonLink, { href: "/cards/new?src=hero", size: "lg" }, "Create your free card"),
        h(ButtonLink, { href: "/demo-realty", variant: "secondary" }, "See a real card"),
        h(TextLink, { href: "/products/lead-capture" }, "How it works"),
      ),
    ),
    h(Section, { tone: "white", labelledBy: "feature" },
      h(FeatureRow, {
        id: "feature", label: "Lead capture", title: "Get their number back, not just give yours.",
        body: "Every card asks for their details in return.", link: { href: "/products/lead-capture", label: "How it works" },
        visual: h(Frame, { kind: "phone" }, h("div", { style: { height: 420 } })),
      }),
      h("h3", { className: "mk-h3 mt-16" }, "A smaller heading"),
      h(Specifics, { items: [{ title: "One", body: "First." }, { title: "Two", body: "Second." }, { title: "Three", body: "Third." }] }),
    ),
    h(ClosingCta, { title: "Get their details back, every time.", action: { href: "/cards/new?src=closing", label: "Create your free card" } }),
  );
}

let browser: Browser;
beforeAll(async () => { browser = await chromium.launch(); });
afterAll(async () => { await browser?.close(); });

async function open(width: number, body: string): Promise<Page> {
  const css = await appCss();
  const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: width < 768, hasTouch: width < 768 });
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<style>${css}</style><style>${MARKETING_CSS}</style></head><body style="margin:0">${body}</body></html>`,
    { waitUntil: "load" },
  );
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const px = (v: string) => parseFloat(v);

for (const [label, width, scale] of [
  ["phone (390)", 390, { display: 40, h2: 30, h3: 24, h4: 18, section: 64 }],
  ["desktop (1440)", 1440, { display: 56, h2: 40, h3: 28, h4: 20, section: 96 }],
] as const) {
  describe(`paper pieces, ${label}`, () => {
    it("type scale, section rhythm, Geist", async () => {
      const page = await open(width, renderToStaticMarkup(specimen()));
      try {
        const m = await page.evaluate(() => {
          const cs = (sel: string) => getComputedStyle(document.querySelector(sel)!);
          return {
            display: cs("h1.mk-display").fontSize, displayWeight: cs("h1.mk-display").fontWeight, displayTracking: cs("h1.mk-display").letterSpacing,
            h2: cs("h2.mk-h2").fontSize, h3: cs("h3.mk-h3").fontSize, h4: cs(".mk-specific h3").fontSize,
            lede: cs(".mk-lede").fontSize, body: cs(".mk-specific p").fontSize, label: cs(".mk-label").fontSize,
            sectionTop: cs("section.mk-section").paddingTop, sectionBottom: cs("section.mk-section").paddingBottom,
            font: cs("h1.mk-display").fontFamily,
            geistUsed: document.fonts.check(`600 40px Geist`),
            mainBg: cs("main.mk").backgroundColor, ink: cs("h1.mk-display").color,
            labelColor: cs(".mk-label").color,
            overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        expect(px(m.display)).toBe(scale.display);
        expect(m.displayWeight).toBe("600");
        expect(m.displayTracking).toBe("normal");
        expect(px(m.h2)).toBe(scale.h2);
        expect(px(m.h3)).toBe(scale.h3);
        expect(px(m.h4)).toBe(scale.h4);
        expect(px(m.lede)).toBe(17);
        expect(px(m.body)).toBe(15);
        expect(px(m.label)).toBe(15);
        expect(px(m.sectionTop)).toBe(scale.section);
        expect(px(m.sectionBottom)).toBe(scale.section);
        expect(m.font).toMatch(/^"?Geist/);
        expect(m.geistUsed).toBe(true);
        expect(m.mainBg).toBe("rgb(250, 247, 242)");
        expect(m.ink).toBe("rgb(15, 23, 42)");
        expect(m.labelColor).toBe("rgb(20, 53, 159)");
        expect(m.overflowX, "the page scrolls sideways").toBeLessThanOrEqual(0);
      } finally { await page.close(); }
    });

    it("buttons: the blue, white text, at least 48px, hrefs exactly as given", async () => {
      const page = await open(width, renderToStaticMarkup(specimen()));
      try {
        const b = await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>("a.mk-btn")].map((a) => {
          const r = a.getBoundingClientRect(); const cs = getComputedStyle(a);
          return { href: a.getAttribute("href"), h: r.height, w: r.width, bg: cs.backgroundColor, color: cs.color, primary: a.classList.contains("mk-btn-primary"), underline: cs.textDecorationLine, bgImage: cs.backgroundImage };
        }));
        expect(b.map((x) => x.href)).toEqual(["/cards/new?src=hero", "/demo-realty", "/cards/new?src=closing"]);
        for (const x of b) {
          expect(x.h, `${x.href} is ${x.h}px tall`).toBeGreaterThanOrEqual(48);
          expect(x.w).toBeGreaterThanOrEqual(48);
          expect(x.underline).toBe("none");
          expect(x.bgImage, "a gradient on a button").toBe("none");
          if (x.primary) { expect(x.bg).toBe("rgb(20, 53, 159)"); expect(x.color).toBe("rgb(255, 255, 255)"); }
          else { expect(x.bg).toBe("rgb(255, 255, 255)"); expect(x.color).toBe("rgb(15, 23, 42)"); }
        }
        const link = await page.evaluate(() => { const a = document.querySelector<HTMLAnchorElement>("a.mk-link")!; const cs = getComputedStyle(a); return { color: cs.color, underline: cs.textDecorationLine }; });
        expect(link.color).toBe("rgb(20, 53, 159)");
        expect(link.underline).toBe("underline");
      } finally { await page.close(); }
    });

    it("the keyboard focus ring is the marketing blue and clearly visible", async () => {
      const page = await open(width, renderToStaticMarkup(specimen()));
      try {
        await page.keyboard.press("Tab");
        const f = await page.evaluate(() => { const a = document.activeElement as HTMLElement; const cs = getComputedStyle(a); return { cls: a.className, style: cs.outlineStyle, w: cs.outlineWidth, color: cs.outlineColor }; });
        expect(f.cls).toContain("mk-btn");
        expect(f.style).toBe("solid");
        expect(px(f.w)).toBeGreaterThanOrEqual(2);
        expect(f.color).toBe("rgb(20, 53, 159)");
      } finally { await page.close(); }
    });

    it("the frame floats with the one shadow; the sample label is readable", async () => {
      const page = await open(width, renderToStaticMarkup(specimen()));
      try {
        const fr = await page.evaluate(() => {
          const phone = document.querySelector(".mk-frame-phone")!; const cap = document.querySelector("figcaption.mk-sample")!;
          return { shadow: getComputedStyle(phone).boxShadow, cap: cap.textContent, capSize: getComputedStyle(cap).fontSize, capColor: getComputedStyle(cap).color };
        });
        expect(fr.shadow).not.toBe("none");
        expect(fr.cap).toBe("Sample card");
        expect(px(fr.capSize)).toBeGreaterThanOrEqual(15);
        expect(fr.capColor).toBe("rgb(87, 96, 112)");
      } finally { await page.close(); }
    });
  });
}

describe("outside .mk the pieces do nothing (why the app cannot move)", () => {
  it("a .mk-btn or .mk-h2 with no .mk ancestor gets none of the system's styles", async () => {
    const body = `<div class="sc-app"><h2 class="mk-h2" id="t">Title</h2><a class="mk-btn mk-btn-primary" href="/x" id="b">Go</a><section class="mk-section" id="s">x</section></div>`;
    const page = await open(1440, body);
    try {
      const m = await page.evaluate(() => {
        const cs = (id: string) => getComputedStyle(document.getElementById(id)!);
        return { h2: cs("t").fontSize, btnBg: cs("b").backgroundColor, btnMinH: cs("b").minHeight, pad: cs("s").paddingTop };
      });
      expect(m.h2).not.toBe("40px");
      expect(m.btnBg).not.toBe("rgb(20, 53, 159)");
      expect(m.btnMinH).not.toBe("48px");
      expect(m.pad).toBe("0px");
    } finally { await page.close(); }
  });
});
