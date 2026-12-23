import Link from "next/link";
import { SwiftCardIcon } from "@/components/SwiftCardLogo";
import HomeLink from "@/components/site/HomeLink";
import SalesChat from "@/components/site/SalesChat";
import NativeHidden from "@/components/NativeHidden";
import { StoreBadges } from "@/components/AppStoreBadge";
import RateUsLink from "@/components/RateUsLink";
import "@/app/marketing.css";

// Marketing footer — real routes only, no invented content.
const COLS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Digital Cards", href: "/products/digital-cards" },
      { label: "Swift Links", href: "/products/swiftlinks" },
      { label: "Swift Signature", href: "/products/email-signatures" },
      { label: "Lead Capture", href: "/products/lead-capture" },
      { label: "Dashboard & Analytics", href: "/products/analytics" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { label: "Teams & Offices", href: "/products/teams" },
      { label: "Apple Wallet", href: "/products/wallet" },
      { label: "Apple Watch", href: "/products/watch" },
      { label: "Integrations", href: "/products/integrations" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    // The /for/[slug] vertical landing pages. Linked here so they aren't
    // orphans — pages with no internal links barely rank, and ranking for
    // "digital business card for <industry>" is their entire job.
    title: "Who it's for",
    links: [
      { label: "Real estate agents", href: "/for/real-estate-agents" },
      { label: "Contractors", href: "/for/contractors" },
      { label: "Insurance agents", href: "/for/insurance-agents" },
      { label: "Loan officers", href: "/for/loan-officers" },
      { label: "Lawyers", href: "/for/lawyers" },
      { label: "Photographers", href: "/for/photographers" },
      { label: "Barbers & stylists", href: "/for/barbers-and-stylists" },
      { label: "Car salespeople", href: "/for/car-salespeople" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Preview", href: "/preview" },
      { label: "Templates", href: "/templates" },
      { label: "Why SwiftCard", href: "/testimonials" },
      // Same reason as the "Who it's for" column: /blog and /compare had no
      // internal links at all (SEO audit, 2026-10-14).
      { label: "Blog", href: "/blog" },
      { label: "Compare", href: "/compare" },
      { label: "FAQ", href: "/faq" },
      { label: "About", href: "/about" },
      { label: "Company", href: "/company" },
      { label: "Press", href: "/press" },
      { label: "Contact Us", href: "/contact" },
      { label: "Privacy Policy", href: "/privacy" },
      // "Terms of Service", not "Terms & Legal": A2P 10DLC vetting crawls the
      // registered website (swiftcard.me) for a Terms & Conditions page and
      // matches on conventional anchor text. Campaign rejection 30882 said the
      // T&C could not be verified while this link read "Terms & Legal" — a
      // label a policy scanner has no reason to recognise.
      { label: "Terms of Service", href: "/terms" },
      { label: "SMS Terms", href: "/sms-terms" },
    ],
  },
];

// One footer for every marketing page (2026-12 redesign, "Plain paper"): the
// deeper cream with a hairline above it, ink column titles, plain links
// (app/marketing.css, .mk-footer*). It used to come in two tones, dark on the
// homepage and pale blue elsewhere (the `light` prop); the columns, links,
// badges and the native-shell rules are unchanged.
export default function SiteFooter() {
  return (
    <>
    {/* Site-wide sales chatbot — appears on every marketing page via the footer */}
    {/* App Store 3.1.1: sales chat discusses pricing — never in the native shell. */}
    <NativeHidden><SalesChat /></NativeHidden>
    {/* sc-site-footer: marketing chrome, hidden in the native shell by
        globals.css. Three columns of site links and a "Get started free" CTA
        below every page is the clearest tell that an app is a wrapped website —
        and the surface App Review reads as one. */}
    <footer className="sc-site-footer mk mk-footer relative">
      <div className="mk-container py-16 relative">
        <div className="grid grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] gap-10">
          <div className="col-span-2 md:col-span-1">
            <HomeLink className="flex items-center gap-2.5 mb-4">
              <SwiftCardIcon size={30} />
              <span className="mk-brand">SwiftCard</span>
            </HomeLink>
            <p className="mk-body max-w-[260px]">
              The digital business card that saves you to their phone, gets their details back, and sends the follow-up for you.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link href="/cards/new" className="mk-btn mk-btn-primary mk-btn-sm">Get started free</Link>
            </div>
            {/* The App Store badge (the homepage hero carries the other one).
                It renders ONLY once NEXT_PUBLIC_APP_STORE_URL is set, so it is
                absent while the app is in review and appears by itself the
                moment the listing is live — no second deploy to remember. That
                is the same self-activating pattern AppStoreReviews uses.
                Deliberately NOT wrapped in NativeHidden's opposite: someone
                reading the marketing site in a browser is exactly who should
                see it, and the whole footer is already hidden in the shell. */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <StoreBadges size="sm" />
              {/* A second button beside the badge, not a grey line under it
                  (owner, 2026-09-22: "it should be easier to find"). Same
                  radius and height as the sm badge so the pair reads as one
                  row; same self-activating contract. */}
              <RateUsLink
                placement="footer"
                className="inline-flex items-center rounded-xl border border-[var(--mk-line-strong)] bg-[var(--mk-white)] px-3 py-2.5 text-[0.8125rem] font-semibold leading-none text-[var(--mk-ink)] transition-colors hover:bg-[var(--mk-paper)]"
              />
            </div>
          </div>
          {COLS.map((col) => (
            <div key={col.title}>
              <p className="mk-footer-title">{col.title}</p>
              <ul className="space-y-1">
                {col.links.map((l) => {
                  const li = (
                    <li key={l.label}>
                      <Link href={l.href} className="mk-footer-link">{l.label}</Link>
                    </li>
                  );
                  // Hide the Pricing link inside the native app (no selling).
                  return l.href === "/pricing" ? <NativeHidden key={l.label}>{li}</NativeHidden> : li;
                })}
              </ul>
            </div>
          ))}
        </div>
        <hr className="mk-rule my-10" />
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="mk-body mk-muted text-center sm:text-left">
            © {new Date().getFullYear()} SwiftCard. All rights reserved.{" "}
            <Link href="/company" className="mk-footer-link mk-muted">SwiftCard is operated by Swift Card Inc.</Link>
          </p>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="mk-footer-link">Privacy</Link>
            <Link href="/contact" className="mk-footer-link">Contact Us</Link>
          </div>
        </div>
      </div>
    </footer>
    </>
  );
}
