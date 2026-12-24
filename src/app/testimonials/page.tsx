import type { Metadata } from "next";
import { marketingShare } from "@/lib/share-meta";
import "@/app/home.css";
import SiteNav from "@/components/site/SiteNav";
import SiteFooter from "@/components/site/SiteFooter";
import NativeHidden from "@/components/NativeHidden";
import AppStoreReviews from "@/components/site/AppStoreReviews";
import { ButtonLink, ClosingCta, Section, SectionHeader } from "@/components/site/paper";

// COMPLIANCE NOTE (do not regress): this page previously showed fictional
// testimonials with fake star ratings and a fabricated review count. Under the
// FTC's Rule on the Use of Consumer Reviews and Testimonials (16 CFR Part 465,
// effective Oct 2024), testimonials from people who don't exist or who have no
// real experience with the product — and misrepresented ratings/metrics — are
// prohibited, with civil penalties per violation. Until we have REAL customer
// reviews (App Store reviews, pulled by lib/app-store-reviews.ts), this page shows only truthful,
// verifiable claims about the product. Never add invented quotes, star ratings,
// review counts, or usage statistics here.
//
// 2026-12 redesign (step 12), owner 2026-12-24: no invented quotes, names,
// logos, numbers or press mentions anywhere. The only proof on this page is
// Apple's own reviews (AppStoreReviews), which shows nothing until there are
// some. The "Free / 1 tap / No app / Cancel" strip is gone: stat-styled tiles
// with no measurement behind them, and billing language outside NativeHidden.

const DESCRIPTION =
  "What SwiftCard does for people whose work depends on the people they meet: share in one tap, keep every contact, and follow up. Free to start.";

export const metadata: Metadata = {
  title: "Why SwiftCard",
  alternates: { canonical: "/testimonials" },
  description: DESCRIPTION,
  ...marketingShare({ title: "Why SwiftCard", description: DESCRIPTION, path: "/testimonials" }),
};

// Truthful, product-grounded use cases — written in the second person as
// marketing copy about what the product DOES, never framed as a quote from a
// customer. Every claim maps to a real shipped feature, with its plan.
const USE_CASES: { role: string; title: string; body: string }[] = [
  {
    role: "Real estate",
    title: "Every open-house visitor who shares, kept",
    body: "Show your QR code at the door. Each scan opens your card, and anyone who shares their details lands in your contacts, where you can switch on follow-up.",
  },
  {
    role: "Sales teams",
    title: "One brand, every rep in step",
    body: "Office puts your whole team on matching cards. Set the logo, company details and design once and every teammate's card uses them. Each rep keeps the contacts they collect, and the admin sees them all.",
  },
  {
    role: "Recruiters",
    title: "Stay in touch after one meeting",
    body: "Switch on follow-up for a new contact and SwiftCard sends the emails for you, each with your card link. On Pro, it can send texts too.",
  },
  {
    role: "Creators and freelancers",
    title: "Portfolio, booking and socials in one link",
    body: "Your Swift Links page holds your bio, links and socials in one place. Put it in your Instagram or TikTok bio so clients can reach you.",
  },
  {
    role: "Consultants",
    title: "Share from your phone, wallet or watch",
    body: "Your card lives in Apple Wallet and on your wrist. Tap, scan or text it. The other person doesn't need an app to receive it.",
  },
  {
    role: "Anyone who networks",
    title: "See what's working",
    body: "Views and where they came from, for your card and your Swift Links page. On Pro, the cities your views come from too.",
  },
];

export default function WhySwiftCardPage() {
  return (
    <div>
      <SiteNav />

      <main className="hp overflow-clip">
        <div className="mk">
          <Section labelledBy="why-title" className="pt-28 sm:pt-36">
            <SectionHeader
              as="h1"
              id="why-title"
              label="Why SwiftCard"
              title="Built for people who never want to lose a contact."
              lede="Paper cards get lost. SwiftCard puts your card in their phone and their details in your contacts, and it can send the follow-up for you. Here's what that looks like in different kinds of work."
            />
          </Section>

          {/* Use cases: second-person scenarios about the product, not testimonials. */}
          <Section id="use-cases" tone="paper-2" labelledBy="use-cases-title">
            <SectionHeader id="use-cases-title" label="In your work" title="What it does, job by job." />
            <ul className="mk-specifics mt-10">
              {USE_CASES.map((u) => (
                <li key={u.role} className="mk-specific">
                  <p className="mk-label">{u.role}</p>
                  <h3 className="mk-h4 mt-2">{u.title}</h3>
                  <p className="mk-body mt-2">{u.body}</p>
                </li>
              ))}
            </ul>
          </Section>

          {/* REAL App Store reviews (Apple RSS). Renders nothing until the app
              has reviews at the threshold. Never an invented rating or count. */}
          <AppStoreReviews />

          <ClosingCta
            title="Try it yourself."
            body="Build your card and judge it on what it does."
            action={{ href: "/cards/new", label: "Create your free card" }}
            secondary={<NativeHidden><ButtonLink href="/pricing" variant="secondary" size="lg">See pricing</ButtonLink></NativeHidden>}
          />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
