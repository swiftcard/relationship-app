import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { build } from "esbuild";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Browser, Page } from "playwright";
import { appCss, launchBrowser } from "./harness";

// ── "SHARE AS YOU", DRIVEN FOR REAL ──────────────────────────────────────────
//
// Bundles the real ShareAsYouPrompt, hydrates it in headless Chromium with the
// app's compiled Tailwind on a real https origin (so localStorage works), and
// waits out the real human gate. fetch is stubbed and recorded, so "nothing is
// posted until Share" is a fact measured in the browser, not a reading of the
// source. The rules themselves are pinned in tests/share-as-you.test.ts.

let browser: Browser;
let bundle: string;
let tmp: string;
const OWNER = "alex-morgan";
const JANET = JSON.stringify({ name: "Janet Walker", phone: "2125550147", email: "janet@example.com" });

beforeAll(async () => {
  browser = await launchBrowser();
  const cache = resolve("node_modules/.cache");
  mkdirSync(cache, { recursive: true });
  tmp = mkdtempSync(join(cache, "shareas-"));
  writeFileSync(
    join(tmp, "entry.tsx"),
    `
    import { createRoot } from "react-dom/client";
    import { createElement as h } from "react";
    import ShareAsYouPrompt from "@/components/ShareAsYouPrompt";
    (window as any).calls = [];
    window.fetch = (async (input: any, init: any) => {
      const url = String(typeof input === "string" ? input : input?.url ?? "");
      (window as any).calls.push({ url, body: init?.body ? JSON.parse(init.body) : null });
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type": "application/json" } });
    }) as any;
    (window as any).mount = (props: any) => {
      createRoot(document.getElementById("root")!).render(
        h(ShareAsYouPrompt, { cardOwner: "${OWNER}", ownerFirstName: "Alex", source: "qr_code", ...props }),
      );
    };
  `,
  );
  const out = await build({
    entryPoints: [join(tmp, "entry.tsx")],
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    alias: { "@": resolve("src") },
  });
  bundle = out.outputFiles[0].text;
}, 240_000);

afterAll(async () => {
  await browser?.close();
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

type MountOpts = { seed?: Record<string, string>; query?: string; width?: number; props?: Record<string, unknown>; robot?: boolean; before?: string };

async function open(opts: MountOpts = {}): Promise<Page> {
  const css = await appCss();
  const page = await browser.newPage();
  page.on("pageerror", (e) => { throw new Error(`page error: ${e.message}`); });
  await page.setViewportSize({ width: opts.width ?? 390, height: 844 });
  // A person's browser does not report itself as automated; the human gate
  // rejects one that does (lib/human-gate), which the `robot` case relies on.
  if (!opts.robot) await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false, configurable: true }));
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style>
     <style>body{margin:0;padding:16px;background:#FAF7F2}</style></head>
     <body class="sc-app"><div id="root"></div><script>${bundle}</script></body></html>`;
  await page.route("https://swiftcard.me/**", (route) => route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }));
  await page.goto(`https://swiftcard.me/${OWNER}`);
  if (opts.seed) {
    await page.evaluate((kv) => { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); }, opts.seed);
  }
  if (opts.query) await page.evaluate((q) => history.replaceState(null, "", `/${"alex-morgan"}${q}`), opts.query);
  if (opts.before) await page.evaluate(opts.before);
  await page.evaluate((p) => (window as never as { mount: (p: unknown) => void }).mount(p), opts.props ?? {});
  return page;
}

const sheet = (page: Page) => page.locator("[data-share-as-you]");
const calls = (page: Page) => page.evaluate(() => (window as never as { calls: { url: string; body: unknown }[] }).calls);
const RETURNING = { swiftcard_visitor: JANET };

