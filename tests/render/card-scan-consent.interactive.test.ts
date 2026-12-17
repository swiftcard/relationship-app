import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { build } from "esbuild";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Browser, Page } from "playwright";
import { appCss, launchBrowser } from "./harness";
import { aiConsentCopy } from "@/lib/ai-consent";

// ─────────────────────────────────────────────────────────────────────────────
// THE WEBSITE'S CARD SCANNER ASKS FIRST.
//
// The privacy page says we ask before the scanner sends a photo to an AI
// company. The app always did; the website never asked. The REAL
// AddContactModal in Chromium (no app bridge = the website), a fake camera
// (the one card-scan-camera uses), and every request counted:
//   • never answered → the prompt names the companies; the camera waits
//   • Don't allow → nothing is sent, the person is told so
//   • Allow → the answer is stored with the companies, THEN the camera, THEN the photo
//   • already allowed → straight to the camera, no prompt
//   • the answer couldn't be read → the server refuses the photo → the prompt,
//     and the same photo goes up only after Allow
// ─────────────────────────────────────────────────────────────────────────────

const ORIGIN = "https://sc.test";
const COPY = aiConsentCopy("OpenAI and Google");

let browser: Browser;
let bundle = "";
let css = "";
let tmp: string;

beforeAll(async () => {
  browser = await launchBrowser();
  css = await appCss();
  const cache = resolve("node_modules/.cache");
  mkdirSync(cache, { recursive: true });
  tmp = mkdtempSync(join(cache, "card-scan-consent-"));
  writeFileSync(join(tmp, "nav-stub.ts"), `
    export const useRouter = () => ({ push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} });
    export const usePathname = () => "/contacts";
    export const useSearchParams = () => new URLSearchParams();
  `);
  writeFileSync(join(tmp, "link-stub.tsx"), `
    import { createElement } from "react";
    export default function Link(props: any) {
      const { href, children, prefetch, scroll, replace, ...rest } = props;
      return createElement("a", { href: typeof href === "string" ? href : "#", ...rest }, children);
    }
  `);
  writeFileSync(join(tmp, "entry.tsx"), `
    import { createRoot } from "react-dom/client";
    import { createElement as h } from "react";
    import AddContactModal from "@/components/AddContactModal";
    import { guideRect, coverMap } from "@/lib/card-frame-detect";
    (window as any).geo = { guideRect, coverMap };
    (window as any).mount = () => {
      createRoot(document.getElementById("root")!).render(
        h("main", { className: "sc-app bg-gray-950 min-h-screen p-4" },
          h(AddContactModal, { variant: "scan", canScan: true, cardOwner: "demo", onAdded() {} })),
      );
    };
  `);
  const out = await build({
    entryPoints: [join(tmp, "entry.tsx")], bundle: true, write: false, format: "iife", platform: "browser", jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    alias: { "@": resolve("src"), "next/navigation": join(tmp, "nav-stub.ts"), "next/link": join(tmp, "link-stub.tsx") },
    loader: { ".svg": "text" },
    banner: { js: "var process = { env: { NODE_ENV: \"production\", NEXT_PUBLIC_SUPABASE_URL: \"https://x.supabase.co\", NEXT_PUBLIC_SUPABASE_ANON_KEY: \"k\" } };" },
  });
  bundle = out.outputFiles[0].text;
}, 240_000);
afterAll(async () => { await browser?.close(); if (tmp) rmSync(tmp, { recursive: true, force: true }); });

