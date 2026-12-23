import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { OUTBOUND_DAILY_CAP } from "@/lib/outbound-cap";

// ── The website never calls Pro "unlimited" where a cap applies ──────────────
//
// Owner, 2026-12-23: the pricing headline said "Unlimited on Pro.", and Pro is
// not unlimited. Every account, Pro included, can send at most
// OUTBOUND_DAILY_CAP texts and emails a day (follow-ups count), new contacts
// arriving on one card are held to 120 an hour, and the scanner and the AI
// tools have hourly limits. What has no cap at all on Pro is the number of
// cards, extra links on Swift Links and (on Office) seats, and the number of
// new contacts a month. So the site may say "unlimited cards" or "unlimited
// links", and never "unlimited" for Pro as a whole, for contacts or leads, or
// for sending, the scanner or AI.
//
// Covers the marketing pages, their shared pieces, the plan cards' copy and
// the knowledge base the website's sales chat answers from.

const PAGES = [
  "src/app/page.tsx",
  "src/app/layout.tsx",
  "src/app/about/page.tsx",
  "src/app/faq/page.tsx",
  "src/app/pricing/page.tsx",
  "src/app/pricing/layout.tsx",
  "src/app/templates/page.tsx",
  "src/app/business-card-view-tracking/page.tsx",
  "src/app/link-in-bio-with-analytics/page.tsx",
  "src/app/products/[slug]/page.tsx",
  "src/app/for/[slug]/page.tsx",
  "src/app/compare/page.tsx",
  "src/app/compare/[slug]/page.tsx",
  "src/lib/plan-content.ts",
  "src/lib/brand.ts",
  "src/components/PlanCards.tsx",
  "src/components/PlanTierCards.tsx",
];
const dir = (d: string) => readdirSync(d).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => join(d, f));
const FILES = [...PAGES, ...dir("src/components/site"), ...dir("src/lib/knowledge/docs")];

const OVERCLAIMS: [RegExp, string][] = [
  [/\bunlimited\s+on\s+pro\b/i, "Pro as a whole"],
  [/\b(?:everything|all),?\s+unlimited\b|\bunlimited\s+everything\b/i, "Pro as a whole"],
  [/\b(?:with\s+)?no\s+limits\b/i, "Pro as a whole"],
  [/\bremoves\s+the\s+limits\b|\btakes\s+the\s+limits\s+off\b/i, "Pro as a whole"],
  [/\bunlimited\s+(?:cards\s+and\s+)?(?:new\s+)?(?:contacts|leads)\b/i, "contacts (120 an hour per card)"],
  [/\bunlimited\s+(?:sends?|sending|texts?|emails?|messages?|follow-?ups?|scans?|scanning|ai\b|drafts?)/i, "sending, the scanner or AI"],
  [/\bscan\s+unlimited\b/i, "the scanner (hourly limit)"],
];

// Comments may describe the rule (this file's own reasons, for one), so only
// what a visitor can read is checked.
const visible = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

describe("Pro is never called unlimited where a cap applies", () => {
  it("the cap that makes this true is still there", () => {
    // If the daily sending ceiling ever goes, revisit this rule with the owner.
    expect(OUTBOUND_DAILY_CAP).toBeGreaterThan(0);
  });

  it.each(FILES)("%s", (file) => {
    const text = visible(readFileSync(file, "utf8"));
    const hits = OVERCLAIMS.flatMap(([re, what]) => {
      const m = text.match(new RegExp(re.source, re.flags + "g"));
      return (m ?? []).map((s) => `"${s}" (capped: ${what})`);
    });
    expect(hits, `${file} says Pro is unlimited where it is not`).toEqual([]);
  });
});
