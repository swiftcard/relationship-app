import type { Metadata } from "next";
import { marketingShare } from "@/lib/share-meta";
import "@/app/home.css";
import SiteNav from "@/components/site/SiteNav";
import SiteFooter from "@/components/site/SiteFooter";
import ScrollReveal from "@/components/ScrollReveal";
import NativeHidden from "@/components/NativeHidden";
import { ButtonLink, ClosingCta, Section, SectionHeader, TextLink } from "@/components/site/paper";
import { PLAN_LIMITS, PLAN_PRICES } from "@/lib/plan";
import { formatUsd } from "@/lib/currency";

// SwiftCard's own figures come from lib/plan, so a price change can't leave
// these pages advertising the old one (audit F-MKT-01). Competitors' stay literal.
const PRO = formatUsd(PLAN_PRICES.PRO_MONTHLY_CENTS);
const SEAT = formatUsd(PLAN_PRICES.OFFICE_MONTHLY_PER_SEAT_CENTS);
const MIN_SEATS = PLAN_LIMITS.OFFICE_MIN_SEATS;

const DESCRIPTION =
  "How SwiftCard compares to Linktree, Popl and Blinq on plans and prices, from each company's own site, checked December 2026.";

export const metadata: Metadata = {
  title: "SwiftCard vs Linktree, Popl & Blinq | Digital Business Card Comparison",
  alternates: { canonical: "/compare" },
  description: DESCRIPTION,
  ...marketingShare({ title: "SwiftCard vs Linktree, Popl and Blinq", description: DESCRIPTION, path: "/compare" }),
};

// pricing: this row states SwiftCard's OWN price. /compare was the one
// in-app surface still doing that: pricing, /upgrade and /checkout all
// suppress on native, and this page wrapped only its footer link while
// shipping the numbers in the table body. App Review 3.1.1 targets exactly
// that. Competitor prices are fine; it is OUR price Apple objects to.
type Row = { label: string; swiftcard: string; linktree: string; popl: string; blinq: string; pricing?: true };

// Every competitor cell is what that company's own site said when read on
// 2026-12-24 (owner, 2026-12-24: check each claim on the competitor's live
// site, say when, remove what can't be checked). A row goes in only when all
// three sites answer it; a feature a site doesn't mention is never marked as
// missing. The per-company pages (/compare/<x>-alternative) go deeper.
const ROWS: Row[] = [
  { label: "What it's built around", swiftcard: "A digital business card, a contacts list and follow-up", linktree: "A link-in-bio page", popl: "Capturing leads at events, for teams", blinq: "A digital business card" },
  { label: "Free plan", swiftcard: "Yes", linktree: "Yes", popl: "Yes, for one person", blinq: "Yes, two cards" },
  { label: "Paid plan for one person", pricing: true, swiftcard: `Pro, ${PRO} a month`, linktree: "Starter, Pro and Premium, priced in your local currency on their site", popl: "Pro and Pro+, with no prices on their site", blinq: "$7.33–$9.99/mo (Premium, annual or monthly)" },
  { label: "Team pricing", pricing: true, swiftcard: `${SEAT} a seat a month, at least ${MIN_SEATS} seats`, linktree: "Multi-profile plans for teams, with no prices on their site", popl: "A quote from their sales team", blinq: "$4.99–$6.99/card/mo · from 5 cards" },
];

const PRODUCTS = [
  { key: "swiftcard", name: "SwiftCard" },
  { key: "linktree", name: "Linktree" },
  { key: "popl", name: "Popl" },
  { key: "blinq", name: "Blinq" },
] as const;