/** Installed before the app: a fake back camera that draws whatever window.__scene says. */
function fakeCamera(cam: { w: number; h: number; deny?: boolean }) {
  const w = window as unknown as {
    __scene: { scale: number }; __viewW?: number; __viewH?: number;
    geo: { guideRect: (w: number, h: number) => { x: number; y: number; w: number; h: number }; coverMap: (...a: unknown[]) => { sx: number; sy: number; sw: number; sh: number } | null };
  };
  w.__scene = { scale: 0.5 };
  const md = navigator.mediaDevices ?? ({} as MediaDevices);
  Object.defineProperty(navigator, "mediaDevices", { value: md, configurable: true });
  md.getUserMedia = async () => {
    if (cam.deny) throw new DOMException("denied", "NotAllowedError");
    const c = document.createElement("canvas");
    c.width = cam.w; c.height = cam.h;
    const ctx = c.getContext("2d")!;
    const draw = () => {
      ctx.fillStyle = "#3a3026"; // wood-dark table
      ctx.fillRect(0, 0, c.width, c.height);
      // Where the on-screen frame lands in camera pixels — then scale the card about its centre.
      const vw = innerWidth, vh = innerHeight;
      const g = w.geo.guideRect(vw, vh);
      const m = w.geo.coverMap(g, vw, vh, c.width, c.height, 1, 1, false);
      if (m) {
        const k = w.__scene.scale;
        const cw = m.sw * k, ch = m.sh * k;
        const x = m.sx + (m.sw - cw) / 2, y = m.sy + (m.sh - ch) / 2;
        ctx.fillStyle = "#f2efe6";
        ctx.beginPath(); ctx.roundRect(x, y, cw, ch, cw * 0.03); ctx.fill();
        ctx.fillStyle = "#1b2433";
        ctx.font = `bold ${ch * 0.12}px sans-serif`; ctx.fillText("Jordan Rivera", x + cw * 0.08, y + ch * 0.3);
        ctx.font = `${ch * 0.07}px sans-serif`;
        ctx.fillText("Northbeam Studio", x + cw * 0.08, y + ch * 0.45);
        ctx.fillText("jordan@example.com", x + cw * 0.08, y + ch * 0.72);
        ctx.fillText("(415) 555-0148", x + cw * 0.08, y + ch * 0.84);
      }
      requestAnimationFrame(draw);
    };
    draw();
    const stream = c.captureStream(30);
    const track = stream.getVideoTracks()[0];
    const real = track.getSettings.bind(track);
    track.getSettings = () => ({ ...real(), facingMode: "environment" });
    return stream;
  };
}

type Log = { reads: number; answers: unknown[]; scans: number; scanAnswer: () => { status: number; body: unknown } };
const FILLED = { name: "Jordan Rivera", email: "jordan@example.com", phone: "(415) 555-0148", company: "Northbeam Studio" };

