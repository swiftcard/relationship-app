import type { Metadata } from "next";
import { marketingShare } from "@/lib/share-meta";
import "@/app/home.css";
import SiteNav from "@/components/site/SiteNav";
import SiteFooter from "@/components/site/SiteFooter";
import NativeHidden from "@/components/NativeHidden";
import { SwiftCardIcon } from "@/components/SwiftCardLogo";
import { INTEGRATIONS } from "@/components/site/integration-brands";
import { Section, SectionHeader, Specifics, TextLink } from "@/components/site/paper";
import { PLAN_PRICES, TRIAL_DAYS } from "@/lib/plan";
import { APP_STORE_URL } from "@/lib/app-store";

// ── Press & media kit: /press ───────────────────────────────────────────────
//
// One page a journalist, a competition judge or a partner can read in two
// minutes and take assets from without emailing us. Everything on it is
// verifiable: the App Store launch date (Apple's lookup, releaseDate
// 2026-09-02, checked 2026-12-24), prices (read from lib/plan.ts, never typed
// here), the integrations list (the same array the homepage renders), and the
// real App Store screenshots.
//
// Deliberately absent:
// - user counts, revenue, funding amounts and investor names (owner decision
//   2026-09-28): the funding is private, and a number we cannot stand behind
//   is worse than no number;
// - any founder (owner, 2026-12-24): the page is about the company, Swift Card
//   Inc. No founder story, name, photo or interview offer, and no reply-time
//   promise. The way to reach the company is hello@swiftcard.me or the
//   contact form;
// - quotes and press mentions: there are none to show yet, and none are
//   invented.
//
// Static page: no cookies()/headers() reads, so it prerenders with the rest of
// the marketing site (see marketing-site-static).

const DESCRIPTION =
  "Press information about SwiftCard, a digital business card from Swift Card Inc.: company facts, a product overview, the logo and screenshots, and how to reach the company.";

export const metadata: Metadata = {
  title: "Press & Media Kit | SwiftCard",
  alternates: { canonical: "/press" },
  description: DESCRIPTION,
  ...marketingShare({ title: "SwiftCard press and media kit", description: DESCRIPTION, path: "/press" }),
};

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://swiftcard.me";

const SCREENSHOTS: { file: string; caption: string }[] = [
  { file: "01-public-card.jpg", caption: "A SwiftCard as the person you meet sees it, ready to save in one tap." },
  { file: "10-ways-to-share.jpg", caption: "Share by NFC tap, QR code, Apple Wallet, text or link." },
  { file: "03-contacts.jpg", caption: "Everyone who shares their details lands in your contacts, with notes and follow-up." },
  { file: "06-dashboard.jpg", caption: "The dashboard: views and contacts for your card." },
  { file: "08-swift-links.jpg", caption: "Swift Links, the link-in-bio page that comes with every card." },
];

const FACTS: { k: string; v: React.ReactNode }[] = [
  { k: "Product", v: "SwiftCard: a digital business card, link-in-bio page and contact follow-up in one app" },
  { k: "Company", v: "Swift Card Inc., New York, NY" },
  { k: "Founded", v: "2026" },
  { k: "On the App Store", v: "Since September 2, 2026 (iPhone and Apple Watch)" },
  { k: "Platforms", v: "iPhone, Apple Watch, Apple Wallet, and any web browser. The person you share with needs no app." },
  { k: "Website", v: <a href={APP_URL} className="mk-link">swiftcard.me</a> },
  { k: "Press contact", v: <a href="mailto:hello@swiftcard.me" className="mk-link">hello@swiftcard.me</a> },
];

// What it does. Each line is a shipped feature, with the plan it's on.
const DOES = [
  { title: "Follow-up is built in", body: "Switch on follow-up for a contact and SwiftCard sends the emails on schedule. On Pro, texts too, written by AI for each contact." },
  { title: "It tells you when your card is opened", body: "A notification when someone opens your card, and a dashboard of views and contacts. On Pro, the cities your views come from." },
  { title: "Your link is yours", body: "Every card lives at its own swiftcard.me address, with a name you choose." },
  { title: "AI card designer, on Pro", body: "Give it your headshot, logo and colors, or a photo of a card you like, and it redraws the design with your details." },
  { title: "No hardware required", body: "QR, link, Apple Wallet and Apple Watch sharing are on every plan. For an NFC tap, write your link to a blank tag." },
];

function FactRow({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="py-4 sm:grid sm:grid-cols-[12rem_1fr] sm:gap-6">
      <dt className="mk-h4">{k}</dt>
      <dd className="mk-body mt-1 sm:mt-0">{children}</dd>
    </div>
  );
}

