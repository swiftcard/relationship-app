// ── Every marketing page's title, description and canonical (SEO pass) ──────
//
// 2026-12 redesign, step 13. The audit found titles over 65 characters
// (Google cuts them off) on the /compare hub, two /for pages and five compare
// pages; descriptions over 160 (cut off too) on nine pages; and no canonical
// on /privacy, /terms, /sms-terms and /sms-consent. This reads each page's
// own metadata (the static export, or generateMetadata for every slug) so a
// new page or a reworded one can't quietly go back over.
//
// It lives in the render suite only because these modules import CSS, which
// the render config knows how to load. No browser is opened.
//
// Not covered here, on purpose:
// - /login: an auth page, untouched by the redesign;
// - /blog posts: their titles come from the database (Blog Writer).

import { describe, expect, it, vi } from "vitest";
import type { Metadata } from "next";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  notFound: () => { throw new Error("notFound"); },
  redirect: () => { throw new Error("redirect"); },
}));

type Mod = { metadata?: Metadata; generateMetadata?: (a: { params: Promise<{ slug: string }> }) => Promise<Metadata>; generateStaticParams?: () => { slug: string }[] };

const STATIC: [path: string, load: () => Promise<Mod>][] = [
  ["/", () => import("@/app/page")],
  ["/pricing", () => import("@/app/pricing/layout")],
  ["/compare", () => import("@/app/compare/page")],
  ["/contact", () => import("@/app/contact/layout")],
  ["/privacy", () => import("@/app/privacy/page")],
  ["/terms", () => import("@/app/terms/page")],
  ["/company", () => import("@/app/company/page")],
  ["/about", () => import("@/app/about/page")],
  ["/press", () => import("@/app/press/page")],
  ["/business-card-view-tracking", () => import("@/app/business-card-view-tracking/page")],
  ["/link-in-bio-with-analytics", () => import("@/app/link-in-bio-with-analytics/page")],
  ["/faq", () => import("@/app/faq/page")],
  ["/sms-terms", () => import("@/app/sms-terms/page")],
  ["/sms-consent", () => import("@/app/sms-consent/page")],
  ["/templates", () => import("@/app/templates/layout")],
  ["/testimonials", () => import("@/app/testimonials/page")],
  ["/download", () => import("@/app/download/page")],
];
const DYNAMIC: [prefix: string, load: () => Promise<Mod>][] = [
  ["/products/", () => import("@/app/products/[slug]/page")],
  ["/for/", () => import("@/app/for/[slug]/page")],
  ["/compare/", () => import("@/app/compare/[slug]/page")],
];

const titleOf = (m: Metadata) => (typeof m.title === "string" ? m.title : (m.title as { absolute?: string } | null)?.absolute ?? "");
const canonicalOf = (m: Metadata) => String(m.alternates?.canonical ?? "");

async function all(): Promise<[string, Metadata][]> {
  const out: [string, Metadata][] = [];
  for (const [path, load] of STATIC) {
    const mod = await load();
    out.push([path, mod.metadata ?? (await mod.generateMetadata!({ params: Promise.resolve({ slug: "" }) }))]);
  }
  for (const [prefix, load] of DYNAMIC) {
    const mod = await load();
    for (const { slug } of mod.generateStaticParams!()) {
      out.push([prefix + slug, await mod.generateMetadata!({ params: Promise.resolve({ slug }) })]);
    }
  }
  return out;
}

describe("marketing pages: titles, descriptions and canonicals within limits", () => {
  it("every page", async () => {
    const pages = await all();
    expect(pages.length).toBeGreaterThanOrEqual(17 + 9 + 8 + 6);
    const problems: string[] = [];
    const titles = new Map<string, string>();
    for (const [path, m] of pages) {
      const t = titleOf(m);
      const d = String(m.description ?? "");
      const c = canonicalOf(m);
      if (!t) problems.push(`${path}: no title`);
      else if (t.length > 65) problems.push(`${path}: title ${t.length} chars (max 65): ${t}`);
      if (!d) problems.push(`${path}: no description`);
      else if (d.length > 160) problems.push(`${path}: description ${d.length} chars (max 160)`);
      if (!c) problems.push(`${path}: no canonical`);
      else if (!c.endsWith(path === "/" ? "" : path) && !(path === "/" && /^(\/|https:\/\/swiftcard\.me\/?|)$/.test(c))) problems.push(`${path}: canonical ${c}`);
      if (t && titles.has(t)) problems.push(`${path}: same title as ${titles.get(t)}`);
      titles.set(t, path);
    }
    expect(problems).toEqual([]);
  }, 120_000);
});
