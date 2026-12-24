import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { build, type Plugin } from "esbuild";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Browser, Page } from "playwright";
import { appCss, launchBrowser } from "./harness";
import { TRIAL_DAYS, PLAN_PRICES } from "@/lib/plan";
import { PLAN_DESCRIPTIONS } from "@/lib/plan-content";

// ─────────────────────────────────────────────────────────────────────────────
// THE PLAN STEP, AS A PERSON SEES IT — web and iPhone app, phone and desktop.
//
// Owner, 2026-09-30, after signing up in the app: no Free / Pro / Office tabs
// (scroll to find Free and Office) and a Pro card that didn't look like the
// website's. Later that day: no Monthly / Annual switch in the app (Apple's
// sheet asks), and a place to type a promo code. The real PlanCards is mounted in
// Chromium with the app's real CSS, inside .sc-app like /welcome, and what is
// asserted is what is on screen: which card shows, which tab is on, what the
// Pro card says, whether anything spills off a 390px phone.
//
// Stubbed, because a headless browser has neither: StoreKit (useIapOffer —
// the App Store's prices) and the app's Supabase session (so the Apple
// purchase button renders as it does for a signed-in person).
// ─────────────────────────────────────────────────────────────────────────────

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
  tmp = mkdtempSync(join(cache, "plan-cards-"));
  writeFileSync(join(tmp, "iap-offer-stub.ts"), `
    export type IapOffer = any;
    export function useIapOffer() { return (window as any).__offer; }
  `);
  writeFileSync(join(tmp, "supabase-stub.ts"), `
    export function createBrowserClient() {
      return { auth: { getSession: async () => ({ data: { session: { user: { id: "u1" } } } }) } };
    }
  `);
  writeFileSync(join(tmp, "entry.tsx"), `
    import { createRoot } from "react-dom/client";
    import { createElement as h } from "react";
    import PlanCards from "@/components/PlanCards";
    (window as any).__paid = [];
    (window as any).mount = (trialEligible: boolean) => {
      createRoot(document.getElementById("root")!).render(
        h("main", { className: "sc-app min-h-screen bg-gray-950 px-5 py-12" },
          h("div", { className: "max-w-6xl mx-auto" },
            h(PlanCards, {
              onFree: () => {},
              onPaid: (plan: string, annual: boolean, seats: number) => (window as any).__paid.push({ plan, annual, seats }),
              trialEligible,
            }))),
      );
    };
  `);
  const stubs: Plugin = {
    name: "stubs",
    setup(b) {
      b.onResolve({ filter: /^@\/lib\/use-iap-price$/ }, () => ({ path: join(tmp, "iap-offer-stub.ts") }));
      b.onResolve({ filter: /^@supabase\/ssr$/ }, () => ({ path: join(tmp, "supabase-stub.ts") }));
    },
  };
  const out = await build({
    entryPoints: [join(tmp, "entry.tsx")], bundle: true, write: false, format: "iife", platform: "browser", jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    alias: { "@": resolve("src") },
    plugins: [stubs],
    loader: { ".svg": "text" },
    banner: { js: "var process = { env: { NODE_ENV: \"production\" } };" },
  });
  bundle = out.outputFiles[0].text;
}, 240_000);
afterAll(async () => { await browser?.close(); if (tmp) rmSync(tmp, { recursive: true, force: true }); });

// StoreKit's answer for a new Apple ID in the US storefront.
const STOREKIT = { status: "ready", monthly: "$4.99", trial: true };
const esc = (s: string) => s.replace(/[$.]/g, "\\$&");

