import { SOFTWARE_APPLICATION_JSONLD, jsonLdScript } from "@/lib/brand";
import type { Metadata } from "next";
import Link from "next/link";
import { PLAN_PRICES, TRIAL_DAYS } from "@/lib/plan";
import { formatUsd } from "@/lib/currency";
import SiteNav from "@/components/site/SiteNav";
import HomeHero from "@/components/site/HomeHero";
import { ButtonLink, ClosingCta, FeatureRow, Section, SectionHeader, Specifics, TextLink } from "@/components/site/paper";
import { FOR_PAGES } from "@/components/site/for-pages";
import SiteFooter from "@/components/site/SiteFooter";
import ScrollReveal from "@/components/ScrollReveal";
import IntegrationLogos from "@/components/site/IntegrationLogos";
import FollowUpDemo from "@/components/site/FollowUpDemo";
import { INTEGRATIONS } from "@/components/site/integration-brands";
import {
  LazyTemplateGallery, LazyLeadCapturePhone, LazyDashboardDemo, LazyDashboardTraffic, LazyContactList, LazyScene,
} from "@/components/site/HomeLazy";
import NativeHidden from "@/components/NativeHidden";
import NativeHomeGate from "@/components/NativeHomeGate";
import GuestFlowReset from "@/components/GuestFlowReset";
import BadgeCloseButton from "@/components/BadgeCloseButton";
import { QrAsImages } from "@/components/card-templates/qr-render-mode";
import "./home.css";

export const metadata: Metadata = {
  title: "SwiftCard: The digital business card that shares everything",
  // Under 155 characters — the previous 164-char line was cut mid-word in results.
  description:
    "One tap and you're in their phone. Digital business card, link-in-bio page, email signature, Apple Wallet, analytics and automatic follow-up. Free to start.",
  alternates: { canonical: "/" },
};

// The problem, in three short lines (plan D.3 §2). Each is answered further
// down the page by a real feature; none is a statistic.
const PROBLEMS = [
  "Paper cards end up in cupholders.",
  "Their number never comes back.",
  "The follow-up waits until Thursday.",
];

// How it works (plan D.3 §3): three steps, each over a real scene.
const STEPS = [
  { scene: "share", t: "Share your card.", d: "They scan your QR code, tap your NFC card or open your link. There's no app to download." },
  { scene: "save", t: "They save you and send theirs.", d: "One tap on Save Contact puts you in their phone. The same page asks for their details, so you get theirs too." },
  { scene: "lead", t: "SwiftCard follows up.", d: "You're told the moment they share. Switch on a follow-up and the emails go out for you." },
] as const;

// Teams (plan D.3 §7): Office's real features, from plan-content's list.
const TEAM_SPECIFICS = [
  { title: "Set it once", body: "Your logo, company details and card design, locked so every teammate's card stays on brand." },
  { title: "Every contact, kept", body: "Everything your team collects lands in one list you can export, and stays when someone leaves." },
  { title: "Seats as you grow", body: "Invite teammates by email. Add a seat anytime and pay only for the rest of the billing period." },
];

// The CRMs a Pro account sends contacts to, from the one list the logo band and
// /products/integrations also read (the spreadsheet is said separately).
const CRM_NAMES = INTEGRATIONS.map((i) => i.name).filter((n) => !/csv/i.test(n));
const CRM_LIST = `${CRM_NAMES.slice(0, -1).join(", ")} or ${CRM_NAMES[CRM_NAMES.length - 1]}`;