describe("a returning visitor on a new owner's card", () => {
  it("is asked once the card has been on screen, details filled in, and nothing is posted until Share", async () => {
    const page = await open({ seed: RETURNING });
    await page.waitForTimeout(1200);
    expect(await sheet(page).count(), "never before the human gate").toBe(0);
    await sheet(page).waitFor({ state: "visible", timeout: 6000 });
    expect(await page.locator("#sc-shareas-title").textContent()).toBe("Share your details with Alex?");
    expect(await page.locator("#sc-shareas-name").inputValue()).toBe("Janet Walker");
    expect(await page.locator("#sc-shareas-phone").inputValue()).toBe("2125550147");
    expect(await page.locator("#sc-shareas-email").inputValue()).toBe("janet@example.com");
    expect(await page.getByRole("button", { name: "Share as Janet" }).isVisible()).toBe(true);
    await page.waitForTimeout(1500);
    expect(await calls(page), "showing it posts nothing").toEqual([]);

    // Editable: the button follows the name.
    await page.locator("#sc-shareas-name").fill("Jan Walker");
    expect(await page.getByRole("button", { name: "Share as Jan" }).isVisible()).toBe(true);
    await page.getByRole("button", { name: "Share as Jan" }).click();
    await page.getByText("Info shared!").waitFor({ timeout: 4000 });
    const sent = await calls(page);
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe("/api/leads");
    expect(sent[0].body).toMatchObject({ name: "Jan Walker", phone: "2125550147", email: "janet@example.com", card_owner: OWNER, source: "qr_code" });
    expect((sent[0].body as { visitor_id: string }).visitor_id).toMatch(/.{8,}/);
    // Now shared with this owner, like any share-back.
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("swiftcard_shared") ?? "{}")["alex-morgan"])).toBe(true);
    await page.close();
  }, 30_000);

  it("Not now and ✕ send nothing, and it never asks on this owner's card again", async () => {
    for (const how of ["Not now", "Close"]) {
      const page = await open({ seed: RETURNING });
      await sheet(page).waitFor({ state: "visible", timeout: 6000 });
      await page.getByRole("button", { name: how, exact: true }).click();
      expect(await sheet(page).count()).toBe(0);
      await page.waitForTimeout(500);
      expect(await calls(page), `${how} posts nothing`).toEqual([]);
      // The next visit, same browser.
      await page.reload();
      await page.evaluate(() => (window as never as { mount: (p: unknown) => void }).mount({}));
      await page.waitForTimeout(4500);
      expect(await sheet(page).count(), `after ${how}, never again on this owner's card`).toBe(0);
      expect(await calls(page)).toEqual([]);
      await page.close();
    }
  }, 40_000);

  it("lays out like the share-back sheet: bottom sheet on a phone, centred on a computer", async () => {
    for (const width of [390, 1280]) {
      const page = await open({ seed: RETURNING, width });
      await sheet(page).waitFor({ state: "visible", timeout: 6000 });
      await page.waitForTimeout(400);
      const box = (await sheet(page).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
      expect(box.y).toBeGreaterThanOrEqual(0);
      if (width === 390) expect(Math.round(box.y + box.height)).toBe(844);
      else expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(2);
      await page.close();
    }
  }, 30_000);
});

describe("when it must NOT show", () => {
  const stays = async (opts: MountOpts) => {
    const page = await open(opts);
    await page.waitForTimeout(4500);
    const shown = await sheet(page).count();
    const posted = await calls(page);
    const asked = await page.evaluate(() => localStorage.getItem("swiftcard_share_prompt"));
    await page.close();
    return { shown, posted, asked };
  };

  it("to a visitor who has never shared anywhere", async () => {
    expect((await stays({})).shown).toBe(0);
  }, 20_000);

  it("to a visitor who already shared with this owner", async () => {
    expect((await stays({ seed: { ...RETURNING, swiftcard_shared: JSON.stringify({ [OWNER]: true }) } })).shown).toBe(0);
  }, 20_000);

  it("where tracking is suppressed (the owner's own card, /preview)", async () => {
    expect((await stays({ seed: RETURNING, props: { trackingSuppressed: true } })).shown).toBe(0);
  }, 20_000);

  it("before the human gate has passed: an automated browser never gets it", async () => {
    expect((await stays({ seed: RETURNING, robot: true })).shown).toBe(0);
  }, 20_000);

  it("on top of another popup: a dialog already open", async () => {
    const r = await stays({
      seed: RETURNING,
      before: `(() => { const d = document.createElement("div"); d.setAttribute("role", "dialog"); d.textContent = "Let Alex have yours too"; document.body.appendChild(d); })()`,
    });
    expect(r.shown).toBe(0);
  }, 20_000);

  it("after the signup popup or the share-back sheet was raised during the wait", async () => {
    const page = await open({ seed: RETURNING });
    await page.waitForTimeout(600);
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("sc:nudge", { detail: { source: "vcard" } })));
    await page.waitForTimeout(4000);
    expect(await sheet(page).count()).toBe(0);
    await page.close();
  }, 20_000);

  it("more than once per owner per browser, but a different owner may still ask", async () => {
    const asked = JSON.stringify({ [OWNER]: Date.now() });
    expect((await stays({ seed: { ...RETURNING, swiftcard_share_prompt: asked } })).shown).toBe(0);
    const page = await open({ seed: { ...RETURNING, swiftcard_share_prompt: asked }, props: { cardOwner: "sam-lee", ownerFirstName: "Sam" } });
    await sheet(page).waitFor({ state: "visible", timeout: 6000 });
    expect(await page.locator("#sc-shareas-title").textContent()).toBe("Share your details with Sam?");
    await page.close();
  }, 30_000);

  it("to someone who came by the owner's personal link (?ct=), and not on later visits either", async () => {
    const r = await stays({ seed: RETURNING, query: "?ct=Ab12Cd34Ef" });
    expect(r.shown).toBe(0);
    expect(JSON.parse(r.asked ?? "{}")[OWNER]).toBeTruthy();
  }, 20_000);

  it("on a Scan-to-save visit, where the share-back sheet asks instead", async () => {
    expect((await stays({ seed: RETURNING, query: "?save=1" })).shown).toBe(0);
  }, 20_000);
});