async function open(o: { width: number; native?: boolean; light?: boolean; trialEligible?: boolean; offer?: object; promoCheck?: { status: number; body: object } }): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: o.width, height: 900 } });
  const page = await ctx.newPage();
  await page.route(`${ORIGIN}/api/**`, (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"eligible":true}' }));
  if (o.promoCheck) {
    const { status, body } = o.promoCheck;
    await page.route(`${ORIGIN}/api/promo/check`, (r) => r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) }));
  }
  await page.route(`${ORIGIN}/`, (r) => r.fulfill({
    status: 200, contentType: "text/html",
    body: `<!doctype html><html${o.light ? ' data-sc-theme="light"' : ""}><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head>
           <body><div id="root"></div><script>${bundle}</script></body></html>`,
  }));
  await page.addInitScript((offer) => { (window as unknown as { __offer: unknown }).__offer = offer; }, o.offer ?? STOREKIT);
  if (o.native) {
    // The shell: WKWebView's bridge, plus the ExternalPurchase plugin that
    // lets Office and a promo code leave for the default browser (recorded).
    await page.addInitScript(() => {
      const w = window as unknown as Record<string, unknown>;
      const opened: string[] = [];
      w.__opened = opened;
      w.webkit = { messageHandlers: { bridge: {} } };
      w.Capacitor = { isNativePlatform: () => true, Plugins: { ExternalPurchase: { open: async (a: { url: string }) => { opened.push(a.url); return { opened: true }; } } } };
    });
  }
  await page.goto(`${ORIGIN}/`);
  await page.evaluate((t) => (window as unknown as { mount: (t: boolean) => void }).mount(t), o.trialEligible ?? true);
  // Mount effects: native detection, the link-out check, and — in the app —
  // the purchase button, which renders only once its async status resolves.
  // Wait for the button itself rather than a fixed delay that a loaded CI
  // runner can outlast.
  await page.locator("button", { hasText: /^(Try Pro free for \d+ days →|Get Pro →)$/ }).first().waitFor({ state: "attached", timeout: 15_000 });
  await page.waitForTimeout(150);
  return page;
}

/** What is actually on screen. */
function snapshot(page: Page) {
  return page.evaluate(() => {
    const seen = (el: Element | null) => !!el && (el as HTMLElement).offsetParent !== null && getComputedStyle(el).visibility !== "hidden";
    const card = (heading: string) =>
      [...document.querySelectorAll("div.rounded-\\[28px\\]")].find((d) => d.querySelector("p")?.textContent?.startsWith(heading)) as HTMLElement | undefined;
    const free = card("Free"), pro = card("Pro"), office = card("Office");
    const tabs = [...document.querySelectorAll("button[aria-pressed]")].filter((b) => ["Free", "Pro", "Office"].includes(b.textContent ?? ""));
    const toggle = document.querySelector('button[aria-label="Toggle annual billing"]');
    const r = (el?: HTMLElement) => el?.getBoundingClientRect();
    return {
      freeShown: seen(free ?? null), proShown: seen(pro ?? null), officeShown: seen(office ?? null),
      tabs: tabs.filter(seen).map((b) => ({ label: b.textContent, on: b.getAttribute("aria-pressed") === "true" })),
      toggleShown: seen(toggle),
      proText: pro?.innerText ?? "",
      officeText: office?.innerText ?? "",
      proFeatureColor: pro ? getComputedStyle(pro.querySelector("li")!).color : "",
      tops: { free: r(free)?.top, pro: r(pro)?.top, office: r(office)?.top },
      lefts: { free: r(free)?.left, pro: r(pro)?.left, office: r(office)?.left },
      overflowX: document.scrollingElement!.scrollWidth - window.innerWidth,
      bodyText: document.body.innerText,
    };
  });
}

const tab = (page: Page, label: string) => page.locator("button[aria-pressed]", { hasText: new RegExp(`^${label}$`) }).click();

