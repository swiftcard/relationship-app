import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// ── No unmeasured speed claims on the marketing pages ───────────────────────
//
// Owner, 2026-12-24 (website redesign, merge review): soften or remove "in a
// few minutes", "instantly" and "in seconds" unless the claim is measured and
// true, and say what actually happens instead. Nobody has timed how long a
// card takes to make, and "opens instantly" was not even true everywhere: an
// iPhone shows a banner to tap before an NFC card opens.
//
// The pages now say what happens: the card is live as soon as you save it,
// shared contacts are saved as soon as they're sent, the page opens in their
// browser. This keeps the timing words out of every marketing page and demo.
// If one is ever measured, add it here with where the number comes from.

const root = process.cwd();
const MARKETING = [
  "src/components/site",
  ...["page.tsx", "pricing", "products", "for", "compare", "templates", "about", "contact", "faq", "press", "testimonials",
    "business-card-view-tracking", "link-in-bio-with-analytics", "download", "company"].map((p) => `src/app/${p}`),
  "src/lib/plan-compare.ts",
  "src/lib/pricing-faq.ts",
  "src/lib/plan-content.ts",
];

function files(p: string, out: string[] = []): string[] {
  const full = join(root, p);
  const st = statSync(full, { throwIfNoEntry: false });
  if (!st) return out;
  if (st.isFile()) {
    if (/\.tsx?$/.test(p)) out.push(p);
    return out;
  }
  for (const e of readdirSync(full)) files(join(p, e), out);
  return out;
}

const code = (src: string) => src.replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const SPEED = /\b(in a few (?:minutes|seconds)|in (?:a|one) minute|about a minute|under a minute|in (?:mere )?seconds|in minutes|\d+ seconds|instantly|instant)\b/gi;
// Words that are not a claim about SwiftCard's speed.
const ALLOWED = [
  "try again in a minute", // the Contact form's error advice
];

describe("marketing pages make no unmeasured speed claims", () => {
  const all = MARKETING.flatMap((p) => files(p));

  it("walks the marketing sources (guards the walk)", () => {
    expect(all.length).toBeGreaterThan(40);
  });

  it("no timing words in what visitors read", () => {
    const hits: string[] = [];
    for (const f of all) {
      const src = code(readFileSync(join(root, f), "utf8"));
      for (const m of src.matchAll(SPEED)) {
        const around = src.slice(Math.max(0, m.index! - 40), m.index! + m[0].length + 10);
        if (ALLOWED.some((a) => around.toLowerCase().includes(a))) continue;
        hits.push(`${f}: ...${around.replace(/\s+/g, " ")}...`);
      }
    }
    expect(hits).toEqual([]);
  });

  it("the sales assistant doesn't promise a time either", () => {
    const sales = ["src/lib/knowledge/personas.ts", "src/lib/knowledge/docs/product.ts"]
      .map((f) => readFileSync(join(root, f), "utf8"))
      .join("\n");
    expect(sales).not.toMatch(/about (?:a minute|60 seconds)|in \d+ seconds/i);
  });
});
