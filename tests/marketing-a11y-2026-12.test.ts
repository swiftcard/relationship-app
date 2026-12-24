import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

// ── Marketing accessibility fixes from the 2026-12-23 audit ──────────────────
//
//  • Secondary text (Tailwind slate-500, #62748e) measured 4.44:1 on the soft
//    sections, 4.28:1 on #EFF3FB and 3.84:1 on their blue glow (~75 elements);
//    the lede grey 4.46:1. Both are darker inside .hp (marketing only).
//  • Light-grey captions on real content (slate-400, 2.63:1) are slate-500.
//  • The AI Designer carousel dots were 8×8 buttons; they are 24×24.
//  • "See how your Swift Signature would look" was cut off at 390px.
//  • Links to /download prefetched a redirect to the App Store and logged a
//    failed request on every page with the badge.
//  • The demo Swift Links phone scrolls but could not be reached by keyboard.

const ROOT = process.cwd();
const code = (f: string) => readFileSync(join(ROOT, f), "utf8");

function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// The light backgrounds marketing text sits on: white, the soft section, the
// AI Designer panel, and the soft section under its blue glow (rgba(77,168,245,.18)).
const BACKGROUNDS = { white: "#FFFFFF", soft: "#F5F7FB", panel: "#EFF3FB", glow: "#D7E9FA" };

const homeCss = code("src/app/home.css");
const hpBlock = homeCss.slice(homeCss.indexOf(".hp {"), homeCss.indexOf("}", homeCss.indexOf(".hp {")));
const token = (name: string) => (hpBlock.match(new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`)) || [])[1];

describe("marketing grey text passes WCAG AA on every light background", () => {
  it.each([["--color-slate-500"], ["--hp-ink-3"]])("%s", (name) => {
    const value = token(name);
    expect(value, `${name} is set inside .hp`).toBeTruthy();
    for (const [bg, hex] of Object.entries(BACKGROUNDS)) {
      expect(contrast(value!, hex), `${name} ${value} on ${bg} ${hex}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("the override lives inside .hp, so the app keeps Tailwind's own slate-500", () => {
    expect(hpBlock).toContain("--color-slate-500");
    expect(homeCss.match(/--color-slate-500/g)?.length).toBe(1);
  });

  it.each([
    ["src/app/products/[slug]/page.tsx", "{it.short}"],
    // The disclosure under the reviews (paper since 2026-12 step 12: mk-body, 15px ink-3).
    ["src/components/site/AppStoreReviews.tsx", "Reviews written on the App Store, shown here"],
    ["src/components/site/SwiftLinksPhone.tsx", "Scroll on phone to view"],
    ["src/components/demo/DemoBookingFlow.tsx", "(optional)"],
  ])("%s: the light-grey caption is slate-500", (file, marker) => {
    const src = code(file);
    const at = src.indexOf(marker);
    expect(at).toBeGreaterThan(-1);
    // the caption's own line, or the element just above it
    const around = src.slice(src.lastIndexOf("\n", src.lastIndexOf("\n", at) - 1), src.indexOf("\n", at));
    expect(around).not.toContain("text-slate-400");
  });
});

describe("carousel dots are finger-sized", () => {
  it("each dot button is 24×24 with the 8px dot drawn inside", () => {
    const rule = homeCss.match(/\.hp-ai-dot \{[^}]*\}/)![0];
    expect(rule).toMatch(/width: 24px/);
    expect(rule).toMatch(/height: 24px/);
    expect(homeCss).toMatch(/\.hp-ai-dot::before \{[^}]*width: 8px; height: 8px/);
    expect(homeCss).not.toMatch(/\.hp-ai-dot::after/);
  });
});

describe("the signature builder button wraps instead of being cut off", () => {
  it("overrides .rd-btn's nowrap", () => {
    const src = code("src/components/site/SignatureMiniBuilder.tsx");
    const at = src.indexOf("See how your Swift Signature would look\n");
    const tag = src.slice(src.lastIndexOf("<button", at), at);
    expect(tag).toContain('whiteSpace: "normal"');
  });
});

describe("no link prefetches /download", () => {
  function files(dir: string, out: string[] = []): string[] {
    for (const n of readdirSync(dir)) {
      const f = join(dir, n);
      if (statSync(f).isDirectory()) files(f, out);
      else if (n.endsWith(".tsx")) out.push(relative(ROOT, f));
    }
    return out;
  }
  // Link, and the paper wrappers around it (TextLink, ButtonLink: 2026-12 redesign),
  // which pass prefetch straight through to Link.
  const withLink = files(join(ROOT, "src")).filter((f) => /<(?:Link|TextLink|ButtonLink)[^>]*href="\/download"/.test(code(f).replace(/\n\s*/g, " ")));
  it("found the /download links", () => expect(withLink.length).toBeGreaterThanOrEqual(2));
  it.each(withLink)("%s", (file) => {
    const tags = code(file).replace(/\n\s*/g, " ").match(/<(?:Link|TextLink|ButtonLink)[^>]*href="\/download"[^>]*>/g)!;
    for (const t of tags) expect(t, "a prefetch follows the redirect to the store and fails").toContain("prefetch={false}");
  });
});

describe("the demo Swift Links phone can be scrolled by keyboard", () => {
  it("its scroller is one named tab stop", () => {
    const src = code("src/components/site/SwiftLinksPhone.tsx");
    const at = src.indexOf("data-swiftlinks-phone-scroll");
    const tag = src.slice(at, src.indexOf(">", src.indexOf("style={{", at)));
    expect(tag).toContain("tabIndex={0}");
    expect(tag).toContain('role="region"');
    expect(tag).toMatch(/aria-label="[^"]+"/);
  });
});
