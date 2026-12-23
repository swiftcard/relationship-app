import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { OWN_MARKETING_IMAGE, tileMedia } from "@/lib/swiftlink-tiles";

// ── Marketing page weight, 2026-12-23 ────────────────────────────────────────
//
//  • The Swift Links demo addressed its tile pictures as
//    https://swiftcard.me/marketing/…, so every local build and preview
//    fetched them from production, directly and again through /api/img-proxy
//    for the label-colour check. They are paths now.
//  • The 900px demo headshot was downloaded for 28–136px avatars; those use a
//    480px copy, and the 600px face crop shown at 42px is 160px.
//  • /products/[slug] imported all eight demos into one server page, so every
//    product page shipped all eight (402 KB of script against 182 KB on
//    /compare). They load through ProductDemos, one chunk each.

const ROOT = process.cwd();
const code = (f: string) => readFileSync(join(ROOT, f), "utf8");

describe("our own marketing pictures are paths, never production URLs", () => {
  it.each(["/marketing/ll-video.jpg", "/marketing/ll-listings.jpg", "/marketing/demo-girl-480.jpg", "/marketing/a.png", "/marketing/b.webp"])(
    "accepts %s",
    (u) => expect(OWN_MARKETING_IMAGE.test(u)).toBe(true),
  );
  it.each([
    "//evil.example/marketing/a.jpg", "/marketing/../api/qr.jpg", "/marketing/sub/a.jpg", "/api/img-proxy?url=x.jpg",
    "/marketing/a.svg", "/marketing/A.JPG", "/marketing/a.jpg?x=1", "marketing/a.jpg", "/showcase/maya.jpg", "javascript:/marketing/a.jpg",
  ])("rejects %s", (u) => expect(OWN_MARKETING_IMAGE.test(u)).toBe(false));

  it("a tile shows one as an image, on a paid page only, and never as a video", () => {
    expect(tileMedia({ media: { url: "/marketing/ll-video.jpg", type: "image" } }, true)).toEqual({ url: "/marketing/ll-video.jpg", type: "image" });
    expect(tileMedia({ media: { url: "/marketing/ll-video.jpg", type: "image" } }, false)).toBeNull();
    expect(tileMedia({ media: { url: "/marketing/ll-video.jpg", type: "video" } }, true)).toBeNull();
    expect(tileMedia({ media: { url: "/elsewhere/x.jpg", type: "image" } }, true)).toBeNull();
  });

  it("the label-colour check reads them directly, not through the proxy", () => {
    const src = code("src/components/SwiftLinkButtons.tsx");
    expect(src).toMatch(/el\.src = OWN_MARKETING_IMAGE\.test\(imgUrl\) \? imgUrl : `\/api\/img-proxy/);
  });

  it("the demo's tiles use paths", () => {
    const src = code("src/components/site/SwiftLinksPhone.tsx");
    expect(src).toContain("const pic = (file: string) => ({ url: `/marketing/${file}`, type: \"image\" as const });");
  });

  it("no marketing component points a picture at the production origin", () => {
    const dir = join(ROOT, "src/components/site");
    for (const f of readdirSync(dir).filter((n) => /\.tsx?$/.test(n))) {
      const src = readFileSync(join(dir, f), "utf8");
      expect(src, f).not.toMatch(/\$\{APP_URL\}\/(marketing|showcase)\//);
      expect(src, f).not.toMatch(/https:\/\/swiftcard\.me\/(marketing|showcase)\//);
    }
  });
});

describe("the demo headshot is sized for where it is shown", () => {
  it("the small copy is 480px and light; the face crop is 160px", async () => {
    const small = await sharp(join(ROOT, "public/marketing/demo-girl-480.jpg")).metadata();
    expect([small.width, small.height]).toEqual([480, 480]);
    expect(statSync(join(ROOT, "public/marketing/demo-girl-480.jpg")).size).toBeLessThan(60_000);
    const face = await sharp(join(ROOT, "public/marketing/demo-girl-face.jpg")).metadata();
    expect([face.width, face.height]).toEqual([160, 160]);
    expect(statSync(join(ROOT, "public/marketing/demo-girl-face.jpg")).size).toBeLessThan(12_000);
  });

  it("only the Swift Links cover (319px, 3x on a phone) uses the 900px file", () => {
    const dir = join(ROOT, "src/components/site");
    const users = readdirSync(dir).filter((n) => /\.tsx$/.test(n)).filter((n) => {
      const src = readFileSync(join(dir, n), "utf8");
      return /\bDEMO_HEADSHOT\b/.test(src) || src.includes('"/marketing/demo-girl.jpg"');
    });
    expect(users).toEqual(["SwiftLinksPhone.tsx"]);
    expect(code("src/app/templates/page.tsx")).not.toMatch(/\bDEMO_HEADSHOT\b|demo-girl\.jpg/);
  });

  it("every sample-with-photo on a marketing page swaps in the small copy", () => {
    // DEMO_SAMPLE_WITH_PHOTO: the marketing copy of SAMPLE_DATA_WITH_PHOTO,
    // with .example addresses (demo-card.ts, 2026-12-23).
    for (const f of ["src/app/templates/page.tsx", "src/components/site/AiDesignerShowcase.tsx", "src/components/site/SignatureDemo.tsx"]) {
      const src = code(f);
      const uses = src.match(/withoutSocials\((?:DEMO_SAMPLE|SAMPLE_DATA)_WITH_PHOTO\)[^\n]*/g) ?? [];
      expect(uses.length, f).toBeGreaterThan(0);
      for (const u of uses) expect(u, f).toContain("photoUrl: DEMO_HEADSHOT_SMALL");
    }
  });
});

describe("a product page downloads only its own demo", () => {
  // The two mini builders joined in the 2026-12 redesign (moved from the homepage).
  const DEMOS = ["TemplateGallery", "SwiftLinksPhone", "SignatureDemo", "LeadCapturePhone", "DashboardDemo", "TeamsDashboard", "ShareWaysPhones", "WatchShareImage", "SwiftLinkMiniBuilder", "SignatureMiniBuilder"];

  it("the product page imports no demo module directly", () => {
    const src = code("src/app/products/[slug]/page.tsx");
    for (const d of DEMOS) expect(src, d).not.toContain(`from "@/components/site/${d}"`);
    expect(src).toContain('from "@/components/site/ProductDemos"');
  });

  it("ProductDemos is a client module with one server-rendered dynamic import per demo", () => {
    const src = code("src/components/site/ProductDemos.tsx");
    expect(src.startsWith('"use client";')).toBe(true);
    for (const d of DEMOS) expect(src).toContain(`export const Product${d} = dynamic(() => import("./${d}"));`);
    expect(src).not.toMatch(/ssr:\s*false/);
  });
});
