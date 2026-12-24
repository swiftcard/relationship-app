import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";

// ── Marketing claims, owner's rules of 2026-12-23 ────────────────────────────
//
//  "Remove 'MOST POPULAR' unless it is true." Nothing measures it, so the
//   public /pricing page doesn't say it, and (owner, same day) neither do
//   the app's plan choosers: /upgrade, /welcome and the builder's plan step.
//
//  "Remove 'property attached' unless the product really does it." It
//   doesn't: a shared contact keeps the time and how they reached the card.
//   The real feature is the dashboard's event tag, so the realtor page now
//   names it by its button label.
//
//  "For competitor prices, verify each on the competitor's live site at the
//   time of writing, or remove the specific numbers." Checked 2026-12-23:
//   Blinq and HiHello publish prices (quoted exactly); Linktree lists no
//   amounts, Popl quotes by sales call, Mobilo's and Dot's pages could not be
//   read reliably, and Linq never had one. Those carry no numbers.

const ROOT = process.cwd();
const code = (f: string) => readFileSync(join(ROOT, f), "utf8");

describe("no MOST POPULAR on any plan card", () => {
  it("the shared Pro card, which every plan chooser draws, has no chip", () => {
    const src = code("src/components/PlanTierCards.tsx");
    expect(src).not.toMatch(/MOST POPULAR/);
    expect(src).not.toMatch(/popularBadge/);
  });
  it("no page or component says it", () => {
    const hits = execSync(`grep -rlI "MOST POPULAR" src || true`, { cwd: ROOT }).toString().trim();
    expect(hits).toBe("");
  });
});

describe("the realtor page claims only what the product records", () => {
  const src = code("src/app/for/[slug]/page.tsx");
  it("no property attached, no where-they-scanned", () => {
    expect(src).not.toMatch(/property and time attached/i);
    expect(src).not.toMatch(/where and when they scanned/i);
  });
  it("names the event tag by its real button label", () => {
    expect(src).toContain(`Tap \\"At an event? Tag today's contacts\\" before`);
    expect(code("src/components/EventTagChip.tsx")).toContain("At an event? Tag today&apos;s contacts");
  });
});

// Step 11 of the 2026-12 redesign read every /for page against the knowledge
// base. A link someone forwards never carries who passed it on (KB:
// dashboard, "a forwarded link never carries where the first person came
// from"), so no page may promise to show which partner or referrer sent a
// contact. A scan is a view until the person shares their details; the share
// form has no event-date field; texts are on Pro; and a statistic needs a
// source.
describe("the /for pages promise only what the product records", () => {
  const src = code("src/app/for/[slug]/page.tsx");
  it("no referral attribution", () => {
    expect(src).not.toMatch(/tagged as a referral|referral is tagged|which (?:partner|referrer) sen[dt]s?|track which referral partners/i);
  });
  it("a scan is not a lead", () => {
    expect(src).not.toMatch(/every scan is a (?:tracked )?lead/i);
  });
  it("no form field that does not exist", () => {
    expect(src).not.toMatch(/event date straight/i);
    expect(src).not.toMatch(/partner-referral form/i);
  });
  it("no unsourced statistic about buyers", () => {
    expect(src).not.toMatch(/most buyers visit twice/i);
  });
});