for (const native of [false, true]) {
  const who = native ? "iPhone app" : "website";

  describe(`${who}, phone (390px)`, () => {
    it(`opens on the Pro tab ${native ? "with no" : "with the"} Monthly / Annual switch — Free and Office one tap away, no scrolling`, async () => {
      const page = await open({ width: 390, native });
      try {
        const s = await snapshot(page);
        expect(s.tabs).toEqual([{ label: "Free", on: false }, { label: "Pro", on: true }, { label: "Office", on: false }]);
        // The app has none: tapping Pro opens Apple's sheet, which asks.
        expect(s.toggleShown).toBe(!native);
        expect(s.proShown).toBe(true);
        expect(s.freeShown).toBe(false);
        expect(s.officeShown).toBe(false);
        expect(s.overflowX).toBeLessThanOrEqual(0);

        await tab(page, "Free");
        const f = await snapshot(page);
        expect(f.freeShown && !f.proShown && !f.officeShown).toBe(true);
        expect(f.toggleShown, "no switch on the Free tab, where it changes nothing").toBe(false);

        await tab(page, "Office");
        const o = await snapshot(page);
        expect(o.officeShown && !o.proShown && !o.freeShown).toBe(true);
        expect(o.officeText).toContain("FOR TEAMS");
        expect(o.overflowX).toBeLessThanOrEqual(0);
      } finally { await page.context().close(); }
    });

    it("Pro reads exactly like /pricing: Free for the first 14 days, then the price, and 'Try Pro free'", async () => {
      const page = await open({ width: 390, native });
      try {
        const m = await snapshot(page);
        expect(m.proText).toMatch(new RegExp(`Free\\s+for your first ${TRIAL_DAYS} days`));
        expect(m.proText).toMatch(/then \$4\.99 \/ month · cancel anytime/);
        expect(m.proText).toContain(`Try Pro free for ${TRIAL_DAYS} days →`);
        // No "most popular" chip on any plan chooser (owner, 2026-12-23).
        expect(m.proText).not.toMatch(/most popular/i);
        if (native) return; // annual is offered in Apple's sheet in the app

        await page.click('button[aria-label="Toggle annual billing"]');
        const a = await snapshot(page);
        expect(a.proText).toMatch(new RegExp(`then ${esc(`$${PLAN_PRICES.PRO_ANNUAL_CENTS / 100}`)} / year · cancel anytime`));
        expect(a.proText).toMatch(/~\$4\.50\/mo · Save 10%/);
        expect(a.bodyText).toContain("SAVE 10%");
      } finally { await page.context().close(); }
    });
  });

  describe(`${who}, desktop (1280px)`, () => {
    it("three cards side by side, no tabs, Pro raised", async () => {
      const page = await open({ width: 1280, native });
      try {
        const s = await snapshot(page);
        expect(s.tabs).toEqual([]);
        expect(s.freeShown && s.proShown && s.officeShown).toBe(true);
        expect(s.lefts.free!).toBeLessThan(s.lefts.pro!);
        expect(s.lefts.pro!).toBeLessThan(s.lefts.office!);
        expect(s.tops.pro!).toBeLessThan(s.tops.free!); // md:-mt-6
        expect(s.overflowX).toBeLessThanOrEqual(0);
      } finally { await page.context().close(); }
    });
  });

  // Owner, 2026-11-03: the glare that sweeps across Pro was gone from every
  // plan chooser (see plan-cards-single-source). Measured, not grepped: the
  // band exists, animates, is clipped by the card, and actually moves.
  it(`${who}: a glare sweeps across the Pro card`, async () => {
    const page = await open({ width: 390, native, light: true });
    try {
      // `ms`: the sweep's own clock, set directly (paused), so the check never
      // lands in the band's rest between passes.
      // `onCard`: does any of the band land inside the card? Worked out from
      // its real transform, row by row, because the band leans: its left edge
      // at the card's top is not its left edge at the bottom.
      const at = (ms: number) => page.evaluate((t) => {
        const pro = [...document.querySelectorAll("div.rounded-\\[28px\\]")].find((d) => d.querySelector("p")?.textContent === "Pro") as HTMLElement;
        const band = pro.querySelector(".rd-glisten-sweep") as HTMLElement | null;
        if (!band) return null;
        const anim = band.getAnimations()[0];
        if (anim) { anim.pause(); anim.currentTime = t; }
        const s = getComputedStyle(band);
        const W = pro.clientWidth, H = pro.clientHeight;
        const m = new DOMMatrix(s.transform);
        const x0 = band.offsetLeft, y0 = band.offsetTop, w = band.offsetWidth, h = band.offsetHeight;
        const ox = x0 + w / 2, oy = y0 + h / 2; // transform-origin: center
        const tp = (x: number, y: number) => { const p = m.transformPoint(new DOMPoint(x - ox, y - oy)); return [p.x + ox, p.y + oy]; };
        const tl = tp(x0, y0), bl = tp(x0, y0 + h), tr = tp(x0 + w, y0);
        const leftAt = (y: number) => tl[0] + (bl[0] - tl[0]) * (y - tl[1]) / (bl[1] - tl[1]);
        let onCard = false;
        for (let i = 0; i <= 40; i++) { const y = (H * i) / 40, l = leftAt(y); if (l + (tr[0] - tl[0]) > 1 && l < W - 1) onCard = true; }
        return {
          animation: s.animationName, position: s.position, opacity: s.opacity, display: s.display,
          clipped: getComputedStyle(pro).overflow === "hidden",
          // The band reaches past the card's top and bottom (no gap at an end).
          spans: Math.min(tl[1], tr[1]) <= 0 && bl[1] >= H,
          onCard, mid: leftAt(H / 2), tall: H / W,
        };
      }, ms);
      const a = await at(300);
      expect(a, "the Pro card has no glare element").not.toBeNull();
      expect(a!.animation).toBe("rd-glisten-card");
      expect(a!.position).toBe("absolute");
      expect(a!.display).not.toBe("none");
      expect(Number(a!.opacity)).toBeGreaterThan(0);
      expect(a!.clipped).toBe(true);
      // The card this runs on is the real, tall one (>2× as tall as wide):
      // the shape that left the old path parked in a corner.
      expect(a!.tall).toBeGreaterThan(2);
      const b = await at(1500);
      expect(b!.mid - a!.mid, "the glare is not moving across the card").toBeGreaterThan(50);
      expect(b!.onCard && b!.spans, "mid-sweep, the glare is not across the card").toBe(true);
      // Owner, 2026-11-03: "when it gets to the bottom right, it pauses. I want
      // it to just completely go all the way through". The old path left the
      // band in the bottom-right corner through the whole rest, and its
      // ease-in-out crawled through that corner on the way. Start, end and the
      // beat between passes: off the card…
      for (const t of [0, 2800, 3300, 3950]) {
        expect((await at(t))!.onCard, `the glare sits on the card at ${t}ms of its 4s cycle`).toBe(false);
      }
      // …and as fast leaving the bottom-right as it is crossing the middle.
      const [m1, m2, e1, e2] = [await at(1300), await at(1500), await at(2500), await at(2700)];
      const middle = m2!.mid - m1!.mid, leaving = e2!.mid - e1!.mid;
      expect(leaving / middle, "the glare slows down at the bottom-right").toBeGreaterThan(0.95);
    } finally { await page.context().close(); }
  });

  it(`${who}: the Pro card keeps white ink in the light theme`, async () => {
    const page = await open({ width: 390, native, light: true });
    try {
      expect((await snapshot(page)).proFeatureColor).toBe("rgb(255, 255, 255)");
    } finally { await page.context().close(); }
  });
}

