import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// ── No app count for Zapier that nobody has checked ─────────────────────────
//
// Owner, 2026-12-24: the site and the app said Zapier connects "6,000+ apps".
// That is Zapier's number, not ours. Checked on Zapier's own pages that day:
// the homepage said "10,000+ apps" and zapier.com/apps said "10785+ apps",
// so 6,000+ was out of date. The owner's rule: keep a third-party number only
// when it is checked on that company's site and dated next to it; otherwise
// say it without the number ("thousands of other apps").
//
// This fails on any "<number> apps" or "<number> integrations" in src/. If one
// is ever wanted again, check it on the source's site, put "checked <month
// year>" beside it, and allow that one line here by name.

const ALLOWED: string[] = [];

function files(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const f = join(dir, n);
    if (statSync(f).isDirectory()) files(f, out);
    else if (/\.(ts|tsx|md|txt)$/.test(n)) out.push(f);
  }
  return out;
}

describe("third-party app counts", () => {
  it("no unchecked '<number> apps' anywhere in src/", () => {
    const hits = files("src").flatMap((f) =>
      readFileSync(f, "utf8").split("\n").flatMap((line, i) =>
        /\b\d{1,3}(?:,\d{3})+\+?\s*(?:apps|integrations)\b|\b\d{4,}\+\s*(?:apps|integrations)\b/i.test(line) &&
        !ALLOWED.some((a) => line.includes(a))
          ? [`${f}:${i + 1}`]
          : [],
      ),
    );
    expect(hits).toEqual([]);
  });
});