describe("competitor prices: only what their own pricing page showed", () => {
  const slug = code("src/app/compare/[slug]/page.tsx");
  const hub = code("src/app/compare/page.tsx");
  const entry = (key: string) => {
    const start = slug.indexOf(`  "${key}": {`);
    expect(start, key).toBeGreaterThan(-1);
    const next = slug.indexOf('\n  "', start + 5);
    return slug.slice(start, next === -1 ? slug.indexOf("\n};", start) : next);
  };
  // `${PRO}` is our own price from lib/plan; a dollar sign followed by a digit
  // is a typed number.
  const typedDollar = /\$\d/;

  // dot-alternative left this list on 2026-12-24 because the page itself is
  // down (see "every competitor claim" below); the rule holds for the rest.
  it.each(["linktree-alternative", "popl-alternative", "mobilo-alternative", "linq-alternative"])(
    "%s quotes no competitor number",
    (key) => {
      const block = entry(key);
      expect(block).not.toMatch(typedDollar);
      expect(block).not.toMatch(/\d+%/);
    },
  );

  it("Blinq: the figures read on blinq.me/pricing", () => {
    const block = entry("blinq-alternative");
    expect(block).toContain("$7.33–$9.99/mo (Premium, annual or monthly)");
    expect(block).toContain("Blinq Premium is $9.99/month, or $7.33/month billed annually.");
    expect(block).not.toMatch(/\$3–10/);
  });

  it("HiHello: the figures read on hihello.com/pricing", () => {
    const block = entry("hihello-alternative");
    expect(block).toContain("$6–$8/mo (Professional, yearly or monthly)");
    expect(block).toContain("HiHello Professional is $8/month, or $6/month billed yearly.");
  });

  it("the hub table: Linktree and Popl carry no number, Blinq the checked ones", () => {
    for (const line of hub.split("\n").filter((l) => /linktree: "/.test(l))) {
      expect(line.match(/linktree: "([^"]*)"/)![1]).not.toMatch(typedDollar);
      expect(line.match(/popl: "([^"]*)"/)![1]).not.toMatch(typedDollar);
    }
    expect(hub).toContain('blinq: "$7.33–$9.99/mo (Premium, annual or monthly)"');
    expect(hub).toContain('blinq: "$4.99–$6.99/card/mo · from 5 cards"');
  });

  it("both pages say when the prices were checked", () => {
    expect(slug).toContain("checked in December 2026");
    expect(hub).toContain("checked in December 2026");
  });
});

// ── Owner, 2026-12-24 (step 12): "every competitor price or feature claim must
// be checked on the competitor's live site at the time you write it, with
// 'checked December 2026' on the page. Remove anything you can't verify."
//
// Read on 2026-12-24, the old pages were wrong in places: Popl and Mobilo both
// send follow-up emails (marked with a cross), HiHello has a contact manager on
// every plan (marked "via 3rd-party integrations"), Mobilo has a link-in-bio
// page (a cross), and Linq no longer sells cards at all. Not finding a feature
// on two pages is not proof a company lacks it, so the pages now say only what
// each site lists, name the pages read, and never mark anything as missing.
describe("every competitor claim comes from that company's own site", () => {
  const slug = code("src/app/compare/[slug]/page.tsx");
  const hub = code("src/app/compare/page.tsx");
  const entries = () => [...slug.matchAll(/^ {2}"([a-z-]+-alternative)": \{/gm)].map((m) => m[1]);

  it("no cell marks a competitor feature as missing or second-rate", () => {
    for (const src of [slug, hub]) {
      expect(src).not.toMatch(/"✗"|✗/);
      expect(src).not.toMatch(/them: "(?:Limited|Via 3rd-party[^"]*|Basic[^"]*CRM[^"]*)"/);
      expect(src).not.toMatch(/(?:linktree|popl|blinq): "(?:✗|N\/A|Limited|Via 3rd-party[^"]*)"/);
    }
  });

  it("each page names the pages it read, on the company's own domain", () => {
    const domains: Record<string, string> = {
      "linktree-alternative": "linktr.ee/", "popl-alternative": "popl.co", "blinq-alternative": "blinq.me",
      "hihello-alternative": "hihello.com", "mobilo-alternative": "mobilocard.com", "linq-alternative": "linqapp.com/",
    };
    expect(entries().sort()).toEqual(Object.keys(domains).sort());
    for (const [key, domain] of Object.entries(domains)) {
      const start = slug.indexOf(`  "${key}": {`);
      const block = slug.slice(start, slug.indexOf("\n  \"", start + 5) === -1 ? undefined : slug.indexOf("\n  \"", start + 5));
      const sources = block.match(/sources: \[([^\]]*)\]/)?.[1] ?? "";
      expect(sources, key).toContain(domain);
    }
    expect(slug).toContain("{c.sources.join(\", \")}");
  });

  it("both pages say \"checked December 2026\" where the reader sees it", () => {
    for (const src of [slug, hub]) {
      expect(src).toContain("Checked December 2026");
      expect(src).toContain("checked in December 2026");
    }
  });

  it("Popl and Mobilo send follow-up emails, and the pages say so", () => {
    expect(slug).toContain("Follow-up emails through Event Flows");
    expect(slug).toContain("Follow-up emails, and automatic texts with your contact details");
    expect(slug).not.toMatch(/you'd wire that up through third-party tools|Popl expects you to assemble/i);
  });

  it("Linq: the page says what Linq's site says, that it stopped selling cards", () => {
    expect(slug).toMatch(/no longer sells digital business cards/);
    expect(slug).not.toMatch(/established digital-card company|wide hardware line/);
  });

  it("Dot: down until its site can be read, and the old link lands on /compare", () => {
    expect(entries()).not.toContain("dot-alternative");
    expect(hub).not.toMatch(/dot-alternative|"dot"/);
    expect(code("src/app/sitemap.ts")).not.toContain("dot-alternative");
    expect(code("src/lib/blog-related.ts")).not.toContain("dot-alternative");
    expect(code("next.config.ts")).toMatch(/source: "\/compare\/dot-alternative",\s*destination: "\/compare",\s*permanent: false/);
  });

  it("no implied proof: nobody is said to switch, and no unmeasured timing", () => {
    for (const src of [slug, hub]) {
      expect(src).not.toMatch(/Why people switch|People switch to SwiftCard|Most people (?:are done|finish)/);
    }
  });

  it("NFC: no promise that every tag can be rewritten", () => {
    // A tag its maker locked can't be rewritten, and the browser writer is
    // Android Chrome only (knowledge base, "NFC cards and tags").
    expect(slug).not.toMatch(/writes? (?:your )?(?:new )?(?:card )?link to any (?:NFC )?tag/i);
    expect(slug).toMatch(/locked by their maker/);
    expect(slug).not.toMatch(/a few dollars/);
  });

  it("follow-up is switched on per contact, never sent to every lead by itself", () => {
    expect(slug).not.toMatch(/go to every captured lead|starts automatically|sends? (?:it )?to every (?:new )?lead/i);
  });
});
