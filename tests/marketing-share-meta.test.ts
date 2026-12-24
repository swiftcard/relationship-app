import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { marketingShare, SITE_SHARE_IMAGE } from "@/lib/share-meta";

// ── Marketing pages share WITH a picture and under their OWN title ───────────
//
// Audit 2026-12-23: 27 product, /for, compare and FAQ pages shared on LinkedIn,
// iMessage, Facebook and Slack with no picture. Each set its own `openGraph`,
// and Next merges metadata shallowly, so that block replaced the root layout's
// whole `openGraph`, picture included. The pages that set none kept the picture
// but shared under the homepage's title ("/pricing" looked like the homepage).
// Every marketing page now builds its share blocks with marketingShare().

const ROOT = process.cwd();
const code = (f: string) => readFileSync(join(ROOT, f), "utf8");

const MARKETING_METADATA_FILES = [
  "src/app/pricing/layout.tsx",
  "src/app/about/page.tsx",
  "src/app/company/page.tsx",
  "src/app/press/page.tsx",
  "src/app/contact/layout.tsx",
  "src/app/templates/layout.tsx",
  "src/app/testimonials/page.tsx",
  "src/app/compare/page.tsx",
  "src/app/compare/[slug]/page.tsx",
  "src/app/blog/page.tsx",
  "src/app/blog/[slug]/page.tsx",
  "src/app/demo/layout.tsx",
  "src/app/download/page.tsx",
  "src/app/faq/page.tsx",
  "src/app/for/[slug]/page.tsx",
  "src/app/products/[slug]/page.tsx",
  "src/app/business-card-view-tracking/page.tsx",
  "src/app/link-in-bio-with-analytics/page.tsx",
];

// Public card pages build their own preview of the real card; not marketing.
const CARD_ROUTES = /^src\/app\/(\[username\]|links\/\[username\]|p\/\[slug\]|card\/)/;

function routeFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) routeFiles(full, out);
    else if (/^(page|layout)\.tsx?$/.test(name)) out.push(relative(ROOT, full));
  }
  return out;
}

describe("marketingShare()", () => {
  const meta = marketingShare({ title: "SwiftCard pricing", description: "Plans and prices.", path: "/pricing" });

  it("carries the site picture in the Open Graph block", () => {
    expect(meta.openGraph).toMatchObject({
      title: "SwiftCard pricing",
      description: "Plans and prices.",
      siteName: "SwiftCard",
      images: [SITE_SHARE_IMAGE],
    });
    expect((meta.openGraph as { url: string }).url).toMatch(/\/pricing$/);
  });

  it("gives X/Twitter the same title, description and picture", () => {
    expect(meta.twitter).toMatchObject({
      card: "summary_large_image",
      title: "SwiftCard pricing",
      description: "Plans and prices.",
      images: [SITE_SHARE_IMAGE.url],
    });
  });

  it("points at the route the root opengraph-image file serves", () => {
    expect(SITE_SHARE_IMAGE.url).toBe("/opengraph-image");
    expect(code("src/app/opengraph-image.tsx")).toMatch(/size = \{ width: 1200, height: 630 \}/);
  });
});

describe("every marketing page builds its share blocks with marketingShare()", () => {
  it.each(MARKETING_METADATA_FILES)("%s", (file) => {
    const src = code(file);
    expect(src).toContain('from "@/lib/share-meta"');
    expect(src).toMatch(/\.\.\.marketingShare\(\{/);
    // A hand-built block replaces the root one and drops the picture.
    expect(src).not.toMatch(/\bopenGraph:\s*\{/);
  });
});

describe("no page outside the card routes hand-builds an openGraph block without a picture", () => {
  const files = routeFiles(join(ROOT, "src/app")).filter((f) => f !== "src/app/layout.tsx" && !CARD_ROUTES.test(f));
  it("found the route files", () => expect(files.length).toBeGreaterThan(30));
  it.each(files)("%s", (file) => {
    const src = code(file);
    if (!/\bopenGraph:\s*\{/.test(src)) return;
    expect(src, `${file} sets openGraph by hand: use marketingShare() or include images`).toMatch(/images:/);
  });
});
