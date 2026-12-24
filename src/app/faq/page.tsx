import type { Metadata } from "next";
import { marketingShare } from "@/lib/share-meta";
import SiteNav from "@/components/site/SiteNav";
import SiteFooter from "@/components/site/SiteFooter";
import NativeHidden from "@/components/NativeHidden";
import { ClosingCta, Section, SectionHeader, TextLink } from "@/components/site/paper";
import { integrationNames } from "@/components/site/integration-brands";
import { PLAY_STORE_URL } from "@/lib/app-store";
import { PLAN_LIMITS, PLAN_PRICES, TRIAL_DAYS } from "@/lib/plan";
import { META } from "@/lib/template-style-presets";
import { jsonLdScript } from "@/lib/brand";
import "@/app/home.css";

// ── /faq: the questions people ask before they sign up, as real headings ────
//
// SEO audit 2026-10-14: the site answered these only inside accordions on the
// compare and feature pages, where the question is a <summary>, not a heading.
// Search engines and AI assistants lift answers from pages whose questions ARE
// the headings ("Does SwiftCard work on Android?" as an <h2> followed by the
// answer), so this page renders every question as an h2 with the answer in
// plain paragraphs — no disclosure widgets, nothing hidden until a click.
//
// Honesty rules: every answer states a shipped feature. Prices, limits and the
// trial length come from lib/plan (the same numbers /pricing renders), the
// Android answer flips with the Google Play switch in lib/app-store, and the
// CRM list comes from the integration registry — so nothing here can drift
// from the product. Pricing answers ride inside NativeHidden (App Review
// 3.1.1: the iOS shell must not show our pricing). The same array feeds the
// FAQPage JSON-LD, one source.
//
// 2026-12 redesign (step 12): on plain paper, and every answer re-checked
// against plan-content's PLAN_FEATURES and the knowledge base. Follow-up is
// switched on per contact; texts and AI are Pro; your own colors are Pro;
// named viewers are only people who shared their details; NFC cards from
// other brands work only when their maker hasn't locked them; no reply time.

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://swiftcard.me";
const SRC = "faq_page"; // registered SIGNUP_SOURCE — keeps this page's conversions separable

const TEMPLATE_COUNT = Object.keys(META).length;

const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const PRO_MONTHLY = usd(PLAN_PRICES.PRO_MONTHLY_CENTS);
const PRO_ANNUAL = usd(PLAN_PRICES.PRO_ANNUAL_CENTS);
const OFFICE_SEAT = usd(PLAN_PRICES.OFFICE_MONTHLY_PER_SEAT_CENTS);

export const metadata: Metadata = {
  title: "SwiftCard FAQ: Android, Pricing, NFC, Follow-Up and More",
  description:
    "Straight answers about SwiftCard: does it work on Android, is it free, do recipients need an app, how lead capture and automatic follow-up work, and what Pro adds.",
  alternates: { canonical: `${APP_URL}/faq` },
  ...marketingShare({
    title: "SwiftCard: frequently asked questions",
    description: "Does it work on Android? Is it free? Do they need an app? How does follow-up work? Every answer, in one place.",
    path: "/faq",
  }),
};

type Faq = { q: string; a: string; pricing?: true };
type Group = { label: string; items: Faq[] };

const ANDROID_A = PLAY_STORE_URL
  ? "Yes. SwiftCard has an Android app on Google Play (search \"SwiftCard: Business Card\") and an iPhone app on the App Store, and the web app works in any browser. The person you share with never needs an app on any phone: your card opens in their browser and they save your contact in one tap."
  : "Yes. SwiftCard works in any browser on Android, so you can build, edit and share your card from an Android phone without an app. The iPhone app is on the App Store. The person you share with never needs an app on any phone: your card opens in their browser and they save your contact in one tap.";