async function open(width: number, consent: "unset" | "accepted" | "declined" | 500): Promise<{ page: Page; log: Log }> {
  const phone = width < 768;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 844 : 800 }, hasTouch: phone, isMobile: phone });
  const page = await ctx.newPage();
  const log: Log = { reads: 0, answers: [], scans: 0, scanAnswer: () => ({ status: 200, body: FILLED }) };
  let stored: string | number = consent;
  await page.route(`${ORIGIN}/api/account/ai-consent`, async (r) => {
    if (r.request().method() === "POST") {
      const body = r.request().postDataJSON() as { decision: string };
      log.answers.push(body);
      stored = body.decision;
      return r.fulfill({ status: 200, contentType: "application/json", body: "{\"ok\":true}" });
    }
    log.reads++;
    if (typeof stored === "number") { stored = "unset"; return r.fulfill({ status: 500, body: "{}" }); }
    return r.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ consent: stored, ready: true, provider: "OpenAI and Google", providers: ["OpenAI", "Google"], copy: COPY }),
    });
  });
  await page.route(`${ORIGIN}/api/scanner`, async (r) => {
    log.scans++;
    const a = log.scanAnswer();
    await r.fulfill({ status: a.status, contentType: "application/json", body: JSON.stringify(a.body) });
  });
  await page.route(`${ORIGIN}/contacts*`, (r) => r.fulfill({
    status: 200, contentType: "text/html",
    body: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>${css}</style></head>
           <body class="sc-app bg-gray-950"><div id="root"></div><script>${bundle}</script></body></html>`,
  }));
  await page.addInitScript(fakeCamera, phone ? { w: 1080, h: 1920 } : { w: 1280, h: 720 });
  await page.goto(`${ORIGIN}/contacts`);
  await page.evaluate(() => (window as unknown as { mount: () => void }).mount());
  // A card that fills the frame: once the camera is up it snaps by itself.
  await page.evaluate(() => { (window as unknown as { __scene: { scale: number } }).__scene.scale = 1; });
  return { page, log };
}

const prompt = (p: Page) => p.locator('[aria-labelledby="ai-consent-title"]');
const camera = (p: Page) => p.locator("[data-card-scan-camera]");
const filledName = (p: Page) => p.getByPlaceholder("Sarah Williams").inputValue();

describe.each([390, 1280])("%ipx", (width) => {
  it("never answered: the prompt names the companies and the camera waits; Don't allow sends nothing", async () => {
    const { page, log } = await open(width, "unset");
    try {
      await page.getByRole("button", { name: "Scan a card" }).click();
      await prompt(page).waitFor({ timeout: 8000 });
      await page.screenshot({ path: `node_modules/.cache/card-scan-consent-${width}.png` });
      expect(await prompt(page).innerText()).toContain("This is sent to OpenAI and Google to produce the result");
      expect(await camera(page).count()).toBe(0);
      // Both answers are on screen and on top.
      for (const name of ["Allow", "Don't allow"]) {
        const box = (await page.getByRole("button", { name, exact: true }).boundingBox())!;
        expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
        const top = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.textContent?.trim(), [box.x + box.width / 2, box.y + box.height / 2]);
        expect(top).toBe(name);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);

      await page.getByRole("button", { name: "Don't allow" }).click();
      await page.getByText("Nothing was sent.", { exact: false }).waitFor();
      await page.waitForTimeout(800);
      expect(log.answers).toEqual([{ decision: "declined", companies: ["OpenAI", "Google"] }]);
      expect(await camera(page).count()).toBe(0);
      expect(log.scans).toBe(0);
    } finally { await page.context().close(); }
  });

  it("Allow: the answer is stored first, then the camera, then the photo", async () => {
    const { page, log } = await open(width, "unset");
    try {
      await page.getByRole("button", { name: "Scan a card" }).click();
      await prompt(page).waitFor({ timeout: 8000 });
      await page.getByRole("button", { name: "Allow", exact: true }).click();
      await camera(page).waitFor({ timeout: 8000 });
      expect(log.answers).toEqual([{ decision: "accepted", companies: ["OpenAI", "Google"] }]);
      await expect.poll(() => filledName(page), { timeout: 10_000 }).toBe("Jordan Rivera");
      expect(log.scans).toBe(1);
    } finally { await page.context().close(); }
  });
});

describe("already answered, or not readable", () => {
  it("already allowed: straight to the camera, nothing asked", async () => {
    const { page, log } = await open(390, "accepted");
    try {
      await page.getByRole("button", { name: "Scan a card" }).click();
      await camera(page).waitFor({ timeout: 8000 });
      await expect.poll(() => filledName(page), { timeout: 10_000 }).toBe("Jordan Rivera");
      expect(await prompt(page).count()).toBe(0);
      expect(log.answers).toEqual([]);
    } finally { await page.context().close(); }
  });

  it("said no before: asked again when they try to scan", async () => {
    const { page, log } = await open(390, "declined");
    try {
      await page.getByRole("button", { name: "Scan a card" }).click();
      await prompt(page).waitFor({ timeout: 8000 });
      expect(log.scans).toBe(0);
    } finally { await page.context().close(); }
  });

  it("the answer couldn't be read: the server refuses the photo, the prompt appears, and the same photo goes up after Allow", async () => {
    const { page, log } = await open(390, 500);
    log.scanAnswer = () => (log.answers.length
      ? { status: 200, body: FILLED }
      : { status: 403, body: { code: "AI_CONSENT_REQUIRED", reason: "unset", message: "SwiftCard needs your permission before using AI features." } });
    try {
      await page.getByRole("button", { name: "Scan a card" }).click();
      await camera(page).waitFor({ timeout: 8000 });
      await prompt(page).waitFor({ timeout: 10_000 });
      expect(log.scans).toBe(1);
      expect(await filledName(page)).toBe("");
      await page.getByRole("button", { name: "Allow", exact: true }).click();
      await expect.poll(() => filledName(page), { timeout: 10_000 }).toBe("Jordan Rivera");
      expect(log.scans).toBe(2);
      expect(await camera(page).count()).toBe(0);
    } finally { await page.context().close(); }
  });

  it("Escape closes the prompt and sends nothing", async () => {
    const { page, log } = await open(1280, "unset");
    try {
      await page.getByRole("button", { name: "Scan a card" }).click();
      await prompt(page).waitFor({ timeout: 8000 });
      await page.keyboard.press("Escape");
      await prompt(page).waitFor({ state: "detached" });
      expect(await page.locator("#add-contact-title").count()).toBe(1);
      expect(log.answers).toEqual([]);
      expect(log.scans).toBe(0);
    } finally { await page.context().close(); }
  });
});
