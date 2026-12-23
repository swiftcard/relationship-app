import { SOFTWARE_APPLICATION_JSONLD, jsonLdScript } from "@/lib/brand";
import type { Metadata } from "next";
import Link from "next/link";
import { TRIAL_DAYS } from "@/lib/plan";
import SiteNav from "@/components/site/SiteNav";
import HomeHero from "@/components/site/HomeHero";
import { FeatureRow, Section, SectionHeader, TextLink } from "@/components/site/paper";
import SiteFooter from "@/components/site/SiteFooter";
import ScrollReveal from "@/components/ScrollReveal";
import HomeHeadingReveal from "@/components/site/HomeHeadingReveal";
import IntegrationLogos from "@/components/site/IntegrationLogos";
import FollowUpDemo from "@/components/site/FollowUpDemo";
import { INTEGRATIONS } from "@/components/site/integration-brands";
import {
  LazyTemplateGallery, LazyLeadCapturePhone, LazyDashboardDemo, LazyDashboardTraffic, LazyContactList,
  LazyTeamsDashboard, LazyHomeCardPhone, LazyScene,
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

// One gradient definition every icon on the page strokes with, so the icons
// carry the same deep-blue → sky fade as the headline.
function IconGradient() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <linearGradient id="hp-ico" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1D3FB8" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#4DA8F5" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Ico({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="url(#hp-ico)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}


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
      <HomeHeadingReveal />
      <SiteNav />
      <IconGradient />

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
            problem, How it works and the five pain sections. Teams and the
            closing panel after it are restyled in the next step. */}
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
        </div>

        {/* ═══════════════ TEAMS ═══════════════ */}
        <section id="teams" className="relative py-24 sm:py-28 overflow-hidden">
          <div className="relative max-w-7xl mx-auto px-5 sm:px-6">
            <div className="max-w-2xl" data-hp-head>
              <span className="hp-kicker">Teams &amp; Offices</span>
              <h2 className="rd-h2 text-[clamp(2.1rem,4.4vw,3.4rem)] text-slate-900 mt-4">
                One brand. <span className="hp-fill">Everyone on it.</span>
              </h2>
              <p className="hp-lede mt-4">
                Locked branding, shared templates and one place to manage seats. Every rep looks sharp and every lead is accounted for.
              </p>
            </div>
            <div className="mt-12 grid sm:grid-cols-3 gap-4" id="leads">
              {[
                // Owner, 2026-09-17: branding now reaches Swift Links pages too
                // (Branding → Links: company bio, Instagram, pinned links, look).
                { t: "Uniform branding", d: "Lock logo, colors, fonts and template so every card is on brand, and set the bio, Instagram and pinned links on every Swift Links page.", icon: "M4 7.5A2.5 2.5 0 016.5 5h11A2.5 2.5 0 0120 7.5v9a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 16.5v-9zM8 10h8M8 14h5" },
                { t: "Lead capture, built in", d: "Every card and page captures contacts straight to your CRM.", icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 20a8 8 0 0116 0M18 8h4M20 6v4" },
                { t: "Seats & roles", d: "Add or remove people in seconds. One bill, full control.", icon: "M9 11a3 3 0 100-6 3 3 0 000 6zM3 19a6 6 0 0112 0M17 10a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM15.5 13.5A5 5 0 0121 18" },
              ].map((f, i) => (
                <div key={f.t} className="hp-card" data-reveal style={{ transitionDelay: `${i * 90}ms` }}>
                  <span className="hp-feat-ico"><Ico d={f.icon} /></span>
                  <p className="text-slate-900 font-semibold text-[1.0625rem] mt-4">{f.t}</p>
                  <p className="text-slate-500 text-[0.875rem] mt-1.5 leading-relaxed">{f.d}</p>
                </div>
              ))}
            </div>
            <div className="mt-8" data-reveal="fade">
              <LazyTeamsDashboard />
            </div>
            {/* A small team that's ready gets the self-serve path; a bigger or
                unsure buyer gets a way to ask first. */}
            <div className="mt-8 flex flex-wrap items-center gap-3" data-reveal>
              <Link href="/products/teams" className="rd-btn rd-btn-primary">Explore Office</Link>
              <Link href="/contact?topic=office" className="rd-btn rd-btn-ghost-l">Talk to us about your team</Link>
            </div>
          </div>
        </section>

        {/* ═══════════════ FINAL CTA ═══════════════ */}
        <section className="relative px-4 sm:px-6 pb-20 sm:pb-28">
          <div className="hp-final max-w-7xl mx-auto px-6 sm:px-14 py-16 sm:py-24" data-reveal="scale">
            <div className="hp-final-rings hidden md:block" aria-hidden="true"><span /><span /><span /><span /></div>
            {/* A real SwiftCard, rising out of the panel. */}
            <div className="hp-final-phone hidden lg:block"><LazyHomeCardPhone media="(min-width: 1024px)" /></div>
            {/* lg: the text column stops 22rem short of the panel's right edge,
                where the absolute phone sits. Without the cap, at 1024-1200px
                the 42rem column ran under the phone — the headline and
                "cancel anytime" printed across the card. From ~1190px the full
                42rem fits, so wide screens are unchanged. */}
            <div className="relative max-w-2xl lg:max-w-[min(42rem,calc(100%_-_22rem))]">
              <h2 className="rd-display text-white text-[clamp(2.4rem,5.5vw,4.4rem)]">
                Be the one they remember.
              </h2>
              <p className="text-white/85 text-[1.15rem] mt-5 max-w-[480px]">
                Your free SwiftCard takes 60 seconds. Share it today.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link href="/cards/new" className="hp-btn-white">Create your free card <span aria-hidden="true">→</span></Link>
                {/* TRIAL_DAYS so this line can never drift from what checkout
                    actually grants. Web only (NativeHidden): the iOS shell must
                    not advertise purchases (App Review 3.1.1). */}
                <NativeHidden>
                  <p className="text-white/85 text-[0.9375rem]">
                    <span className="font-bold text-white">Pro starts with {TRIAL_DAYS} days free</span> · cancel anytime
                  </p>
                </NativeHidden>
              </div>
            </div>
            {/* Phones and tablets: the same real card, rising out of the bottom of the panel.
                pt-6: the tilt lifts the phone's top-right corner above its own
                box, and overflow-hidden (which crops the bottom into the panel
                edge) sliced that corner off (owner, 2026-09-30). The height grows
                by the same 24px and mt-10 became mt-4, so the gap above and
                the bottom crop are both unchanged. */}
            <div className="lg:hidden relative mt-4 -mb-16 sm:-mb-24 h-[344px] pt-6 overflow-hidden flex justify-center">
              <div className="rotate-[-3deg] origin-top"><LazyHomeCardPhone width={250} media="(max-width: 1023.98px)" /></div>
            </div>
          </div>
        </section>
      </main>
      </QrAsImages>

      <SiteFooter />
    </>
  );
}