// One honest line per company, each from its own pages, and a link to the
// page that goes deeper. Dot's page is down until its site can be checked.
const PAGES = [
  { slug: "linktree-alternative", name: "Linktree", line: "A link-in-bio page with analytics and selling tools. SwiftCard gives you a links page too, with a business card behind it." },
  { slug: "popl-alternative", name: "Popl", line: "Lead capture at events, with follow-up emails through Event Flows and team pricing by quote." },
  { slug: "blinq-alternative", name: "Blinq", line: "A digital card with two free cards, an email signature and Apple and Google Wallet." },
  { slug: "hihello-alternative", name: "HiHello", line: "Digital cards, email signatures and a contact manager, with Personal, Professional and Business plans." },
  { slug: "mobilo-alternative", name: "Mobilo", line: "Smart NFC business cards with lead capture, follow-up and CRM connections for teams." },
  { slug: "linq-alternative", name: "Linq", line: "Its site says it no longer sells digital business cards or NFC cards." },
];

export default function ComparePage() {
  return (
    <div>
      <ScrollReveal />
      <SiteNav />

      <main className="hp overflow-clip">
        <div className="mk">
          <Section labelledBy="compare-title" className="pt-28 sm:pt-36">
            <SectionHeader
              as="h1"
              id="compare-title"
              label="Comparison"
              title="SwiftCard vs Linktree, Popl & Blinq"
              lede="Looking for a Linktree alternative, or weighing Popl against Blinq? Here's what each company's own site says, next to SwiftCard."
            />
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ButtonLink href="/cards/new" size="lg">Create your free card</ButtonLink>
            </div>
            <p className="mk-muted mt-5">Checked December 2026 · Facts about each company come from its own site</p>
          </Section>

          <Section id="side-by-side" tone="paper-2" labelledBy="side-by-side-title">
            <SectionHeader id="side-by-side-title" label="Checked December 2026" title="Plans and prices, side by side." />
            <div className="mt-10">
              <table className="mk-vs" role="table">
                <caption className="sr-only">SwiftCard, Linktree, Popl and Blinq compared</caption>
                <thead role="rowgroup">
                  <tr role="row">
                    <th scope="col" role="columnheader"><span className="sr-only">Question</span></th>
                    {PRODUCTS.map((p) => (
                      <th key={p.key} scope="col" role="columnheader" className={p.key === "swiftcard" ? "mk-vs-us" : undefined}>{p.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {ROWS.map((row) => {
                    const tr = (
                      <tr key={row.label} role="row">
                        <th scope="row" role="rowheader">{row.label}</th>
                        {PRODUCTS.map((p) => (
                          <td key={p.key} role="cell" data-product={p.name}>{row[p.key]}</td>
                        ))}
                      </tr>
                    );
                    // Rows quoting OUR price are dropped inside the native shell.
                    return row.pricing ? <NativeHidden key={row.label}>{tr}</NativeHidden> : tr;
                  })}
                </tbody>
              </table>
            </div>
            <p className="mk-sample mt-8 max-w-3xl">
              Competitor plans and prices come from their own websites, checked in December 2026: linktr.ee/s/pricing, linktr.ee/s/business, popl.co, popl.co/pricing, popl.co/pages/event-lead-capture, blinq.me and blinq.me/pricing. A price a company doesn&apos;t publish isn&apos;t shown. Plans change, so confirm current details with them.
            </p>
          </Section>

          <Section id="one-by-one" labelledBy="one-by-one-title">
            <SectionHeader
              id="one-by-one-title"
              label="One by one"
              title="SwiftCard next to each of them."
              lede="SwiftCard is a digital business card with a links page, one list of everyone you meet, and follow-up emails you can switch on for any of them, with texts on Pro."
            />
            <ul className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {PAGES.map((p) => (
                <li key={p.slug} className="border-t border-[var(--mk-line)] pt-5">
                  <h3 className="mk-h4">{p.name}</h3>
                  <p className="mk-body mt-2">{p.line}</p>
                  <p className="mt-3"><TextLink href={`/compare/${p.slug}`}>{`SwiftCard vs ${p.name}`}</TextLink></p>
                </li>
              ))}
            </ul>
          </Section>

          <ClosingCta
            title="Start with a free card."
            body="Build it in a few minutes, share it today, and keep your old card until you're sure."
            action={{ href: "/cards/new", label: "Create your free card" }}
          />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
