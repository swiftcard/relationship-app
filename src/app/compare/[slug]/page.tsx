import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { marketingShare } from "@/lib/share-meta";
import "@/app/home.css";
import SiteNav from "@/components/site/SiteNav";
import SiteFooter from "@/components/site/SiteFooter";
import ScrollReveal from "@/components/ScrollReveal";
import NativeHidden from "@/components/NativeHidden";
import { ButtonLink, ClosingCta, Section, SectionHeader, Specifics, TextLink } from "@/components/site/paper";
import { PLAN_LIMITS, PLAN_PRICES } from "@/lib/plan";
import { formatUsd } from "@/lib/currency";

// SwiftCard's own figures come from lib/plan, so a price change can't leave
// these pages advertising the old one (audit F-MKT-01). Competitors' stay literal.
const PRO = formatUsd(PLAN_PRICES.PRO_MONTHLY_CENTS);
const SEAT = formatUsd(PLAN_PRICES.OFFICE_MONTHLY_PER_SEAT_CENTS);
const MIN_SEATS = PLAN_LIMITS.OFFICE_MIN_SEATS;
const FREE_CARDS = PLAN_LIMITS.FREE_CARD_LIMIT;
const FREE_LINKS = PLAN_LIMITS.FREE_MAX_LINKS;

// ── Competitor-alternative pages: /compare/<x>-alternative ──────────────────
//
// Each page owns one search ("linktree alternative", "popl alternative"),
// typed by people who already want the product and are choosing a brand.
//
// What these pages may say about another company (owner, 2026-12-24: "every
// competitor price or feature claim must be checked on the competitor's live
// site at the time you write it, with 'checked December 2026' on the page.
// Remove anything you can't verify"):
//  - Only what that company's OWN website said when we read it, and the page
//    names the pages we read (`sources`). Read 2026-12-24.
//  - Only what their site lists. A feature their site doesn't mention is left
//    out of the table, never marked as missing: not finding it on two pages
//    is not proof they don't have it (Popl and Mobilo both turned out to send
//    follow-up emails, which these pages used to mark with a cross).
//  - A price appears only if their pricing page printed it (Blinq, HiHello).
//  - Dot's site could not be read (it renders in the browser only and
//    rate-limited every fetch), so its page was taken down and
//    /compare/dot-alternative redirects to /compare (next.config.ts). Bring
//    it back only after someone has read dot.cards and checked every line.
//  - Rows and answers quoting OUR price are wrapped in NativeHidden (App
//    Review 3.1.1: the iPhone app must not show our pricing).
//  - The questions double as FAQPage JSON-LD, one source.
// Pinned by tests/marketing-claims-2026-12.test.ts and
// tests/render/compare-pages.test.ts.
//
// SEO plumbing: slugs live in src/app/sitemap.ts (COMPARE_SLUGS), the hub
// links every page, and each page links its siblings.

type Fact = { label: string; us: string; them: string; pricing?: true };
type Question = { q: string; a: string; pricing?: true };

type Competitor = {
  name: string;
  metaTitle: string;
  metaDesc: string;
  heroSub: string;
  /** Their own pages we read, as shown on the page. */
  sources: string[];
  facts: Fact[];
  /** What their site describes, in a few lines, then where SwiftCard differs. */
  honest: string;
  /** SwiftCard's side only: things SwiftCard does, never things they lack. */
  ours: { t: string; d: string }[];
  /** "Switching from X": three steps, all on SwiftCard's side of the fence. */
  migration: { intro: string; steps: { t: string; d: string }[] };
  faq: Question[];
};

// SwiftCard's own lines, shared so every page says them the same way.
const US = {
  free: "Yes",
  freeCards: FREE_CARDS === 1 ? "Yes, one card" : `Yes, ${FREE_CARDS} cards`,
  paid: `Pro, ${PRO} a month`,
  team: `Office, ${SEAT} a seat a month, at least ${MIN_SEATS} seats`,
  followUp: "Emails on every plan, texts on Pro. You switch them on for each contact.",
  crm: "Salesforce, HubSpot, GoHighLevel, Pipedrive, Google Contacts or Zapier (Pro)",
  nfc: "Works with any blank NFC card or tag",
};

