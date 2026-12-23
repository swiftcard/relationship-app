import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PLAN_COMPARE } from "@/components/site/plan-compare";
import { PRICING_FAQ } from "@/components/site/pricing-faq";
import { PLAN_FEATURES } from "@/lib/plan-content";
import { PLAN_LIMITS, TRIAL_DAYS } from "@/lib/plan";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import PlanCompareTable from "@/components/site/PlanCompareTable";

// ── /pricing's comparison table and questions say only what the cards say ───
//
// The table (approved plan, step 9) restates PLAN_FEATURES side by side. It
// must never promise more than the plan cards do, nor quietly fall behind them:
//   • every row cites the PLAN_FEATURES line it restates, and that line exists;
//   • every number is a PLAN_LIMITS value, never typed;
//   • the plans nest: what Free has, Pro has; what Pro has, Office has;
//   • every PLAN_FEATURES line is in the table, apart from the few that are
//     about the plan itself rather than a feature (listed below), so a new
//     line on the cards fails here until the table gets its row.

const rows = PLAN_COMPARE.flatMap((g) => g.rows);
const has = (cell: unknown) => cell !== false;
const LIMIT_VALUES = new Set(Object.values(PLAN_LIMITS).map(String));

// Lines about the plan as a whole, not one feature: the "everything in"
// headers and Office's seat terms (answered under Questions instead).
const NOT_A_ROW = [
  "Everything in Free, with no limits:",
  "Everything in Pro, for every person on your team",
  "Seats include you",
  "Add seats anytime and pay only for the rest of the billing period",
];

describe("the comparison table restates the plan cards", () => {
  it.each(rows.map((r) => [r.feature, r] as const))("%s cites a line the cards really carry", (_f, r) => {
    expect(r.from.length).toBeGreaterThan(0);
    for (const [plan, words] of r.from) {
      const lines = PLAN_FEATURES[plan] as readonly string[];
      expect(lines.some((l) => l.includes(words)), `PLAN_FEATURES.${plan} has no line with "${words}"`).toBe(true);
    }
  });

  it("every number in it is a plan limit, and only Free is limited", () => {
    for (const r of rows) {
      for (const [plan, cell] of [["free", r.free], ["pro", r.pro], ["office", r.office]] as const) {
        if (typeof cell !== "string") continue;
        if (/\d/.test(cell)) {
          expect(LIMIT_VALUES.has(cell), `${r.feature} / ${plan}: "${cell}" is not a PLAN_LIMITS value`).toBe(true);
          expect(plan, `${r.feature}: only Free has a number`).toBe("free");
        } else {
          expect(cell).toBe("Unlimited");
        }
      }
    }
  });

  it("the plans nest: Free's features are on Pro, Pro's are on Office", () => {
    for (const r of rows) {
      if (has(r.free)) expect(has(r.pro), `${r.feature}: on Free but not Pro`).toBe(true);
      if (has(r.pro)) expect(has(r.office), `${r.feature}: on Pro but not Office`).toBe(true);
    }
  });

  it("a Pro-only row cites a Pro line, and an Office-only row an Office line", () => {
    for (const r of rows) {
      if (!has(r.free) && has(r.pro)) expect(r.from.some(([p]) => p === "pro"), r.feature).toBe(true);
      if (!has(r.pro) && has(r.office)) expect(r.from.some(([p]) => p === "office"), r.feature).toBe(true);
    }
  });

  it("every line on the plan cards is in the table (or is about the plan, not a feature)", () => {
    const cited = rows.flatMap((r) => r.from);
    for (const plan of ["free", "pro", "office"] as const) {
      for (const line of PLAN_FEATURES[plan] as readonly string[]) {
        const covered = cited.some(([p, words]) => p === plan && line.includes(words)) || NOT_A_ROW.some((n) => line.startsWith(n));
        expect(covered, `PLAN_FEATURES.${plan}: "${line}" has no row in the comparison table`).toBe(true);
      }
    }
  });
});

