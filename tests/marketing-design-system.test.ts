import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import postcss, { type Rule, type AtRule } from "postcss";

// ── The marketing design system: "Plain paper, real product" ────────────────
//
// docs/website-plan.md D.2, approved by the owner 2026-12-23, with their rule:
// "Apply the new blue and design to the marketing pages only. Leave the app
// dashboard as is." What this pins, in source:
//   - every rule in app/marketing.css is scoped under .mk, so the app, the card
//     templates and the iPhone shell (which never render .mk) cannot move;
//   - only marketing code imports marketing.css or renders the paper pieces;
//   - the palette is the brand guide's (cream, ink, #14359F, one hairline) and
//     every text colour passes WCAG AA on every surface it can sit on;
//   - no gradients and no animation in the system itself;
//   - the type scale is 56/40/28/20/17/15 on desktop, 40/30/24/18/17/15 on a
//     phone, Geist only, semibold display sizes at normal tracking.
// tests/render/marketing-paper.test.ts measures the same things in a browser.

const ROOT = process.cwd();
const read = (f: string) => readFileSync(join(ROOT, f), "utf8");
const CSS_FILE = "src/app/marketing.css";
const css = read(CSS_FILE);
const root = postcss.parse(css);

const rules: Rule[] = [];
root.walkRules((r) => { rules.push(r); });

function decl(selector: string, prop: string, media?: string): string | undefined {
  for (const r of rules) {
    if (!r.selectors.includes(selector)) continue;
    const parentMedia = r.parent?.type === "atrule" && (r.parent as AtRule).name === "media" ? (r.parent as AtRule).params : undefined;
    if (parentMedia !== media) continue;
    let v: string | undefined;
    r.walkDecls(prop, (d) => { v = d.value; });
    if (v !== undefined) return v;
  }
  return undefined;
}

const token = (name: string) => decl(".mk", name);

function lum(hex: string) {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("marketing.css is scoped to the marketing pages", () => {
  it("every selector starts at .mk", () => {
    for (const r of rules) {
      if (r.parent?.type === "atrule" && /keyframes/.test((r.parent as AtRule).name)) continue;
      for (const s of r.selectors) {
        expect(s, `unscoped selector: ${s}`).toMatch(/^\.mk(?=[\s.:]|$)/);
      }
    }
  });

  it("is imported only by marketing code", () => {
    const importers: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(join(ROOT, dir))) {
        const p = `${dir}/${name}`;
        if (statSync(join(ROOT, p)).isDirectory()) { walk(p); continue; }
        if (!/\.(tsx?|css)$/.test(name)) continue;
        if (/marketing\.css["']/.test(read(p))) importers.push(p);
      }
    };
    walk("src");
    expect(importers.length).toBeGreaterThan(0);
    for (const f of importers) {
      expect(f, `${f} imports the marketing design system`).toMatch(/^src\/components\/site\/|^src\/app\/(page|pricing|products|for|compare|templates|about|faq|contact|testimonials|press)\b/);
    }
  });

  it("the paper pieces are used only by marketing code", () => {
    const users: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(join(ROOT, dir))) {
        const p = `${dir}/${name}`;
        if (statSync(join(ROOT, p)).isDirectory()) { walk(p); continue; }
        if (!/\.tsx?$/.test(name)) continue;
        if (/from "@\/components\/site\/paper"|from "\.\/paper"/.test(read(p))) users.push(p);
      }
    };
    walk("src");
    for (const f of users) {
      expect(f).toMatch(/^src\/components\/site\/|^src\/app\/(page|pricing|products|for|compare|templates|about|faq|contact|testimonials|press)\b/);
    }
  });

  it("the paper pieces are server components with no client JavaScript", () => {
    const src = read("src/components/site/paper.tsx");
    expect(src).not.toMatch(/^"use client"/m);
    expect(src).not.toMatch(/\buse(State|Effect|LayoutEffect|Ref)\(/);
  });
});

