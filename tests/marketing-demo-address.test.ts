import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { SAMPLE_DATA } from "@/components/card-templates/types";

// ── No demo shows a real street address ──────────────────────────────────────
//
// Owner, 2026-12-24 (website redesign, merge review): "Replace the demo
// card's street address with an obviously fictional one ... Make sure no real
// address shows anywhere in the demos." Every demo card printed "1200 Ocean
// Ave, San Francisco, CA 94122". That is a real street, and a ZIP code that
// exists, so it could be someone's address. The realtor persona's listing
// was "12 Harbor Lane".
//
// So every street address a demo shows has "Example" in it (123 Example
// Street, 12 Example Lane), which no real address does. This walks every
// file the demos are built from. Test fixtures under tests/ are not demos
// and keep their own addresses.

const root = process.cwd();
const DEMO_SOURCES = [
  "src/components/card-templates/types.tsx",
  "src/components/site",
  "src/components/demo",
  "src/app/preview",
  "src/app/pin",
  "src/app/for",
  "src/app/products",
  "src/app/page.tsx",
  "src/app/templates",
  // The live demo cards (/demo-realty, /demo-sales) are rows seeded from
  // here. Editing this file does not change the live row; it keeps a re-run
  // from putting the old address back.
  "supabase/demo-accounts.sql",
];

function files(p: string, out: string[] = []): string[] {
  const full = join(root, p);
  const st = statSync(full, { throwIfNoEntry: false });
  if (!st) return out;
  if (st.isFile()) {
    if (/\.(tsx?|sql)$/.test(p)) out.push(p);
    return out;
  }
  for (const e of readdirSync(full)) files(join(p, e), out);
  return out;
}

/** Comments name the old address to explain the change; they aren't shown. */
const code = (src: string) => src.replace(/^\s*--.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const STREET = /\b\d{1,5}\s+(?:[A-Z][a-z]+\s+){1,3}(?:St|Street|Ave|Avenue|Blvd|Boulevard|Rd|Road|Way|Lane|Ln|Dr|Drive|Pl|Place|Ct|Court|Hwy|Highway|Pkwy|Parkway|Sq|Square|Ter|Terrace)\b/g;

describe("demo street addresses are fictional", () => {
  const all = DEMO_SOURCES.flatMap((p) => files(p));

  it("walks the demo sources (guards the walk)", () => {
    expect(all.length).toBeGreaterThan(40);
    expect(all).toContain("src/components/site/TeamsDashboard.tsx");
  });

  it("the shared sample card's address is fictional", () => {
    expect(SAMPLE_DATA.address).toMatch(/\bExample\b/);
  });

  it("every street address in a demo is an Example one", () => {
    const found: string[] = [];
    const real: string[] = [];
    for (const f of all) {
      for (const m of code(readFileSync(join(root, f), "utf8")).matchAll(STREET)) {
        found.push(m[0]);
        if (!/\bExample\b/.test(m[0])) real.push(`${f}: ${m[0]}`);
      }
    }
    expect(found.length).toBeGreaterThanOrEqual(4);
    expect(real).toEqual([]);
  });
});