const GROUPS: Group[] = [
  {
    label: "Getting started",
    items: [
      {
        q: "What is SwiftCard?",
        a: "SwiftCard is a digital business card that helps you follow up. You build a card and share it by QR code, link, NFC tap, Apple Wallet or Apple Watch. The person you meet saves your contact in one tap and can share theirs back. Every new contact lands in your contacts list, and when you switch follow-up on for a contact, SwiftCard sends the follow-up email for you (and texts, on Pro).",
      },
      {
        q: "Does SwiftCard work on Android?",
        a: ANDROID_A,
      },
      {
        q: "Does SwiftCard work on iPhone, Apple Watch and Apple Wallet?",
        a: "Yes. The iPhone app is on the App Store, your card can live in Apple Wallet so it is one swipe from the lock screen, and the Apple Watch app shows a scannable QR code on your wrist. The Wallet pass works without signal.",
      },
      {
        q: "Does the person I meet need the SwiftCard app?",
        a: "No. Your card opens in their phone's browser, on iPhone or Android. They tap \"Save Contact\" and you are in their phone. If they fill in the share-back form, their name, phone and email land in your contacts.",
      },
      {
        q: "Is SwiftCard free?",
        a: `Yes, there is a free plan with no time limit. It includes ${PLAN_LIMITS.FREE_CARD_LIMIT} digital business card, all ${TEMPLATE_COUNT} card designs, QR, link and NFC sharing, Apple Wallet, your Swift Links page with ${PLAN_LIMITS.FREE_MAX_LINKS} extra links, the Swift Signature email signature, a contacts list with notes, automatic follow-up emails you can switch on for any contact, and basic stats. On Free, you can save up to ${PLAN_LIMITS.FREE_LEADS_PER_MONTH} new contacts a month.`,
        pricing: true,
      },
      {
        q: "How much does SwiftCard Pro cost?",
        a: `Pro is ${PRO_MONTHLY} a month or ${PRO_ANNUAL} a year, with a ${TRIAL_DAYS}-day free trial and no contract. Pro lifts the Free plan's limits on cards, contacts and links, and adds follow-up by text message as well as email, AI-written follow-ups, the AI card designer, the paper business card scanner, your own colors, the cities your views come from, and who viewed your card when they've shared their details with you. Subscriptions bought on iPhone are billed and canceled through Apple.`,
        pricing: true,
      },
      {
        q: "Can I cancel at any time?",
        a: "Yes. There are no contracts. On the web, go to Settings → Plan and billing, tap \"Manage subscription & payment\", and choose \"Switch to Free\". If you subscribed on iPhone, cancel through your Apple subscriptions. Either way you keep Pro until the end of the period you have paid for, and nothing is deleted.",
        pricing: true,
      },
    ],
  },
  {
    label: "Sharing your card",
    items: [
      {
        q: "How do I share my SwiftCard?",
        a: "Show the QR code on your phone or Apple Watch, tap an NFC tag to their phone, send the link by text, email or social media, add the card to Apple Wallet, or put it in your email signature with Swift Signature. Every share carries its source, so you can see later which one brought the contact.",
      },
      {
        q: "Do I need to buy an NFC card?",
        a: "No. QR, link and Apple Wallet need nothing extra. If you want tap-to-share, put your card link on a blank NFC tag or card. On Android, Chrome writes it from your dashboard: Other ways to share, then NFC card, then \"Write to a tag\". On iPhone, use a free NFC writing app such as NFC Tools. There is no SwiftCard-branded hardware to buy.",
      },
      {
        q: "Can I use SwiftCard with an NFC card I already own from another brand?",
        a: "Often, yes. An NFC card stores a link. If its maker hasn't locked it, you can write your SwiftCard link over the old one, and after that a tap opens your SwiftCard. Some brands lock their cards so only their own app can change them, and those can't be rewritten.",
      },
      {
        q: "What happens when someone taps or scans my card?",
        a: "Your card opens in their browser with your photo, title, contact details and links. They tap once to save you to their phone. Under that is a share-back form: if they enter their name, phone and email, they become a contact in your dashboard and your follow-up can start.",
      },
      {
        q: "Can I change my card after I have shared it?",
        a: "Yes. Your card is a live link, so every edit shows the next time anyone opens it. QR codes, NFC tags, your Apple Wallet pass and your email signature all keep working because they point at the link, not at a copy.",
      },
    ],
  },
  {
    label: "Leads and follow-up",
    items: [
      {
        q: "How does lead capture work?",
        a: "Every card has a share-back form. When someone fills it in, they land in your contacts with the time, the source of the share and any notes you add. You get a notification when it happens.",
      },
      {
        q: "Does SwiftCard follow up automatically?",
        a: "Yes, once you switch it on. Turn follow-up on for a contact and SwiftCard sends the email for you on schedule. On Pro, follow-ups also go by text message and AI writes the message for each contact. A text reply shows in that contact's Conversation tab and pauses the follow-ups still waiting, so nobody who has answered gets an automatic message. Texts come from SwiftCard's number, signed with your name, and a STOP reply stops them.",
      },
      {
        q: "Will I know when someone views my card?",
        a: "Yes. You get a notification when your card or your Swift Links page is viewed, with the source of the view. Repeat opens within 30 minutes count once, and bot traffic is filtered out. Pro adds the cities your views come from, and who viewed your card when they've shared their details with you.",
      },
      {
        q: "Which CRMs does SwiftCard integrate with?",
        a: `New contacts can flow automatically into ${integrationNames()}. Connect them once in Settings → Notifications and preferences, in the "Send contacts to your CRM" section. Integrations are a Pro feature.`,
        pricing: true,
      },
    ],
  },
  {
    label: "Design and teams",
    items: [
      {
        q: "Can I design my own card?",
        a: `Every plan includes all ${TEMPLATE_COUNT} designer templates with your photo and logo. Pro adds the AI card designer: give it your headshot, logo and colors, or a photo of a card you like, and it redraws the design with your details. Pro also adds your own colors, premium finishes and photo or video backgrounds.`,
      },
      {
        q: "Does SwiftCard have a link-in-bio page?",
        a: `Yes. Swift Links is a link-in-bio page that comes with your card. It counts visits, shows where they came from, and has a Connect button so visitors can share their details with you. It's on the free plan with all your socials and ${PLAN_LIMITS.FREE_MAX_LINKS} extra links.`,
      },
      {
        q: "Is there a plan for teams and offices?",
        a: `Yes. SwiftCard Office gives every teammate an on-brand card with their own leads under one admin dashboard, for ${OFFICE_SEAT} per seat per month with a ${PLAN_LIMITS.OFFICE_MIN_SEATS}-seat minimum and no maximum.`,
        pricing: true,
      },
    ],
  },
];