describe("the pricing questions", () => {
  it("cover the trial, cancelling, refunds, going back to Free and seats", () => {
    const qs = PRICING_FAQ.map((f) => f.q).join(" | ");
    for (const topic of [/trial/i, /cancel/i, /refund/i, /back to Free/i, /seats/i]) expect(qs).toMatch(topic);
  });

  it("every number in an answer is a plan constant, read from plan.ts", () => {
    const allowed = new Set([...LIMIT_VALUES, String(TRIAL_DAYS)]);
    for (const f of PRICING_FAQ) {
      for (const n of f.a.match(/\d+/g) ?? []) expect(allowed.has(n), `"${n}" in "${f.q}"`).toBe(true);
    }
    // Typed into the copy, a number would not move when plan.ts does. Outside
    // comments, imports and ${...} expressions, the file has no digits at all.
    const src = readFileSync(join(process.cwd(), "src/components/site/pricing-faq.ts"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
      .replace(/^import .*$/gm, "").replace(/\$\{[^}]*\}/g, "");
    expect(src).not.toMatch(/\d/);
  });

  it("the trial answer keeps the conditions the fine print keeps (new customers, a card, renews)", () => {
    const trial = PRICING_FAQ.find((f) => /trial/i.test(f.q))!.a;
    expect(trial).toMatch(/New customers/);
    expect(trial).toMatch(/card at checkout/);
    expect(trial).toMatch(/billing starts when the trial ends unless you cancel/);
    expect(trial).toMatch(/Office has no trial/);
  });

  it("the refund answer says what the Terms say", () => {
    const terms = readFileSync(join(process.cwd(), "src/app/terms/page.tsx"), "utf8");
    expect(terms).toMatch(/Except where required by law, payments already made are non-refundable/);
    expect(PRICING_FAQ.find((f) => /refund/i.test(f.q))!.a).toMatch(/aren't refunded, except where the law requires it/);
  });
});

describe("the table stays a table on a phone", () => {
  // On a phone app/marketing.css lays the rows out as grids. Chromium still
  // reads that as a table, but Safari, and so VoiceOver on an iPhone, drops a
  // table element that is not displayed as one unless its role is written out.
  // So every element of the table carries its role.
  it("every table element names its role", () => {
    const html = renderToStaticMarkup(createElement(PlanCompareTable));
    const count = (re: RegExp) => (html.match(re) ?? []).length;
    const rows = PLAN_COMPARE.reduce((n, g) => n + g.rows.length, 0);
    expect(count(/<table[^>]*role="table"/g)).toBe(1);
    expect(count(/<(thead|tbody)\b/g)).toBe(count(/<(thead|tbody)[^>]*role="rowgroup"/g));
    expect(count(/<tr\b/g)).toBe(count(/<tr[^>]*role="row"/g));
    expect(count(/<td\b/g)).toBe(rows * 3);
    expect(count(/<td[^>]*role="cell"/g)).toBe(rows * 3);
    expect(count(/<th[^>]*scope="row"[^>]*role="rowheader"/g)).toBe(rows);
    expect(count(/<th[^>]*scope="(col|colgroup)"[^>]*role="columnheader"/g)).toBe(4 + PLAN_COMPARE.length);
  });
});

describe("the pricing page shows them", () => {
  const page = readFileSync(join(process.cwd(), "src/app/pricing/page.tsx"), "utf8")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  it("renders the table and the questions, and never the stock headline", () => {
    expect(page).toMatch(/<PlanCompareTable \/>/);
    expect(page).toMatch(/PRICING_FAQ\.map/);
    expect(page).not.toMatch(/Simple, honest/);
  });
  it("still returns nothing in the iOS app, before any of it", () => {
    expect(page).toMatch(/if \(native\) return null;/);
    expect(page.indexOf("if (native) return null;")).toBeLessThan(page.indexOf("<PlanCompareTable />"));
  });
});