describe("what only the app does", () => {
  it("nothing moves when StoreKit answers: the price keeps its space", async () => {
    // StoreKit still answering: no price, no trial answer yet.
    const loading = { status: "loading", monthly: null, trial: null };
    const measure = (page: Page) => page.evaluate((proDesc) => {
      const pro = [...document.querySelectorAll("div.rounded-\\[28px\\]")].find((d) => d.querySelector("p")?.textContent === "Pro")!;
      const desc = [...pro.querySelectorAll("p")].find((p) => p.textContent === proDesc)!;
      return desc.getBoundingClientRect().top - pro.getBoundingClientRect().top;
    }, PLAN_DESCRIPTIONS.pro);
    const a = await open({ width: 390, native: true, offer: loading });
    const b = await open({ width: 390, native: true });
    try {
      const [before, after] = [await measure(a), await measure(b)];
      expect(Math.abs(before - after), "the Pro card's text jumped when the price arrived").toBeLessThan(1);
    } finally { await a.context().close(); await b.context().close(); }
  });

  // A Pro code Apple doesn't have (money off): the Pro card's OWN button
  // becomes "Use SAVE30 on swiftcard.me →". Owner, 2026-10-02: the box said a
  // code applied, the Pro button sold the plain plan, and the code was gone.
  it("a Pro code Apple can't take turns the Pro button into 'Use it on swiftcard.me' with the code filled in", async () => {
    const page = await open({
      width: 390, native: true,
      promoCheck: { status: 200, body: { ok: true, code: "SAVE30", label: "30% off", detail: "This code is for Pro, billed monthly. Choose that plan below.", forPro: true, apple: false } },
    });
    try {
      await page.getByRole("button", { name: "Have a promo code?" }).click();
      await page.getByLabel("Promo code").fill("save30");
      await page.getByRole("button", { name: "Apply" }).click();
      await page.getByText("✓ SAVE30: 30% off").waitFor({ timeout: 5_000 });
      const body = await page.evaluate(() => document.body.innerText);
      // The website's chooser says "below"; in the app the plan is picked on the site.
      expect(body).toContain("This code is for Pro, billed monthly.");
      expect(body).not.toContain("Choose that plan below");
      expect(body).toContain("Added to the Pro plan. Tap its button to use it.");
      // One action, on the Pro card — the plain Apple button is gone.
      expect(await page.getByRole("button", { name: "Use it on swiftcard.me →" }).count()).toBe(0);
      expect(await page.getByRole("button", { name: /^Try Pro free for \d+ days →$/ }).count()).toBe(0);
      const s = await snapshot(page);
      expect(s.proText).toContain("Opens swiftcard.me in your browser with the code filled in");
      await page.getByRole("button", { name: "Use SAVE30 on swiftcard.me →" }).click();
      await page.waitForFunction(() => (window as unknown as { __opened: string[] }).__opened.length > 0);
      const opened = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
      expect(opened).toEqual(["https://swiftcard.me/welcome?promo=SAVE30&src=ios_link"]);
      expect((await snapshot(page)).overflowX).toBeLessThanOrEqual(0);
    } finally { await page.context().close(); }
  });

  it("a free-time code Apple has turns the Pro card into that offer, redeemed through Apple", async () => {
    const page = await open({
      width: 390, native: true,
      promoCheck: { status: 200, body: { ok: true, code: "DEMISHA", label: "Two months free", detail: "This code is for Pro, billed monthly. Choose that plan below.", forPro: true, apple: true } },
    });
    try {
      await page.getByRole("button", { name: "Have a promo code?" }).click();
      await page.getByLabel("Promo code").fill("demisha");
      await page.getByRole("button", { name: "Apply" }).click();
      await page.getByText("✓ DEMISHA: Two months free").waitFor({ timeout: 5_000 });
      const s = await snapshot(page);
      // The website's Pro block, with the code's free period and StoreKit's price.
      expect(s.proText).toMatch(/Free\s+for your first two months/);
      expect(s.proText).toMatch(/then \$4\.99 \/ month · cancel anytime/);
      expect(s.proText).not.toMatch(/14 days/);
      expect(s.proText).toContain("Code DEMISHA · Apple shows your offer before you confirm");
      expect(await page.getByRole("button", { name: "Try Pro free for two months →" }).count()).toBe(1);
      expect(await page.getByRole("button", { name: /swiftcard\.me/ }).count()).toBe(0);
      expect(s.overflowX).toBeLessThanOrEqual(0);
      // Removing the code puts the normal Pro card back.
      await page.getByRole("button", { name: "Remove" }).click();
      await page.getByRole("button", { name: /^Try Pro free for \d+ days →$/ }).waitFor({ timeout: 5_000 });
    } finally { await page.context().close(); }
  });

  it("an Office code keeps its own 'Use it on swiftcard.me' and leaves the Pro card alone", async () => {
    const page = await open({
      width: 390, native: true,
      promoCheck: { status: 200, body: { ok: true, code: "TEAM20", label: "20% off", detail: "the first payment", forPro: false, apple: false } },
    });
    try {
      await page.getByRole("button", { name: "Have a promo code?" }).click();
      await page.getByLabel("Promo code").fill("team20");
      await page.getByRole("button", { name: "Apply" }).click();
      await page.getByRole("button", { name: "Use it on swiftcard.me →" }).waitFor({ timeout: 5_000 });
      expect(await page.getByRole("button", { name: /^Try Pro free for \d+ days →$/ }).count()).toBe(1);
    } finally { await page.context().close(); }
  });

  it("a free-time code is switched on at swiftcard.me, never in the app", async () => {
    const page = await open({
      width: 390, native: true,
      promoCheck: { status: 422, body: { error: "This code switches Pro on for free — no payment needed.", grant: true } },
    });
    try {
      await page.getByRole("button", { name: "Have a promo code?" }).click();
      await page.getByLabel("Promo code").fill("TESTER");
      await page.getByRole("button", { name: "Apply" }).click();
      await page.getByRole("button", { name: "Switch it on at swiftcard.me →" }).waitFor({ timeout: 5_000 });
      expect(await page.getByRole("button", { name: "Switch it on", exact: true }).count()).toBe(0);
    } finally { await page.context().close(); }
  });

  it("a code that doesn't exist says so and offers another try", async () => {
    const page = await open({
      width: 390, native: true,
      promoCheck: { status: 422, body: { error: "That code isn't valid. Check the spelling — it may also have ended." } },
    });
    try {
      await page.getByRole("button", { name: "Have a promo code?" }).click();
      await page.getByLabel("Promo code").fill("NOPE");
      await page.getByRole("button", { name: "Apply" }).click();
      await page.getByText("NOPE: That code isn't valid.", { exact: false }).waitFor({ timeout: 5_000 });
      expect(await page.getByRole("button", { name: /swiftcard\.me/ }).count()).toBe(0);
      await page.getByRole("button", { name: "Try another code" }).click();
      await page.getByLabel("Promo code").waitFor();
    } finally { await page.context().close(); }
  });

  it("Office carries no price and leaves for swiftcard.me; no web price anywhere", async () => {
    const page = await open({ width: 390, native: true });
    try {
      await tab(page, "Office");
      const s = await snapshot(page);
      expect(s.officeText).toContain("Get Office on swiftcard.me →");
      expect(s.officeText).not.toMatch(/\$\d|per user|Team size/);
      // Every price on the page is StoreKit's (the stub), never PLAN_PRICES'.
      expect(s.bodyText).not.toMatch(/Get Office ·/);
    } finally { await page.context().close(); }
  });

  it("an Apple ID that can't get the trial sees the plain price and 'Get Pro'", async () => {
    const page = await open({ width: 390, native: true, trialEligible: false });
    try {
      const s = await snapshot(page);
      expect(s.proText).not.toMatch(/for your first/);
      expect(s.proText).toMatch(/\$4\.99\s*\/ month/);
      expect(s.proText).toContain("Get Pro →");
    } finally { await page.context().close(); }
  });
});

describe("what only the website does", () => {
  it("the switch reaches Stripe: annual Pro and annual Office with the seats picked", async () => {
    const page = await open({ width: 1280 });
    try {
      await page.click('button[aria-label="Toggle annual billing"]');
      await page.getByRole("button", { name: `Try Pro free for ${TRIAL_DAYS} days →` }).click();
      await page.getByRole("button", { name: "5 users", exact: true }).click();
      await page.getByRole("button", { name: /^Get Office · / }).click();
      const paid = await page.evaluate(() => (window as unknown as { __paid: unknown[] }).__paid);
      expect(paid).toEqual([{ plan: "pro", annual: true, seats: 1 }, { plan: "office", annual: true, seats: 5 }]);
    } finally { await page.context().close(); }
  });
});