const OURS = {
  followUp: {
    t: "Follow-up you switch on",
    d: "Open a contact, switch on follow-up, and SwiftCard sends the emails on schedule. On Pro, texts go out too, and AI writes each message.",
  },
  links: {
    t: "A links page for your bios",
    d: "Every card comes with a Swift Links page: your photo, your socials and your other links, for your Instagram or TikTok bio.",
  },
  copyCard: {
    t: "Copy a card you like",
    d: "On Pro, upload a picture of a card design you like, even a paper card, and the AI designer rebuilds it with your details.",
  },
};

const NFC_ANSWER =
  "Often, yes. An NFC card holds a link. If yours isn't locked, write your SwiftCard link to it: on Android, Chrome does it from your dashboard; on iPhone, a free app like NFC Tools does. Some cards are locked by their maker and can't be rewritten. Any blank NFC card or tag works instead.";

const NFC_STEP = {
  t: "Reuse your NFC card if you can",
  d: "If your NFC card isn't locked, write your new link to it: from your dashboard in Chrome on Android, or with a free app like NFC Tools on iPhone. A locked card can't be rewritten; any blank NFC card or tag works.",
};

const NO_APP = {
  q: "Does the person I meet need an app?",
  a: "No. Your card opens in the browser on any phone. Saving your contact, or sending you theirs, takes one tap.",
};

const OFFICE_ANSWER = `Yes. SwiftCard Office gives every teammate a card in your company's design, with their own contacts, under one admin dashboard. It's ${SEAT} a seat a month, with at least ${MIN_SEATS} seats and no limit on how many.`;

