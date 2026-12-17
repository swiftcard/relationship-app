import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { build } from "esbuild";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Browser, Page } from "playwright";
import { appCss, launchBrowser } from "./harness";

// "Our AI providers have changed": the REAL notice in the dashboard's column,
// phone and computer, both themes. It fits, links to the privacy policy, and
// both Dismiss and the link put it away (one POST each, then gone).

const ORIGIN = "https://sc.test";
let browser: Browser;
let bundle = "";
let css = "";
let tmp: string;

beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
  const cache = resolve("node_modules/.cache");
  mkdirSync(cache, { recursive: true });
  tmp = mkdtempSync(join(cache, "ai-providers-notice-"));
  writeFileSync(join(tmp, "link-stub.tsx"), `
    import { createElement } from "react";
    export default function Link(props: any) {
      const { href, children, prefetch, scroll, replace, ...rest } = props;
      return createElement("a", { href, ...rest, onClick: (e: any) => { e.preventDefault(); rest.onClick?.(e); (window as any).__went = href; } }, children);
    }
  `);
  writeFileSync(join(tmp, "entry.tsx"), `
    import { createRoot } from "react-dom/client";
    import { createElement as h } from "react";
    import AiProvidersNotice from "@/components/AiProvidersNotice";
    createRoot(document.getElementById("root")!).render(
      h("main", { className: "sc-app bg-gray-950 min-h-screen pt-20" },
        h("div", { className: "max-w-5xl mx-auto px-5" },
          h(AiProvidersNotice),
          h("div", { "data-next": true, className: "bg-gray-900 border border-gray-800/80 rounded-2xl p-5" }, "My Cards"))),
    );
  `);
  const out = await build({
    entryPoints: [join(tmp, "entry.tsx")], bundle: true, write: false, format: "iife", platform: "browser", jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    alias: { "@": resolve("src"), "next/link": join(tmp, "link-stub.tsx") },
    loader: { ".svg": "text" },
    banner: { js: "var process = { env: { NODE_ENV: \"production\" } };" },
  });
  bundle = out.outputFiles[0].text;
}, 240_000);
afterAll(async () => { await browser?.close(); if (tmp) rmSync(tmp, { recursive: true, force: true }); });

async function open(width: number, light: boolean): Promise<{ page: Page; posts: string[] }> {
  const phone = width < 768;
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: phone, isMobile: phone });
  const page = await ctx.newPage();
  const posts: string[] = [];
  await page.route(`${ORIGIN}/api/profile/ai-providers-notice`, (r) => { posts.push(r.request().method()); return r.fulfill({ status: 200, contentType: "application/json", body: "{\"ok\":true}" }); });
  await page.route(`${ORIGIN}/dashboard`, (r) => r.fulfill({
    status: 200, contentType: "text/html",
    body: `<!doctype html><html${light ? ' data-sc-theme="light"' : ""}><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head>
           <body class="sc-app bg-gray-950"><div id="root"></div><script>${bundle}</script></body></html>`,
  }));
  await page.goto(`${ORIGIN}/dashboard`);
  await page.locator("[data-ai-providers-notice]").waitFor();
  return { page, posts };
}
const notice = (p: Page) => p.locator("[data-ai-providers-notice]");

describe.each([[320, false], [390, false], [390, true], [1280, false], [1280, true]] as [number, boolean][])("%ipx, light theme: %s", (width, light) => {
  it("says what changed, links to the policy, and fits", async () => {
    const { page } = await open(width, light);
    try {
      await page.screenshot({ path: `node_modules/.cache/ai-providers-notice-${width}${light ? "-light" : ""}.png` });
      expect(await notice(page).innerText()).toMatch(/Our AI providers have changed\.\s+AI features can send data to OpenAI, Google or Anthropic\. Our Privacy Policy says what each one receives\./);
      expect(await page.getByRole("link", { name: "Privacy Policy" }).getAttribute("href")).toBe("/privacy");
      const facts = await page.evaluate(() => {
        const n = document.querySelector("[data-ai-providers-notice]")!.getBoundingClientRect();
        const b = [...document.querySelectorAll("[data-ai-providers-notice] button")][0].getBoundingClientRect();
        const next = document.querySelector("[data-next]")!.getBoundingClientRect();
        return { overflow: document.documentElement.scrollWidth > innerWidth, inside: b.right <= n.right && b.left >= n.left, gap: next.top - n.bottom, vw: innerWidth, right: n.right };
      });
      expect(facts.overflow).toBe(false);
      expect(facts.inside).toBe(true);
      expect(facts.right).toBeLessThanOrEqual(facts.vw);
      expect(facts.gap).toBeGreaterThan(0);
    } finally { await page.context().close(); }
  });
});

describe("putting it away", () => {
  it("Dismiss hides it and remembers once", async () => {
    const { page, posts } = await open(390, false);
    try {
      await page.getByRole("button", { name: "Dismiss" }).click();
      await notice(page).waitFor({ state: "detached" });
      await expect.poll(() => posts).toEqual(["POST"]);
    } finally { await page.context().close(); }
  });

  it("opening the policy from it counts as seen", async () => {
    const { page, posts } = await open(390, false);
    try {
      await page.getByRole("link", { name: "Privacy Policy" }).click();
      await expect.poll(() => posts).toEqual(["POST"]);
      expect(await page.evaluate(() => (window as unknown as { __went?: string }).__went)).toBe("/privacy");
      expect(await notice(page).count()).toBe(0);
    } finally { await page.context().close(); }
  });
});