describe("the palette is the brand guide's, and every text colour reads", () => {
  it("cream page, near-black ink, one blue, one hairline", () => {
    expect(token("--mk-paper")).toBe("#FAF7F2");
    expect(token("--mk-ink")).toBe("#0F172A");
    expect(token("--mk-blue")).toBe("#14359F");
    expect(token("--mk-line")).toBe("#E4DDD4");
    expect(token("--mk-white")).toBe("#FFFFFF");
  });

  const SURFACES = ["--mk-paper", "--mk-paper-2", "--mk-white"];
  const TEXT = ["--mk-ink", "--mk-ink-2", "--mk-ink-3", "--mk-blue", "--mk-blue-hover", "--color-slate-500"];
  for (const t of TEXT) {
    it(`${t} is at least 4.5:1 on every surface`, () => {
      for (const s of SURFACES) {
        const c = contrast(token(t)!, token(s)!);
        expect(c, `${t} ${token(t)} on ${s} ${token(s)} = ${c.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  it("white button text on the blue, and on its hover, is at least 4.5:1", () => {
    expect(contrast("#FFFFFF", token("--mk-blue")!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#FFFFFF", token("--mk-blue-hover")!)).toBeGreaterThanOrEqual(4.5);
    expect(decl(".mk .mk-btn-primary", "color")).toBe("#fff");
    expect(decl(".mk .mk-btn-primary", "background")).toBe("var(--mk-blue)");
  });
});

describe("no decoration in the system", () => {
  it("no gradients", () => {
    expect(css).not.toMatch(/gradient\(/);
    const code = read("src/components/site/paper.tsx").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(code).not.toMatch(/gradient|aurora|hp-fill|hp-kicker/);
  });
  it("nothing animates", () => {
    expect(css).not.toMatch(/@keyframes|animation\s*:/);
  });
  it("one shadow, only on things that float: the product frames and the nav's dropdowns", () => {
    const withShadow = rules.filter((r) => { let has = false; r.walkDecls("box-shadow", (d) => { if (/var\(--mk-shadow\)/.test(d.value)) has = true; }); return has; })
      .flatMap((r) => r.selectors);
    expect(withShadow.sort()).toEqual([".mk .mk-frame", ".mk .mk-frame-phone", ".mk .mk-menu"]);
  });
  // Every other box-shadow is a line, not a lift: a border drawn inset, or a
  // focus halo with no offset and no blur (the homepage name box, step 8a).
  // Without this, a raw "0 16px 40px" elevation would slip past the test above.
  it("every other box-shadow is a ring (inset, or no offset and no blur)", () => {
    const parts = (v: string) => v.split(/,(?![^(]*\))/).map((p) => p.trim());
    const isRing = (p: string) => /^inset\b/.test(p) || /^0 0 0 [\d.]+px\b/.test(p) || p === "var(--mk-shadow)";
    const offenders: string[] = [];
    rules.forEach((r) => r.walkDecls("box-shadow", (d) => {
      for (const p of parts(d.value)) if (!isRing(p) && !/var\(--mk-shadow\)/.test(d.value)) offenders.push(`${r.selector}: ${p}`);
    }));
    expect(offenders).toEqual([]);
    expect(css).toMatch(/\.mk \.sc-claim:focus-within \{[^}]*var\(--mk-blue\)/);
  });
});

describe("one family, one scale", () => {
  it("Geist, and nothing else", () => {
    expect(decl(".mk", "font-family")).toMatch(/^var\(--font-geist-sans\)/);
    expect(css).not.toMatch(/--font-display|Bricolage|--font-inter/);
  });

  const PHONE: Record<string, string> = { ".mk .mk-display": "40px", ".mk .mk-h2": "30px", ".mk .mk-h3": "24px", ".mk .mk-h4": "18px" };
  const DESKTOP: Record<string, string> = { ".mk .mk-display": "56px", ".mk .mk-h2": "40px", ".mk .mk-h3": "28px", ".mk .mk-h4": "20px" };
  it("headings: 40/30/24/18 on a phone, 56/40/28/20 on desktop", () => {
    for (const [sel, px] of Object.entries(PHONE)) expect(decl(sel, "font-size"), sel).toBe(px);
    for (const [sel, px] of Object.entries(DESKTOP)) expect(decl(sel, "font-size", "(min-width: 768px)"), sel).toBe(px);
  });
  it("body text: 17 and 15 at every width", () => {
    expect(decl(".mk .mk-lede", "font-size")).toBe("17px");
    expect(decl(".mk .mk-body", "font-size")).toBe("15px");
  });
  it("display sizes are semibold at normal tracking", () => {
    const head = rules.find((r) => r.selector.startsWith(".mk :is(.mk-display"))!;
    let weight = "", tracking = "";
    head.walkDecls("font-weight", (d) => { weight = d.value; });
    head.walkDecls("letter-spacing", (d) => { tracking = d.value; });
    expect(weight).toBe("600");
    expect(tracking).toBe("normal");
  });
  it("sections are 64px apart on a phone and 96px on desktop, on an 8px grid", () => {
    expect(token("--mk-section")).toBe("64px");
    expect(decl(".mk", "--mk-section", "(min-width: 768px)")).toBe("96px");
    expect(decl(".mk .mk-section", "padding-block")).toBe("var(--mk-section)");
  });
  it("buttons are at least 48px tall; the nav bar's are 44px, the iPhone tap target", () => {
    expect(decl(".mk .mk-btn", "min-height")).toBe("48px");
    expect(decl(".mk .mk-btn-lg", "min-height")).toBe("56px");
    expect(decl(".mk .mk-btn-sm", "min-height")).toBe("44px");
  });
});

describe("the marketing nav and footer are on paper (step 7)", () => {
  const nav = read("src/components/site/SiteNav.tsx");
  const footer = read("src/components/site/SiteFooter.tsx");
  it("both are .mk surfaces and import the system", () => {
    expect(nav).toMatch(/className="sc-site-nav mk mk-header /);
    expect(footer).toMatch(/className="sc-site-footer mk mk-footer/);
    for (const src of [nav, footer]) expect(src).toContain('import "@/app/marketing.css"');
  });
  it("no graphite glass, gradients or white-on-dark text left", () => {
    for (const src of [nav, footer]) {
      expect(src).not.toMatch(/rd-aurora|rd-glow|rd-dark|rd-btn|rd-eyebrow|text-white|bg-\[#0/);
    }
  });
  it("one footer for every page: the old dark/light switch is gone", () => {
    expect(footer).toMatch(/export default function SiteFooter\(\)/);
    expect(footer).not.toMatch(/\blight\b\s*[=?:]/);
  });
});