export default function Home() {
  // LinkedIn photo-import is offered in the card builder's "Suggest my photo"
  // (inside the template gallery) only when the OAuth app is configured
  // server-side — otherwise the Connect button would route into a dead end.
  // Read here (server component). The Swift Links and Signature builders
  // moved to their product pages in the 2026-12 redesign, which read it too.
  const linkedinEnabled = !!(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET);
  return (
    <>
      {/* The product node for search — Organization/WebSite are site-wide in
          the root layout; SoftwareApplication belongs only on the homepage. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(SOFTWARE_APPLICATION_JSONLD) }} />
      {/* The native shell never shows the marketing homepage — it redirects to
          the product. Normally handled before paint by sc-boot in the root
          layout; this is the fallback. Renders nothing. */}
      <NativeHomeGate />
      {/* Arriving Home as a guest abandons any half-built card/preview — see
          GuestFlowReset. Renders nothing. */}
      <GuestFlowReset />
      <BadgeCloseButton />
      <ScrollReveal />
      <SiteNav />

      {/* `.hp` scopes every homepage-only style in home.css.
          QrAsImages: every card on this page is a picture of the product, so
          its QR is a cached <img> rather than inline path data (the homepage
          HTML was 2.4 MB, 1.9 MB of it QR codes — SEO audit 2026-10-14).
          HomeLazy: the heavy replicas below the fold are built in the browser
          as they come into view, code and markup both (components/Deferred +
          dynamic imports); the words around them stay server-rendered. */}
      <QrAsImages>
      <main className="hp overflow-clip">
        {/* ═══════════════ THE 2026-12 REDESIGN ═══════════════
            Plain paper (app/marketing.css, the `.mk` scope): the hero, the
            problem, How it works, the five pain sections, the price (web
            only), Built for, Teams and the close. */}
        <div className="mk">
          <HomeHero />

          <Section id="problem" tone="paper-2" labelledBy="problem-title">
            <SectionHeader id="problem-title" label="The problem" title="The handshake is the easy part." />
            <ul className="mt-10 grid gap-6 md:grid-cols-3 md:gap-10">
              {PROBLEMS.map((p) => (
                <li key={p} className="border-t border-[var(--mk-line-strong)] pt-5">
                  <p className="mk-h3">{p}</p>
                </li>
              ))}
            </ul>
          </Section>

          {/* ═══════════════ HOW IT WORKS ═══════════════
              The three real scenes, still; each stage has a fixed height, so
              the scene is built as it nears the screen (HomeLazy). */}
          <Section id="how-it-works" labelledBy="how-title">
            <SectionHeader id="how-title" label="How it works" title="From hello to follow-up." />
            {/* Three across from 1024. Each scene is drawn for a ~300px stage,
                so on a tablet a step is a row (scene, then its words) rather
                than a third of the width, which clipped the first phone. */}
            <ol className="mt-10 grid list-none gap-12 p-0 md:gap-10 lg:grid-cols-3 lg:gap-6">
              {STEPS.map((s, i) => (
                <li key={s.scene} className="md:grid md:grid-cols-[340px_minmax(0,1fr)] md:items-center md:gap-10 lg:block">
                  <div className="relative h-[272px] overflow-hidden rounded-[20px] border border-[var(--mk-line)] bg-[var(--mk-paper-2)]" aria-hidden="true">
                    <LazyScene scene={s.scene} />
                  </div>
                  <div className="mt-6 md:mt-0 lg:mt-6">
                    <p className="mk-label">Step {i + 1}</p>
                    <h3 className="mk-h4 mt-1">{s.t}</h3>
                    <p className="mk-body mt-2">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Section>

          {/* ═══════════════ THE FIVE PAINS ═══════════════
              Plan C 1-5: the pain as the headline, two lines on what answers
              it (each claim checked against the product and its plan), the
              real screen, and the product page that explains it. Sample data
              is labelled as such. */}

          {/* 1. Paper cards get lost. The template gallery is the live
              component and holds the homepage card builder (LinkedIn returns
              to it at /?builder=card), so it stays whole; the AI Designer is
              now one line pointing at /templates, where it is shown in full. */}
          <Section id="your-card" tone="paper-2" labelledBy="your-card-title">
            <SectionHeader
              id="your-card-title"
              label="Your card"
              title="They'll still have your number next month."
              lede="Paper cards get lost. One tap on Save Contact puts your photo, number and email in their phone, with no app needed. Share it by QR code, link, NFC card, Apple Wallet or your email signature."
            />
            <p className="mt-6"><TextLink href="/products/digital-cards">How digital cards work</TextLink></p>
            <div className="mt-12">
              <LazyTemplateGallery linkedinEnabled={linkedinEnabled} />
            </div>
            <div className="mt-12 border-t border-[var(--mk-line-strong)] pt-8 md:grid md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] md:items-baseline md:gap-8">
              <h3 className="mk-h4">Or let AI design it.</h3>
              <p className="mk-body mt-2 md:mt-0">On Pro, give it your headshot, logo and colors and it designs your card, or show it a card you like and it copies the design with your details.</p>
              <p className="mt-4 md:mt-0"><TextLink href="/templates">See the AI Card Designer</TextLink></p>
            </div>
          </Section>

          {/* 2. You give your details but never get theirs. */}
          <Section id="their-details" labelledBy="their-details-title">
            <FeatureRow
              id="their-details-title"
              label="Their details"
              title="Get their number back, not just give yours."
              body="Your card and Swift Links page ask for their details on the same visit, and anyone who has shared on SwiftCard before can send theirs in one tap. Handed a paper card instead? On Pro, scan it and AI types the contact in."
              link={{ href: "/products/lead-capture", label: "How lead capture works" }}
              visual={
                <figure className="m-0 flex flex-col items-center">
                  <LazyLeadCapturePhone />
                  <figcaption className="mk-sample mt-4">Sample card</figcaption>
                </figure>
              }
            />
          </Section>

          {/* 3. The follow-up never happens. Email on every plan; texts, AI
              wording and stop-on-reply are Pro, and only a TEXT reply pauses
              the rest (lib/pause-on-reply: SwiftCard never sees an email
              reply, which lands in the owner's own mailbox). */}
          <Section id="follow-up" tone="paper-2" labelledBy="follow-up-title">
            <FeatureRow
              id="follow-up-title"
              label="Follow-up"
              title={<>Your <span className="whitespace-nowrap">follow-up</span> goes out while you&apos;re on the next job.</>}
              body="Switch on follow-up emails for any contact and they go out on the schedule you pick, on every plan. On Pro, texts go out too, AI writes each message, and when they text back, the rest pause."
              link={{ href: "/products/lead-capture", label: "How follow-up works" }}
              reverse
              visual={
                <figure className="m-0 flex flex-col items-center">
                  <FollowUpDemo />
                  <figcaption className="mk-sample mt-4">Sample contact</figcaption>
                </figure>
              }
            />
          </Section>

          {/* 4. Who's interested. The whole dashboard from a tablet up; a
              phone gets its Traffic box alone, at full size. Names in alerts
              and the cities list are Pro (plan-content). */}
          <Section id="views" labelledBy="views-title">
            <SectionHeader
              id="views-title"
              label="Views"
              title="Know when they open your card again."
              lede="See every view of your card and Swift Links page, and every link they tap. On Pro, when someone you've saved opens your card again, the alert names them, and you see which cities your views come from."
            />
            <p className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
              <TextLink href="/products/analytics">How analytics work</TextLink>
              <TextLink href="/preview" prefetch={false}>Try the live demo</TextLink>
            </p>
            <figure className="m-0 mt-12">
              <div className="hidden md:block"><LazyDashboardDemo /></div>
              <div className="md:hidden"><LazyDashboardTraffic /></div>
              <figcaption className="mk-sample mt-4">Sample data</figcaption>
            </figure>
          </Section>

          {/* 5. Contacts in five places. CRM sync and the spreadsheet are Pro;
              the CRM names come from the one list (integration-brands). */}
          <Section id="contacts" tone="paper-2" labelledBy="contacts-title">
            <FeatureRow
              id="contacts-title"
              label="Contacts"
              title="Everyone you met, in one list."
              body={`Every contact lands in one list, with your notes and where you met. At an event, tag the day's contacts with its name. On Pro, send them to ${CRM_LIST}, or download a spreadsheet.`}
              link={{ href: "/products/integrations", label: "See the integrations" }}
              visual={
                <figure className="m-0 mx-auto w-full max-w-[420px]">
                  <div inert aria-hidden="true"><LazyContactList /></div>
                  <figcaption className="mk-sample mt-4">Sample contacts</figcaption>
                </figure>
              }
            />
            <div className="mt-14"><IntegrationLogos /></div>
          </Section>

          {/* ═══════════════ PRICE (plan D.3 §5) ═══════════════
              Web only: the iOS shell never shows a price or a way to pricing
              (App Review 3.1.1; tests/native-suppression). Read from plan.ts
              at render time, never typed. Follow-up EMAILS are on every plan,
              so the line names what Pro adds rather than "follow-up for $X". */}
          <NativeHidden>
            {/* One column, like every other section: with the trial line and
                the link in a column of their own at the far right, they read
                as stranded on a wide screen (review pass, 2026-12-23). */}
            <Section id="price" labelledBy="price-title">
              <SectionHeader
                id="price-title"
                label="Price"
                title={<>Free to start. Pro is {formatUsd(PLAN_PRICES.PRO_MONTHLY_CENTS)} a month.</>}
                lede={`Free gives you your card, Swift Links, your email signature, contacts with notes and follow-up emails. Pro adds follow-up texts, AI-written messages, more cards and contacts, and sends contacts to your CRM. Pro starts with ${TRIAL_DAYS} days free, and you can cancel anytime.`}
              />
              <p className="mt-6"><TextLink href="/pricing">See pricing</TextLink></p>
            </Section>
          </NativeHidden>

          {/* ═══════════════ BUILT FOR (plan D.3 §6) ═══════════════
              No reviews, scores or logos until the owner gives real ones
              (owner, 2026-12): only the /for pages, from the one list the
              footer also reads. */}
          <Section id="built-for" tone="paper-2" labelledBy="built-for-title">
            <SectionHeader id="built-for-title" label="Built for" title="People who meet people for a living." lede="See how it works in your line of work." />
            <ul className="mt-8 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3 lg:grid-cols-4">
              {FOR_PAGES.map((f) => (
                <li key={f.href}>
                  <Link href={f.href} prefetch={false} className="mk-chip">
                    {f.label}<span aria-hidden="true" className="mk-chip-arrow">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>

          {/* ═══════════════ TEAMS (plan D.3 §7) ═══════════════
              Office's real features (plan-content); the Teams dashboard is on
              /products/teams. "Book a demo" is the plain link the pricing
              page's button is, so it works before hydration. */}
          <Section id="teams" labelledBy="teams-title">
            <SectionHeader
              id="teams-title"
              label="Teams"
              // A line per sentence from sm up: wrapped by width, it broke
              // after "Every" (review pass, 2026-12-23).
              title={<><span className="sm:block">Every card on brand.</span> <span className="sm:block">Every contact in one place.</span></>}
              lede="Office puts your whole team on SwiftCard, with everything in Pro for each person."
            />
            <Specifics className="mt-10" items={TEAM_SPECIFICS} />
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <ButtonLink href="/products/teams">Explore Office</ButtonLink>
              <ButtonLink href="/demo" variant="secondary" prefetch={false}>Book a demo</ButtonLink>
            </div>
          </Section>

          {/* ═══════════════ CLOSING ═══════════════ */}
          <ClosingCta
            title="Be the one they remember."
            body="Make your free card, then share it by link or QR code as soon as you save it."
            action={{ href: "/cards/new", label: "Create your free card" }}
            className="border-t border-[var(--mk-line)]"
          />
        </div>
      </main>
      </QrAsImages>

      <SiteFooter />
    </>
  );
}