const COMPETITORS: Record<string, Competitor> = {
  "linktree-alternative": {
    name: "Linktree",
    metaTitle: "Linktree Alternative: Link-in-Bio Page + Digital Business Card",
    metaDesc: "SwiftCard is a link-in-bio page and a digital business card in one: visitors can save your contact and send you theirs. Free to start.",
    heroSub: "Linktree is a link-in-bio page. SwiftCard gives you one too, called Swift Links, with a digital business card behind it that people save to their phone and a Connect button that sends you their details.",
    sources: ["linktr.ee/s/pricing", "linktr.ee/s/features"],
    facts: [
      { label: "Link-in-bio page", us: "Yes, Swift Links", them: "Yes" },
      { label: "Free plan", us: US.free, them: "Yes" },
      { label: "Links on the free plan", us: `All your socials, plus ${FREE_LINKS} extra links`, them: "Unlimited links" },
      { label: "Stats", us: "Views and link taps on Free. On Pro, the cities views come from, and the names of viewers who shared their details.", them: "Basic on Free, advanced on Pro, full on Premium" },
      { label: "Remove the company's branding", us: "On Pro", them: "On Premium" },
      { label: "Paid plans", us: US.paid, them: "Starter, Pro and Premium, priced in your local currency on their site", pricing: true },
    ],
    honest: "Linktree's own pages describe a link-in-bio product: a free plan with unlimited links and basic analytics, then Starter, Pro and Premium plans with more design, analytics and selling tools. If a page of links is all you need, it covers that, and its free plan allows more links than ours. SwiftCard is a business card first. Its links page comes with a card people save to their phone and a way for them to send you their details.",
    ours: [
      { t: "A card people save to their phone", d: "Your card page has a Save Contact button. One tap and your name, number and email are in their contacts, with nothing to install." },
      { t: "Their details come back to you", d: "The Connect button asks for their name, phone and email and puts them in your Contacts list, where you can add notes." },
      OURS.followUp,
    ],
    migration: {
      intro: "There's nothing to export. You add the same links to your Swift Links page, which takes a few minutes.",
      steps: [
        { t: "Build your free card", d: "Create your SwiftCard at swiftcard.me/cards/new with your name, photo and socials. Your Swift Links page comes with it." },
        { t: "Add your links", d: `Add the links from your current bio page. Free includes all your socials plus ${FREE_LINKS} extra links; Pro allows unlimited extra links.` },
        { t: "Swap the link in your bios", d: "Put your Swift Links address in your Instagram, TikTok and X bios. Visitors get your links, your card and the Connect button." },
      ],
    },
    faq: [
      { q: "Does SwiftCard have a link-in-bio page like Linktree?", a: "Yes. Every card comes with a Swift Links page: your photo, bio, social icons and link buttons, in a look you pick. It's the link you put in your Instagram or TikTok bio." },
      { q: "What's the difference between SwiftCard and Linktree?", a: "Linktree's pages describe a link-in-bio product with analytics and selling tools. SwiftCard is a digital business card with a links page included: people can save your contact in one tap and send you theirs, everyone you meet lands in one Contacts list, and you can switch on follow-up emails for any of them." },
      { q: "Is SwiftCard free like Linktree?", a: `Both have a free plan. SwiftCard's includes the card, the Swift Links page with all your socials and ${FREE_LINKS} extra links, the Connect button and follow-up emails. Linktree's free plan allows unlimited links.` },
      { q: "Can I move my Linktree links over?", a: "Yes. Add the same links to your Swift Links page in the card editor. There's no file to import, so you copy them across by hand." },
      NO_APP,
    ],
  },
  "popl-alternative": {
    name: "Popl",
    metaTitle: "Popl Alternative: A Digital Business Card With Email and Text Follow-Up",
    metaDesc: "SwiftCard is a free digital business card with a contacts list and follow-up by email and text. Compare it with Popl, from each company's own site, checked December 2026.",
    heroSub: "Popl's site focuses on capturing leads at events for teams, with team pricing quoted by its sales team. SwiftCard is self-serve: start free on your own, and switch on email or text follow-up for anyone you meet.",
    sources: ["popl.co/pricing", "popl.co", "popl.co/pages/event-lead-capture"],
    facts: [
      { label: "Free plan for one person", us: US.free, them: "Yes" },
      { label: "Follow-up after you meet someone", us: US.followUp, them: "Follow-up emails through Event Flows" },
      { label: "Sends contacts to", us: US.crm, them: "Salesforce, HubSpot, Microsoft Dynamics, Zoho, Marketo and others" },
      { label: "Scanning", us: "Scan a paper business card (Pro)", them: "An AI badge scanner" },
      { label: "Paid plans for one person", us: US.paid, them: "Pro and Pro+, with no prices on their site", pricing: true },
      { label: "Team pricing", us: US.team, them: "A quote from their sales team", pricing: true },
    ],
    honest: "Popl's pages describe a platform for capturing leads at events: an AI badge scanner, follow-up emails through Event Flows, contact enrichment and connections to the big CRMs, with team pricing quoted by its sales team after an evaluation. They also mention a free plan and Pro plans for individuals. SwiftCard is built for one person or a small team that wants to start on its own, with follow-up by email or text that you switch on for each contact.",
    ours: [
      { t: "Start without a sales call", d: "Make your card free in a few minutes and share it the same day, by QR code, link, Apple Wallet or NFC." },
      { t: "Texts as well as emails", d: "On Pro, follow-up can go out as a text message. When someone replies STOP, SwiftCard stops texting them." },
      OURS.links,
    ],
    migration: {
      intro: "Your card is your own details, so you can rebuild it in a few minutes.",
      steps: [
        { t: "Create your card free", d: "Enter your details at swiftcard.me/cards/new and pick a design. You don't need any hardware." },
        NFC_STEP,
        { t: "Turn on follow-up", d: "Open a contact and switch on follow-up. Emails send on every plan, texts on Pro." },
      ],
    },
    faq: [
      { q: "Does Popl send follow-up emails?", a: "Popl's site describes follow-up emails sent through its Event Flows feature. SwiftCard sends follow-up emails on every plan, and texts on Pro, once you switch them on for a contact." },
      { q: "How does pricing compare?", a: `SwiftCard is free to start, and Pro is ${PRO} a month. Office is ${SEAT} a seat a month, with at least ${MIN_SEATS} seats. Popl's site lists no prices: it names Pro and Pro+ plans for individuals, and team pricing is a quote from its sales team. Plans change, so check with them.`, pricing: true },
      { q: "Can I keep using my NFC card?", a: NFC_ANSWER },
      { q: "Do I need to buy anything to switch?", a: "No. Create your card free and share it by QR code, link or Apple Wallet. NFC is optional." },
      { q: "Can my team switch together?", a: OFFICE_ANSWER, pricing: true },
    ],
  },
  "blinq-alternative": {
    name: "Blinq",
    metaTitle: "Blinq Alternative: SwiftCard vs Blinq on Price and Features",
    metaDesc: "SwiftCard vs Blinq: both start free. Compare paid plans, team pricing and features, from each company's own site, checked December 2026.",
    heroSub: "Blinq and SwiftCard both make a digital business card that people save in one tap and answer by sending their details back. SwiftCard also gives you a links page for your social bios, and follow-up emails or texts you can switch on for each contact.",
    sources: ["blinq.me/pricing", "blinq.me"],
    facts: [
      { label: "Free plan", us: US.freeCards, them: "Yes, two cards" },
      { label: "The person you meet sends their details back", us: "Yes", them: "Yes" },
      { label: "Email signature", us: "Yes, on every plan", them: "Yes, on Free" },
      { label: "Apple Wallet", us: "Yes, on every plan", them: "Yes, on every plan" },
      { label: "Paid plan for one person", us: US.paid, them: "$7.33–$9.99/mo (Premium, annual or monthly)", pricing: true },
      { label: "Team pricing", us: US.team, them: "$4.99–$6.99/card/mo (Business, annual or monthly), from 5 cards", pricing: true },
    ],
    honest: "Blinq's pages describe a well-featured digital card: a free plan with two cards, an email signature, Apple and Google Wallet, sharing back, AI note-taking and contact enrichment, and connections to Salesforce, HubSpot and Dynamics 365. SwiftCard covers the card, sharing back and the signature too, and also includes a links page for your social bios and follow-up emails or texts you switch on for each contact.",
    ours: [OURS.followUp, OURS.links, OURS.copyCard],
    migration: {
      intro: "Your card is your own details, so you can rebuild it in a few minutes.",
      steps: [
        { t: "Rebuild the card", d: "Enter your details at swiftcard.me/cards/new and pick a design. On Pro, upload a picture of your current card and the AI designer rebuilds it with your details." },
        { t: "Share the new link", d: "Put your SwiftCard link where the old one was: your email signature, QR codes, NFC cards and social bios." },
        { t: "Switch on follow-up", d: "New contacts land in your Contacts list. Open one and switch on follow-up." },
      ],
    },
    faq: [
      { q: "Can I recreate my Blinq card design on SwiftCard?", a: "Yes. Pick one of the card designs and fill in your details. On Pro, you can use your own colors, or upload a picture of any card design, including a paper card, and the AI designer rebuilds it with your details." },
      { q: "What happens after someone saves my card?", a: "They can send you their details with the Connect button. They land in your Contacts list, where you can add notes and switch on follow-up emails, or texts on Pro." },
      { q: "How does pricing compare?", a: `Both start free. SwiftCard Pro is ${PRO} a month; Blinq Premium is $9.99/month, or $7.33/month billed annually. Plans change, so check current pricing with them.`, pricing: true },
      NO_APP,
      { q: "Is there a team version?", a: OFFICE_ANSWER, pricing: true },
    ],
  },
  "hihello-alternative": {
    name: "HiHello",
    metaTitle: "HiHello Alternative: SwiftCard vs HiHello on Price and Features",
    metaDesc: "SwiftCard vs HiHello: both start free and both make email signatures. Compare cards, paid plans and team pricing, from each company's own site, checked December 2026.",
    heroSub: "HiHello and SwiftCard both make digital cards and email signatures, and both let the person you meet send their details back. SwiftCard also gives you a links page for your social bios, and follow-up emails or texts you can switch on for each contact.",
    sources: ["hihello.com/pricing", "hihello.com/features/lead-capture"],
    facts: [
      { label: "Free plan", us: US.free, them: "Yes, Personal" },
      { label: "Cards per person", us: `${FREE_CARDS} on Free, unlimited cards on Pro`, them: "2 on Personal, 8 on Professional" },
      { label: "Email signature", us: "Yes, on every plan", them: "Yes, on every plan" },
      { label: "Contacts list", us: "Yes, on every plan", them: "Yes, on every plan" },
      { label: "Paid plan for one person", us: US.paid, them: "$6–$8/mo (Professional, yearly or monthly)", pricing: true },
      { label: "Team pricing", us: US.team, them: "$5–$6 a user a month (Business), 5 users minimum", pricing: true },
    ],
    honest: "HiHello's pages describe a full digital card product: a free Personal plan with two cards, email signatures and a contact manager on every plan, Apple and Google Wallet, NFC card programming on paid plans, sharing-back forms on Business, and connections to Salesforce, HubSpot and Microsoft Dynamics. SwiftCard covers the same ground for one person, and also includes a links page for your social bios and follow-up emails or texts you switch on for each contact.",
    ours: [OURS.followUp, OURS.links, OURS.copyCard],
    migration: {
      intro: "Your card is your own details, so you can rebuild it in a few minutes.",
      steps: [
        { t: "Create your card", d: "Build it free at swiftcard.me/cards/new. On Pro, add a separate card for each role, each with its own address, design and contacts." },
        { t: "Make your new signature", d: "Swift Signature turns your card into an email signature for Gmail, Outlook and Apple Mail: a picture of your card that links to your card page." },
        { t: "Point your bios at Swift Links", d: "Your card comes with a Swift Links page. Put its address in your social bios." },
      ],
    },
    faq: [
      { q: "Does SwiftCard do email signatures like HiHello?", a: "Yes. Swift Signature turns your card into an email signature: a picture of your card that links to your card page. It's on every plan." },
      { q: "What's the biggest difference from HiHello?", a: "Both make cards, signatures and a contacts list. SwiftCard also includes a Swift Links page for your social bios and follow-up emails you can switch on for any contact, with texts and AI-written messages on Pro. HiHello's paid plans include extras of their own, such as AI headshots." },
      { q: "Can I have different cards for different roles?", a: "Yes. Pro includes unlimited cards, each with its own address, design, links page and contacts." },
      { q: "How does pricing compare?", a: `Both start free. SwiftCard Pro is ${PRO} a month; HiHello Professional is $8/month, or $6/month billed yearly. Plans change, so check current pricing with them.`, pricing: true },
      NO_APP,
    ],
  },
  "mobilo-alternative": {
    name: "Mobilo",
    metaTitle: "Mobilo Alternative: SwiftCard vs Mobilo, Side by Side",
    metaDesc: "SwiftCard vs Mobilo: lead capture, follow-up, CRM connections and NFC cards, from each company's own site, checked December 2026. SwiftCard is free to start.",
    heroSub: "Mobilo sells smart NFC business cards with software for teams. SwiftCard starts with the free card itself: share it by QR code, link or Apple Wallet, and write it to a blank NFC card later if you want one.",
    sources: ["mobilocard.com/pricing", "mobilocard.com", "mobilocard.com/events"],
    facts: [
      { label: "Start free", us: US.free, them: "Yes, with a free digital wallet card" },
      { label: "NFC cards", us: US.nfc, them: "Sells its own smart business cards" },
      { label: "The person you meet sends their details back", us: "Yes", them: "Yes" },
      { label: "Follow-up after you meet someone", us: US.followUp, them: "Follow-up emails, and automatic texts with your contact details" },
      { label: "Sends contacts to", us: US.crm, them: "Salesforce, HubSpot, Pipedrive and others" },
      { label: "Prices", us: US.paid, them: "Cards and plans priced on their site", pricing: true },
    ],
    honest: "Mobilo's pages describe smart NFC business cards (branded, custom, wood and metal) with software for teams: lead capture, follow-up emails, automatic texts with your contact details, CRM connections and a free digital wallet card. If you want a branded physical card for everyone on a team, that's what its site is built around. SwiftCard starts with the free digital card and needs no hardware; a blank NFC card is optional.",
    ours: [
      { t: "Nothing to buy first", d: "Share by QR code, link, Apple Wallet or your email signature from day one. Add NFC later with any blank card or tag." },
      { t: "An address you choose", d: "Your card lives at an address like swiftcard.me/your-name, so people can see who it is before they tap." },
      OURS.followUp,
    ],
    migration: {
      intro: "Your card is your own details, so you can rebuild it in a few minutes, and your NFC card may be able to come with you.",
      steps: [
        { t: "Create your card free", d: "Enter your details at swiftcard.me/cards/new and pick a design. On Pro, upload a picture of your current card and the AI designer rebuilds it with your details." },
        NFC_STEP,
        { t: "Turn on follow-up", d: "Open a contact and switch on follow-up. Emails send on every plan, texts on Pro." },
      ],
    },
    faq: [
      { q: "Do I need to buy a card to use SwiftCard?", a: "No. Share by QR code, link, Apple Wallet or Apple Watch. NFC is optional and works with any blank NFC card or tag." },
      { q: "Can I keep my Mobilo card?", a: NFC_ANSWER },
      { q: "How does pricing compare?", a: `SwiftCard is free to start, and Pro is ${PRO} a month. Mobilo sells its cards alongside software plans, and its pricing page has the current figures.`, pricing: true },
      NO_APP,
      { q: "Does SwiftCard work for a team?", a: OFFICE_ANSWER, pricing: true },
    ],
  },
  "linq-alternative": {
    name: "Linq",
    metaTitle: "Linq Alternative: Linq No Longer Sells Digital Business Cards",
    metaDesc: "Linq's site says it no longer sells digital business cards or NFC cards (checked December 2026). SwiftCard is a free digital business card you can move to today.",
    heroSub: "Linq's own site now says it no longer sells digital business cards, NFC cards or its Linq One team plans. If you need somewhere to rebuild your card, SwiftCard is free to start.",
    sources: ["linqapp.com/s/business-cards"],
    facts: [
      { label: "Digital business cards", us: "Yes", them: "No longer sold" },
      { label: "NFC cards", us: US.nfc, them: "No longer sold" },
      { label: "What the company makes now", us: "Digital business cards", them: "Messaging and voice infrastructure for AI agents" },
      { label: "Team plans for cards", us: US.team, them: "Linq One team plans no longer sold", pricing: true },
    ],
    honest: "Linq's page about business cards says it no longer sells digital business cards, NFC cards, mini cards, badges or Linq One team plans, and asks existing card customers to contact its support team with questions. It doesn't say what happens to existing cards, so check with Linq about yours. If you want a new home for your card, SwiftCard is free to start and works with any NFC card that isn't locked.",
    ours: [
      { t: "A free card today", d: "Make your card in a few minutes and share it by QR code, link, Apple Wallet or NFC." },
      { t: "Everyone you meet, in one list", d: "People who send you their details land in your Contacts list, where you can add notes and switch on follow-up." },
      { t: "A team version", d: "SwiftCard Office gives every teammate a card in your company's design, with their own contacts, under one admin dashboard." },
    ],
    migration: {
      intro: "Your card is your own details, so you can rebuild it in a few minutes.",
      steps: [
        { t: "Rebuild your card", d: "Enter your details at swiftcard.me/cards/new and pick a design. On Pro, upload a picture of your current card and the AI designer rebuilds it with your details." },
        NFC_STEP,
        { t: "Update your link everywhere", d: "Put your SwiftCard link in your email signature, QR codes and social bios." },
      ],
    },
    faq: [
      { q: "Does Linq still sell digital business cards?", a: "No. Linq's site says it no longer sells digital business cards, NFC cards, mini cards, badges or Linq One team plans, and asks existing card customers to contact its support team. We checked in December 2026." },
      { q: "Can I reuse my Linq card or tag?", a: NFC_ANSWER },
      { q: "Is SwiftCard free?", a: "Yes. The card, sharing by QR code and link, Apple Wallet, the Connect button, your Contacts list and the Swift Links page are all on the free plan." },
      { q: "Is there a team version?", a: OFFICE_ANSWER, pricing: true },
    ],
  },
};