export default function PressPage() {
  const monthly = `$${(PLAN_PRICES.PRO_MONTHLY_CENTS / 100).toFixed(2)}`;
  const annual = `$${(PLAN_PRICES.PRO_ANNUAL_CENTS / 100).toFixed(2)}`;
  const integrations = INTEGRATIONS.map((i) => i.name).join(", ");

  return (
    <div>
      <SiteNav />

      <main className="hp overflow-clip">
        <div className="mk">
          <Section labelledBy="press-title" className="pt-28 sm:pt-36">
            <SectionHeader as="h1" id="press-title" label="Press" title="Press & media kit" lede="Facts, a product overview, the logo and screenshots, for anyone writing about SwiftCard." />
            <div className="mt-10 max-w-3xl">
              {/* The one-liner, quotable as-is. A description, not a quote from anyone. */}
              <p className="mk-label">In one sentence</p>
              <p className="mk-lede mt-3 text-[var(--mk-ink)]">
                SwiftCard is a digital business card: one tap gives the person you meet your contact, links and socials, and tells you when your card is opened.
              </p>
              <p className="mk-body mt-6">
                A SwiftCard lives at its own link. Share it in person with an NFC tap or a QR code, send it in a text or an
                email signature, or keep it in Apple Wallet and on your Apple Watch. The person you meet saves your contact
                in one tap and can share theirs back, with no app on their side. Every new contact lands in your contacts
                list, and when you switch follow-up on, SwiftCard sends the follow-up for you.
              </p>
            </div>
          </Section>

          <Section id="facts" tone="paper-2" labelledBy="facts-title">
            <SectionHeader id="facts-title" label="Company" title="Fast facts" />
            <dl className="mt-8 max-w-3xl divide-y divide-[var(--mk-line)] border-y border-[var(--mk-line)]">
              {FACTS.map((f) => <FactRow key={f.k} k={f.k}>{f.v}</FactRow>)}
              {/* Our price never renders inside the iOS shell (App Review 3.1.1). */}
              <NativeHidden>
                <FactRow k="Pricing">
                  Free plan. Pro is {monthly}/month or {annual}/year with a {TRIAL_DAYS}-day free trial. Office plans for teams.
                  Subscriptions bought on iPhone are billed and canceled through Apple.
                </FactRow>
              </NativeHidden>
              <FactRow k="Integrations">{integrations}, Apple Wallet, Apple Watch</FactRow>
            </dl>
          </Section>

          <Section id="what-it-does" labelledBy="does-title">
            <SectionHeader id="does-title" label="Product" title="What it does" />
            <Specifics items={DOES} className="mt-10" />
          </Section>

          <Section id="logo" tone="paper-2" labelledBy="logo-title">
            <SectionHeader id="logo-title" label="Assets" title="Logo" />
            <div className="mt-8 flex max-w-3xl flex-col gap-6 sm:flex-row sm:items-center">
              <SwiftCardIcon size={96} />
              <div>
                <p className="mk-h4">The SwiftCard mark</p>
                <p className="mk-body mt-2">
                  The logo is the whole blue tile, always shown with its rounded corners. Please don&apos;t separate the
                  bolt from the tile, recolor it, or place it on a busy background.
                </p>
                <p className="mk-body mt-3"><a href="/press/swiftcard-logo-512.png" download className="mk-link">Download PNG (512 px)</a></p>
              </div>
            </div>
          </Section>

          <Section id="screenshots" labelledBy="shots-title">
            <SectionHeader id="shots-title" label="Assets" title="Screenshots" lede="The current App Store screenshots. The names and numbers on them are sample data, not real accounts. Free to use in coverage of SwiftCard." />
            <ul className="mt-10 grid grid-cols-1 min-[390px]:grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
              {SCREENSHOTS.map((s) => (
                <li key={s.file} className="flex flex-col gap-3">
                  <a href={`/press/${s.file}`} target="_blank" rel="noopener" className="block overflow-hidden rounded-[var(--mk-radius)] border border-[var(--mk-line)] bg-[var(--mk-white)]">
                    {/* Plain <img>: static marketing assets, one size, no srcset needed. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/press/${s.file}`} alt={s.caption} width={720} height={1564} loading="lazy" className="block h-auto w-full" />
                  </a>
                  <p className="mk-body">{s.caption}</p>
                </li>
              ))}
            </ul>
            <p className="mk-body mt-8">
              <a href="/press/swiftcard-press-kit.zip" download className="mk-link">Download the press kit (.zip)</a>
              {" "}with the logo and all screenshots in one file.
            </p>
          </Section>

          <Section id="boilerplate" tone="paper-2" labelledBy="boilerplate-title">
            <SectionHeader id="boilerplate-title" label="For your story" title="Boilerplate" />
            <p className="mk-body mt-6 max-w-3xl">
              SwiftCard is a digital business card, link-in-bio page and contact follow-up tool from Swift Card Inc. in
              New York. Share your card by tap, QR code, Apple Wallet or link; the people you meet save it in one tap and
              can share their details back, and SwiftCard can send the follow-up for you. Available free at swiftcard.me
              and on the iOS App Store.
            </p>
          </Section>

          <Section id="contact" labelledBy="press-contact-title">
            <SectionHeader id="press-contact-title" label="Get in touch" title="Links and contact" lede="For press questions, review access or partnerships, email hello@swiftcard.me or use the contact form." />
            <ul className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              <li><a href="mailto:hello@swiftcard.me" className="mk-link">hello@swiftcard.me</a></li>
              <li><TextLink href="/contact">Contact form</TextLink></li>
              <li><TextLink href="/preview">Live demo card</TextLink></li>
              <li><TextLink href="/templates">Card designs</TextLink></li>
              <li><TextLink href="/about">About SwiftCard</TextLink></li>
              <li><TextLink href="/company">Company and legal</TextLink></li>
              {APP_STORE_URL ? <li><a href={APP_STORE_URL} className="mk-link" rel="noopener">SwiftCard on the App Store</a></li> : null}
            </ul>
          </Section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
