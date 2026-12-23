import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { drawQr, qrSvgMarkup, qrTarget } from "@/lib/qr-svg";

// Source pins for the 2026-10-14 page-weight pass (SEO audit: homepage HTML
// 2.4 MB, 1.9 MB of it inline QR path data; the autoplaying hero video was
// the LCP at 6.0 s; 3,698 DOM elements). Each line below is a measured cost
// that a later tidy-up would quietly put back.
const read = (p: string) => readFileSync(p, "utf8");
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");

describe("the homepage hero paints with no media to download", () => {
  const home = code("src/app/page.tsx");
  const hero = code("src/components/site/HomeHero.tsx");

  // Owner, 2026-10-18: the networking video was replaced by the navy-tinted
  // gradient from the launch posts. The hero must not quietly grow a video
  // (the old LCP at 6.0 s) or a full-bleed photo back.
  it("the hero has no <video>, no HeroVideo and no background photo", () => {
    for (const src of [home, hero]) {
      expect(src).not.toMatch(/<video/);
      expect(src).not.toContain("HeroVideo");
      expect(src).not.toContain("hero-bg-poster");
    }
  });

  // 2026-12 redesign (plan D.2, approved): the launch-post gradient gave way to
  // plain paper. The rule is the same one: nothing behind the headline to
  // download or paint first, so the headline is the largest paint and comes
  // with the HTML.
  it("the hero is plain paper: no gradient, no image behind the headline, words in the server HTML", () => {
    expect(hero).toMatch(/className="mk-section mk-paper /);
    expect(hero).not.toMatch(/gradient\(|url\(/);
    expect(read("src/components/site/HomeHero.tsx")).not.toMatch(/^["']use client["']/m);
    expect(hero).toContain("Meet someone. Keep them.");
  });
});

describe("marketing cards carry their QR as a cached image, the product inline", () => {
  it.each([
    "src/app/page.tsx",
    "src/app/for/[slug]/page.tsx",
    "src/app/templates/page.tsx",
  ])("%s wraps its cards in QrAsImages", (p) => {
    expect(code(p)).toContain("<QrAsImages>");
  });

  it("the card page and the app never do (the popup and PNG read the inline SVG)", () => {
    for (const p of ["src/app/[username]/page.tsx", "src/app/dashboard/page.tsx", "src/components/QRCodeModal.tsx"]) {
      expect(read(p)).not.toContain("QrAsImages");
    }
  });

  it("a vCard payload is always inline — personal data belongs in no URL", () => {
    const src = code("src/components/card-templates/MiniQR.tsx");
    expect(src).toMatch(/mode === "img" && !payload/);
  });

  it("the image route is immutable for a year on the CDN too, and only takes a hex colour", () => {
    const src = code("src/app/api/qr/route.ts");
    expect(src).toMatch(/max-age=31536000, s-maxage=31536000, immutable/);
    expect(src).toMatch(/isHexColor\(fg\)/);
  });

  it("draws the same code as a file and inline, with short numbers", () => {
    const target = qrTarget("swiftcard.me/alexmorgan");
    expect(target).toBe("https://swiftcard.me/alexmorgan");
    const d = drawQr(target)!;
    expect(d.count).toBeGreaterThan(20);
    expect(d.modules).not.toMatch(/\d\.\d{3,}/);
    const svg = qrSvgMarkup(target, "#111827")!;
    expect(svg).toContain(`viewBox="0 0 ${d.count} ${d.count}"`);
    expect(svg).toContain(d.modules);
    expect(svg.length).toBeLessThan(60_000);
  });
});

describe("below-the-fold replicas are built in the browser, not shipped in the HTML or the first chunks", () => {
  const home = code("src/app/page.tsx");
  const lazy = code("src/components/site/HomeLazy.tsx");

  // 2026-12 redesign: the six-persona showcase gave way to the hero's three
  // real frames, shown from lg (1024) where the old one waited for xl.
  it("the desktop hero frames are deferred and gated on the width that shows them", () => {
    expect(lazy).toMatch(/<Deferred when="idle" media="\(min-width: 1024px\)">\s*<HeroFrames \/>/);
    expect(lazy).toMatch(/<Deferred media="\(max-width: 1023\.98px\)"[^>]*>\s*<HeroFramesCompact \/>/);
    expect(code("src/components/site/HomeHero.tsx")).not.toMatch(/from "@\/components\/site\/HeroFrames"/);
  });

  // 2026-12 redesign, step 8b: the pain sections brought LeadCapturePhone (and
  // two pieces of DashboardDemo, which the DashboardDemo row covers). Step 8c:
  // the Teams dashboard went to /products/teams and the closing panel's card
  // went with the panel; HomeCardPhone now reaches the page only inside the
  // hero frames, which are this list's first row.
  it.each(["HeroFrames", "TemplateGallery", "LeadCapturePhone", "DashboardDemo", "HowItWorksScenes"])(
    "%s is a dynamic import the homepage never imports directly",
    (name) => {
      expect(lazy).toMatch(new RegExp(`dynamic\\(\\(\\) => import\\("@/components/site/${name}"\\)`));
      expect(home).not.toMatch(new RegExp(`from "@/components/site/${name}"`));
    },
  );

  // The Swift Links, Signature, Ways-to-share and Apple Watch sections moved to
  // their product pages (approved plan, 2026-12); their replicas went with them.
  it.each(["SwiftLinksPhone", "SignatureDemo", "ShareWaysPhones", "WatchShareImage", "TeamsDashboard"])(
    "%s left the homepage with its section",
    (name) => {
      expect(lazy).not.toContain(`@/components/site/${name}`);
      expect(home).not.toContain(name);
    },
  );

  // HomeCardPhone kept its own row until step 8c took the closing panel's card
  // away. It still reaches the homepage, inside the hero frames only, and the
  // rule that row held still holds: never shipped in the page's own chunk.
  it("HomeCardPhone reaches the homepage only inside the lazy hero frames", () => {
    expect(home).not.toContain("HomeCardPhone");
    expect(lazy).not.toContain("@/components/site/HomeCardPhone");
    expect(lazy).toMatch(/dynamic\(\(\) => import\("@\/components\/site\/HeroFrames"\)/);
    expect(code("src/components/site/HeroFrames.tsx")).toContain("HomeCardPhone");
  });

  it("every lazy component mounts through a Deferred", () => {
    const renders = lazy.match(/<(HeroFramesCompact|HeroFrames|TemplateGallery|LeadCapturePhone|DashboardTrafficDemo|ContactListDemo|DashboardDemo|TeamsDashboard|HomeCardPhone|Scene)\b/g) ?? [];
    expect(renders.length).toBe(8);
    for (const r of renders) {
      const at = lazy.indexOf(r);
      expect(lazy.lastIndexOf("<Deferred", at), r).toBeGreaterThan(lazy.lastIndexOf("</Deferred>", at));
    }
  });

  it("the section copy around them stays server-rendered in page.tsx", () => {
    for (const heading of [
      "From hello to",
      "They'll still have your number next month.",
      "Get their number back, not just give yours.",
      "goes out while you&apos;re on the next job.",
      "Know when they open your card again.",
      "Everyone you met, in one list.",
      "Free to start. Pro is",
      "People who meet people for a living.",
      // Two lines from 640px (6ece8163), so each sentence is its own span.
      "Every card on brand.</span>",
      "Every contact in one place.</span>",
      "Be the one they remember.",
    ]) {
      expect(home, heading).toContain(heading);
    }
    expect(home).not.toContain("<Deferred");
  });

  it("ScrollReveal observes elements added after load, so a deferred block is never stuck invisible", () => {
    const src = code("src/components/ScrollReveal.tsx");
    expect(src).toMatch(/new MutationObserver/);
    expect(src).toMatch(/mo\.observe\(document\.body, \{ childList: true, subtree: true \}\)/);
  });
});
