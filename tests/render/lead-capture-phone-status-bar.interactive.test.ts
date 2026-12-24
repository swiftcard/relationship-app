import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { build } from "esbuild";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Browser } from "playwright";
import { appCss, launchBrowser } from "./harness";

// ── The share-form phone keeps its status bar, and nothing sits under it ────
//
// The homepage's "Their details" phone opens scrolled to the "Share your info"
// form (startAt="share"). Its status bar used to scroll away with the page, so
// at that position the Swift Links social icons sat under the Dynamic Island
// and read as a broken screenshot (owner's review pass, 2026-12-23). The bar
// now stays at the top, opaque, as Safari's does, and the form lands below it.
// The product page's default (startAt="top") keeps the bar the colour the page
// starts with, so nothing changes there.

const ORIGIN = "https://sc.test";
let browser: Browser;
let bundle: string;
let css: string;
let tmp: string;

beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
  const cache = resolve("node_modules/.cache");
  mkdirSync(cache, { recursive: true });
  tmp = mkdtempSync(join(cache, "leadphone-"));
  writeFileSync(join(tmp, "nav-stub.tsx"), `
    export function useRouter() { return { push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} }; }
    export function usePathname() { return "/"; }
    export function useSearchParams() { return new URLSearchParams(); }
  `);
  writeFileSync(join(tmp, "link-stub.tsx"), `
    import { createElement } from "react";
    export default function Link(props: any) {
      const { href, children, prefetch, scroll, ...rest } = props;
      return createElement("a", { href: typeof href === "string" ? href : "#", ...rest }, children);
    }
    export function useLinkStatus() { return { pending: false }; }
  `);
  writeFileSync(join(tmp, "entry.tsx"), `
    import { createRoot } from "react-dom/client";
    import { createElement as h } from "react";
    import LeadCapturePhone from "@/components/site/LeadCapturePhone";
    const start = new URLSearchParams(location.search).get("start") === "share" ? "share" : "top";
    createRoot(document.getElementById("root")!).render(
      h("div", { style: { padding: 24 } }, h(LeadCapturePhone, { caption: false, startAt: start })));
  `);
  const out = await build({
    entryPoints: [join(tmp, "entry.tsx")],
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    jsx: "automatic",
    loader: { ".css": "empty" },
    define: { "process.env.NODE_ENV": '"production"' },
    alias: {
      "next/navigation": join(tmp, "nav-stub.tsx"),
      "next/link": join(tmp, "link-stub.tsx"),
      "@": resolve("src"),
    },
  });
  bundle = out.outputFiles[0].text;
  if (!bundle || bundle.length < 1000) throw new Error("LeadCapturePhone bundle is empty — the esbuild step failed");
}, 180_000);

afterAll(async () => {
  await browser?.close();
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

async function open(start: "share" | "top") {
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  await page.route(`${ORIGIN}/**`, (route) =>
    new URL(route.request().url()).pathname === "/"
      ? route.fulfill({
          status: 200, contentType: "text/html",
          body: `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head>
            <body><div id="root"></div><script>window.process={env:{}};</script><script>${bundle}</script></body></html>`,
        })
      : route.fulfill({ status: 404, body: "" }),
  );
  await page.goto(`${ORIGIN}/?start=${start}`);
  await page.waitForSelector("[data-status-bar]");
  // The aim re-runs while the card measures, and gives up after 1.5s.
  await page.waitForTimeout(1800);
  return page;
}

// What is painted across the bar's height: the bar, or the phone's own
// hardware (the Dynamic Island sits above it), never the scrolled page.
async function measure(page: Awaited<ReturnType<typeof open>>) {
  return page.evaluate(() => {
    const bar = document.querySelector<HTMLElement>("[data-status-bar]")!;
    const screen = bar.parentElement!;
    const b = bar.getBoundingClientRect();
    const s = screen.getBoundingClientRect();
    const form = [...screen.querySelectorAll("p, h3, div")].find((e) => e.textContent?.trim().startsWith("Share your info with"))!;
    const xs = [0.12, 0.3, 0.5, 0.7, 0.88].map((f) => s.left + s.width * f);
    const ys = [b.top + 2, b.top + b.height / 2, b.bottom - 2];
    const content = bar.nextElementSibling!;
    const covered = xs.flatMap((x) => ys.map((y) => {
      const hit = document.elementFromPoint(x, y);
      return !!hit && !content.contains(hit);
    }));
    // A row the bar's edge cuts through: part under the bar, part showing.
    const cutRows = [...content.querySelectorAll("*")]
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.height > 0 && r.height < 120 && r.top < b.bottom - 0.5 && r.bottom > b.bottom + 0.5)
      .map(({ e, r }) => `${e.tagName} ${Math.round(r.top - b.bottom)}..${Math.round(r.bottom - b.bottom)}`);
    return {
      cutRows,
      scrolled: screen.scrollTop,
      barTop: Math.round(b.top - s.top),
      barH: Math.round(b.height),
      opaque: getComputedStyle(bar).backgroundColor,
      covered: covered.every(Boolean),
      formTopBelowBar: Math.round(form.getBoundingClientRect().top - b.bottom),
    };
  });
}

describe("lead-capture phone status bar", () => {
  it("opened on the share form: the bar stays at the top, and the form is below it, not under it", async () => {
    const page = await open("share");
    try {
      const m = await measure(page);
      expect(m.scrolled, "the screen scrolled to the form").toBeGreaterThan(200);
      expect(m.barTop, "the bar is pinned to the screen's top").toBe(0);
      expect(m.barH).toBeGreaterThan(20);
      // Opaque: nothing scrolled under it shows through.
      expect(m.opaque).not.toMatch(/rgba\(.*,\s*0\)|transparent/);
      expect(m.covered, "no page content shows at the bar's height").toBe(true);
      expect(m.formTopBelowBar, "the form starts below the bar").toBeGreaterThanOrEqual(0);
      // The bar's edge never cuts through a row (it left 1px slivers of the
      // social icons showing at the end of the scroll).
      expect(m.cutRows).toEqual([]);
    } finally {
      await page.close();
    }
  });

  it("opened at the top (the product page): the bar is at the top and the page is not scrolled", async () => {
    const page = await open("top");
    try {
      const m = await measure(page);
      expect(m.scrolled).toBe(0);
      expect(m.barTop).toBe(0);
      expect(m.covered).toBe(true);
    } finally {
      await page.close();
    }
  });
});
