import type { Metadata } from "next";
import { marketingShare } from "@/lib/share-meta";
import "@/app/home.css";
import SiteNav from "@/components/site/SiteNav";
import SiteFooter from "@/components/site/SiteFooter";
import { Section, SectionHeader, TextLink } from "@/components/site/paper";

// ── About: /about ───────────────────────────────────────────────────────────
//
// Short on purpose: what SwiftCard is, who it is for, and the company facts.
// It is about the company, Swift Card Inc. (owner, 2026-12-24): no founder is
// named or pictured, and there is no personal phone number, personal email or
// street address. The ways to reach the company are the contact form and the
// company inbox, hello@swiftcard.me.
//
// "about" was only a reserved slug (lib/slug.ts) with no route, so the request
// fell through to the [username] card route and rendered an empty page.
//
// Static page: no cookies()/headers() reads, so it prerenders with the rest of
// the marketing site (see marketing-site-static).

const DESCRIPTION =
  "SwiftCard is a digital business card from Swift Card Inc., New York. Share it by tap, QR code or link, keep the people you meet in one list, and follow up.";

export const metadata: Metadata = {
  title: "About SwiftCard",
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  ...marketingShare({ title: "About SwiftCard", description: DESCRIPTION, path: "/about" }),
};

export default function AboutPage() {
  return (
    <div>
      <SiteNav />

      <main className="hp overflow-clip">
        <div className="mk">
          <Section labelledBy="about-title" className="pt-28 sm:pt-36">
            <SectionHeader as="h1" id="about-title" label="About" title="About SwiftCard" lede="A digital business card from Swift Card Inc., a company in New York." />
            <div className="mt-8 max-w-3xl space-y-4">
              <p className="mk-body">
                SwiftCard replaces the paper business card with one that never runs out. You share it by NFC tap, QR code,
                Apple Wallet, text or link, and the person you meet saves your contact in one tap, with no app to install.
                Every card comes with a link-in-bio page and shows you how often it&apos;s viewed, and the people who send
                you their details land in one list, where you can switch on follow-up.
              </p>
              <p className="mk-body">
                It&apos;s built for anyone whose work depends on the people they meet: salespeople, realtors, founders,
                freelancers and whole teams.
              </p>
            </div>
          </Section>

          <Section id="company" tone="paper-2" labelledBy="company-title">
            <SectionHeader id="company-title" label="Company" title="Swift Card Inc." />
            <dl className="mt-8 max-w-3xl space-y-4">
              {[
                { t: "Company", d: "Swift Card Inc." },
                { t: "Based in", d: "New York, NY" },
                { t: "Email", d: <a href="mailto:hello@swiftcard.me" className="mk-link">hello@swiftcard.me</a> },
                { t: "Write to us", d: <TextLink href="/contact">Use the contact form</TextLink> },
              ].map((row) => (
                <div key={row.t} className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="mk-h4">{row.t}</dt>
                  <dd className="mk-body mt-1 sm:mt-0">{row.d}</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3">
              <li><TextLink href="/press">Press</TextLink></li>
              <li><TextLink href="/privacy">Privacy Policy</TextLink></li>
              <li><TextLink href="/terms">Terms of Service</TextLink></li>
            </ul>
          </Section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