const ALL_SLUGS = Object.keys(COMPETITORS);

export function generateStaticParams() {
  return ALL_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = COMPETITORS[slug];
  if (!c) return { title: "SwiftCard" };
  const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://swiftcard.me";
  return {
    title: `${c.metaTitle} | SwiftCard`,
    description: c.metaDesc,
    alternates: { canonical: `${APP_URL}/compare/${slug}` },
    ...marketingShare({ title: c.metaTitle, description: c.metaDesc, path: `/compare/${slug}` }),
  };
}

export default async function AlternativePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = COMPETITORS[slug];
  if (!c) notFound();

  const src = `alt_${slug.replace(/-/g, "_")}`;
  const builderHref = `/cards/new?src=${src}`;
  // The questions ARE the structured data: one source, no drift.
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: c.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <ScrollReveal />
      <SiteNav />

      <main className="hp overflow-clip">
        <div className="mk">
          {/* 1. The question they searched, answered in a line. */}
          <Section labelledBy="compare-title" className="pt-28 sm:pt-36">
            <SectionHeader as="h1" id="compare-title" label="Comparison" title={`Looking for a ${c.name} alternative?`} lede={c.heroSub} />
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ButtonLink href={builderHref} size="lg">Create your free card</ButtonLink>
            </div>
            <p className="mk-muted mt-5">Checked December 2026 · Facts about {c.name} come from its own site</p>
          </Section>

          {/* 2. What their site says, next to ours. Words, not ticks. */}
          <Section id="side-by-side" tone="paper-2" labelledBy="side-by-side-title">
            <SectionHeader id="side-by-side-title" label="Checked December 2026" title={`SwiftCard and ${c.name}, side by side.`} lede={c.honest} />
            <div className="mt-10">
              <table className="mk-vs" role="table">
                <caption className="sr-only">{`SwiftCard and ${c.name} compared`}</caption>
                <thead role="rowgroup">
                  <tr role="row">
                    <th scope="col" role="columnheader"><span className="sr-only">Question</span></th>
                    <th scope="col" role="columnheader" className="mk-vs-us">SwiftCard</th>
                    <th scope="col" role="columnheader">{c.name}</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {c.facts.map((row) => {
                    const tr = (
                      <tr key={row.label} role="row">
                        <th scope="row" role="rowheader">{row.label}</th>
                        <td role="cell" data-product="SwiftCard">{row.us}</td>
                        <td role="cell" data-product={c.name}>{row.them}</td>
                      </tr>
                    );
                    // Rows quoting OUR price are dropped inside the iPhone app (3.1.1).
                    return row.pricing ? <NativeHidden key={row.label}>{tr}</NativeHidden> : tr;
                  })}
                </tbody>
              </table>
            </div>
            <p className="mk-sample mt-8 max-w-3xl">
              What we say about {c.name} comes from its own website, checked in December 2026: {c.sources.join(", ")}. A price it doesn&apos;t publish isn&apos;t shown, and a feature its site doesn&apos;t mention is left out. Plans change, so confirm current details with them.
            </p>
          </Section>

          {/* 3. SwiftCard's side only. */}
          <Section id="with-swiftcard" labelledBy="with-swiftcard-title">
            <SectionHeader id="with-swiftcard-title" label="With SwiftCard" title="What you get with SwiftCard." />
            <Specifics className="mt-10" items={c.ours.map((x) => ({ title: x.t, body: x.d }))} />
          </Section>

          {/* 4. The move, in three steps on our side of the fence. */}
          <Section id="switching" tone="paper-2" labelledBy="switching-title">
            <SectionHeader id="switching-title" label="Switching" title={`Switching from ${c.name}.`} lede={c.migration.intro} />
            <ol className="mk-specifics mt-10">
              {c.migration.steps.map((st, i) => (
                <li key={st.t} className="mk-specific">
                  <p className="mk-label">Step {i + 1}</p>
                  <h3 className="mk-h4 mt-2">{st.t}</h3>
                  <p className="mk-body mt-2">{st.d}</p>
                </li>
              ))}
            </ol>
          </Section>

          {/* 5. Questions. The JSON-LD above is generated from exactly this list;
              answers quoting our price are web only. */}
          <Section id="questions" labelledBy="questions-title">
            <SectionHeader id="questions-title" label="Questions" title={`Questions about switching from ${c.name}.`} />
            <dl className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {c.faq.map((f) => {
                const qa = (
                  <div key={f.q}>
                    <dt className="mk-h4">{f.q}</dt>
                    <dd className="mk-body mt-2">{f.a}</dd>
                  </div>
                );
                return f.pricing ? <NativeHidden key={f.q}>{qa}</NativeHidden> : qa;
              })}
            </dl>
          </Section>

          {/* 6. The other comparisons: internal links keep these pages crawlable. */}
          <Section id="more" tone="paper-2" labelledBy="more-title">
            <SectionHeader id="more-title" label="More comparisons" title="Comparing other apps?" />
            <ul className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              <li><TextLink href="/compare">SwiftCard vs Linktree, Popl and Blinq</TextLink></li>
              {ALL_SLUGS.filter((s) => s !== slug).map((s) => (
                <li key={s}><TextLink href={`/compare/${s}`}>{`${COMPETITORS[s].name} alternative`}</TextLink></li>
              ))}
              <li><TextLink href="/business-card-view-tracking">Card view tracking</TextLink></li>
              <li><TextLink href="/link-in-bio-with-analytics">Link in bio with analytics</TextLink></li>
            </ul>
          </Section>

          <ClosingCta
            title="Start with a free card."
            body="Build it in a few minutes, share it today, and keep your old card until you're sure."
            action={{ href: builderHref, label: "Create your free card" }}
          />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