const ALL: Faq[] = GROUPS.flatMap((g) => g.items);

export default function FaqPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: ALL.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(faqJsonLd) }} />
      <SiteNav />

      <main className="hp overflow-clip">
        <div className="mk">
          <Section labelledBy="faq-title" className="pt-28 sm:pt-36">
            <SectionHeader as="h1" id="faq-title" label="FAQ" title="Frequently asked questions" lede="Straight answers about how SwiftCard works, what's free, and what happens after someone taps your card." />
          </Section>

          {/* One section per group. Every question is an h2 with its answer
              in plain text under it (SEO audit 2026-10-14), so the group's
              name is a label that names the landmark, not another heading. */}
          {GROUPS.map((g, i) => {
            const id = `faq-${g.label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
            return (
              <Section key={g.label} id={id} tone={i % 2 === 0 ? "paper-2" : "paper"} labelledBy={`${id}-label`}>
                <p id={`${id}-label`} className="mk-label">{g.label}</p>
                <div className="mt-8 grid gap-x-12 gap-y-10 md:grid-cols-2">
                  {g.items.map((f) => {
                    const block = (
                      <article key={f.q}>
                        <h2 className="mk-h4">{f.q}</h2>
                        <p className="mk-body mt-2">{f.a}</p>
                      </article>
                    );
                    // Pricing answers are hidden inside the iOS shell (3.1.1);
                    // the web and the structured data keep them.
                    return f.pricing ? <NativeHidden key={f.q}>{block}</NativeHidden> : block;
                  })}
                </div>
              </Section>
            );
          })}

          <Section id="more" labelledBy="more-title">
            <SectionHeader id="more-title" label="Keep exploring" title="Something not answered here?" lede="Write to us with the contact form, or email hello@swiftcard.me." />
            <ul className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              <li><TextLink href="/contact">Contact us</TextLink></li>
              {/* Pricing is a link to our prices: hidden in the iOS shell (3.1.1). */}
              <NativeHidden><li><TextLink href="/pricing">Pricing</TextLink></li></NativeHidden>
              <li><TextLink href="/compare">Compare alternatives</TextLink></li>
              <li><TextLink href="/products/lead-capture">Lead capture</TextLink></li>
              <li><TextLink href="/products/wallet">Apple Wallet</TextLink></li>
              <li><TextLink href="/download" prefetch={false}>Get the app</TextLink></li>
            </ul>
          </Section>

          <ClosingCta
            title="Start with a free card."
            body="Build your card, share it, and keep everyone you meet in one list."
            action={{ href: `/cards/new?src=${SRC}`, label: "Create your free card" }}
          />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
