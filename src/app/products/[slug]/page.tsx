import type { Metadata } from "next";
import type { ReactNode } from "react";
import { marketingShare } from "@/lib/share-meta";
import "@/app/home.css";
import { notFound } from "next/navigation";
import SiteNav from "@/components/site/SiteNav";
import SiteFooter from "@/components/site/SiteFooter";
import ScrollReveal from "@/components/ScrollReveal";
import { ButtonLink, ClosingCta, Section, SectionHeader, Specifics, TextLink } from "@/components/site/paper";
// One chunk per demo, so a product page downloads only the one it shows
// (components/site/ProductDemos).
import {
  ProductLeadCapturePhone as LeadCapturePhone, ProductSignatureDemo as SignatureDemo,
  ProductDashboardDemo as DashboardDemo, ProductDashboardTraffic as DashboardTraffic,
  ProductTemplateGallery as TemplateGallery,
  ProductSwiftLinksPhone as SwiftLinksPhone, ProductShareWaysPhones as ShareWaysPhones,
  ProductWatchShareImage as WatchShareImage, ProductTeamsDashboard as TeamsDashboard,
  ProductSwiftLinkMiniBuilder as SwiftLinkMiniBuilder, ProductSignatureMiniBuilder as SignatureMiniBuilder,
} from "@/components/site/ProductDemos";
import { INTEGRATIONS, integrationNames } from "@/components/site/integration-brands";
import WideDemo from "@/components/site/WideDemo";
import NativeHidden from "@/components/NativeHidden";
import NativeFeatureNote from "@/components/NativeFeatureNote";
import { PLAN_LIMITS } from "@/lib/plan";
import { META } from "@/lib/template-style-presets";

// ── The product pages, one template (2026-12 redesign, plan D.3) ─────────────
//
// Every product page is the same six parts, on plain paper:
//   1. the problem it solves, as the headline, and what it does under it;
//   2. the real product, large enough to read (labelled when its data is made up);
//   3. three specifics;
//   4. how it connects to the rest of SwiftCard;
//   5. questions, each answer restating something already true and written
//      down (the knowledge base, /faq, the plan list), never a new promise;
//   6. one closing line written for that page, and one button.
// No prices anywhere on these pages: they also open inside the iOS app, which
// may not sell (App Store 3.1.1). Saying a feature is on Pro is allowed; the
// one route to /pricing is hidden there (NativeHidden).

// The Teams page's own way into Office: the card builder with Office already
// picked (plan/interval/seats ride through sign-up to "Complete your Office
// subscription", exactly like /pricing's "Get Office"). Before, its only
// buttons were "Create your free card" and "See pricing", so a team buyer
// went through a Free-framed builder and a plan chooser to get here.
// NativeHidden wherever it renders — the app never sells (App Store 3.1.1).
const GET_OFFICE_HREF = `/cards/new?plan=office&interval=monthly&seats=${PLAN_LIMITS.OFFICE_MIN_SEATS}`;

const TEMPLATES = Object.keys(META).length;
const FREE_CARDS = PLAN_LIMITS.FREE_CARD_LIMIT;
// The CRMs a Pro account sends contacts to, from the one list the homepage and
// the integrations page read (the spreadsheet is named separately).
const CRM_NAMES = INTEGRATIONS.map((i) => i.name).filter((n) => !/csv|zapier/i.test(n));
const CRM_LIST = `${CRM_NAMES.slice(0, -1).join(", ")} or ${CRM_NAMES[CRM_NAMES.length - 1]}`;

type Item = { title: ReactNode; body: ReactNode };
type Product = {
  /** The product's name, over the headline, and the nav/OG name. */
  label: string;
  /** The problem it solves, as a plain headline (the page's h1). */
  title: ReactNode;
  // The <title> for search (keyword first, under ~50 chars so " | SwiftCard"
  // fits in 60). label stays the short nav/OG name; the two diverge on
  // purpose — "Apple Wallet — SwiftCard" told Google nothing about business cards.
  metaTitle: string;
  metaDesc: string;
  /** What it does, under the headline. */
  lede: string;
  /** The real product. */
  demo: ReactNode;
  /** Wide demos sit under the words; narrow ones (a phone) beside them on a desktop. */
  wide?: boolean;
  /** The hero and closing button (defaults to "Create your free card"). */
  ctaLabel?: string;
  specifics: { title: string; items: Item[] };
  connects: { title: string; items: Item[] };
  faq: { title: string; items: { q: string; a: string }[] };
  close: { title: string; body: string };
};

/** A link to another product page, as a connects heading. */
function To({ href, children }: { href: string; children: ReactNode }) {
  return <TextLink href={href}>{children}</TextLink>;
}

/** The demo, with what is made up on it said underneath. */
function Shown({ sample, children, className }: { sample?: string; children: ReactNode; className?: string }) {
  return (
    <figure className={`m-0 flex min-w-0 flex-col items-center ${className ?? ""}`}>
      {children}
      {sample && <figcaption className="mk-sample mt-4">{sample}</figcaption>}
    </figure>
  );
}

const PRODUCTS: Record<string, Product> = {
  "digital-cards": {
    label: "Digital Cards",
    title: "Your card should end up in their phone, not their cupholder.",
    metaTitle: "Digital Business Card: Share by Tap, QR or Link",
    metaDesc: "Build a digital business card people actually keep. Share by NFC tap, QR code, link or Apple Wallet; they save you in one tap with no app. Free to start.",
    lede: "Pick a design, add your photo and logo, and share it by QR code, link, NFC tap or Apple Wallet. They tap Save Contact and your name, number, email and photo go straight into their phone, with no app.",
    demo: <TemplateGallery />,
    wide: true,
    specifics: {
      title: "What every card comes with.",
      items: [
        { title: `${TEMPLATES} designs, on every plan`, body: "Photo first, logo first, classic, bold or minimal, each with your own photo and logo. On Pro, your own colors and premium finishes too." },
        { title: "Save Contact, built in", body: "One tap puts your name, number, email and photo in their contacts, on iPhone or Android." },
        { title: "A card for each side of you", body: `Free includes ${FREE_CARDS} card. Pro has unlimited cards: work, personal, a second business, each with its own link, design, contacts and views.` },
      ],
    },
    connects: {
      title: "One card, shared every way.",
      items: [
        { title: <To href="/products/swiftlinks">Swift Links</To>, body: "Every card comes with a Swift Links page for your bio, made from the same details." },
        { title: <To href="/products/lead-capture">Lead Capture</To>, body: "Under Save Contact, they can send you their details back on the same visit." },
        { title: <To href="/products/wallet">Ways to share</To>, body: "Add it to Apple Wallet, write it to an NFC card, or show a QR code that works with no signal." },
      ],
    },
    faq: {
      title: "Questions about digital cards.",
      items: [
        { q: "Does the person I meet need an app?", a: "No. Your card opens in their phone's browser, on iPhone or Android. They tap Save Contact and you're in their phone." },
        { q: "Do I need to buy an NFC card?", a: "No. QR, link and Apple Wallet need nothing extra. For tap-to-share, SwiftCard writes your card link to any blank NFC tag or card, which costs a few dollars online. There is no SwiftCard hardware to buy." },
        { q: "Can I change my card after I've shared it?", a: "Yes. Your card is a live link, so every edit shows the next time anyone opens it. QR codes, NFC tags, your Apple Wallet pass and your email signature keep working because they point at the link." },
        { q: "Can I have more than one card?", a: `Yes. Free includes ${FREE_CARDS} card, and Pro has unlimited cards. Each has its own link, design, contacts and views, and you switch between them in My Cards on the dashboard.` },
      ],
    },
    close: { title: "Make the card they keep.", body: "Pick a design and share it today. It's free to start." },
  },

  swiftlinks: {
    label: "Swift Links",
    title: "One link in your bio that reports back.",
    metaTitle: "Link in Bio With Analytics & Lead Capture",
    metaDesc: "Swift Links is a link-in-bio page that reports back: view counts, traffic sources, and a Connect button that saves visitors as contacts. Free to start.",
    lede: "Your photo, bio, socials, booking link and videos on one page for your Instagram or TikTok bio. It counts every visit and every tap, and a Connect button lets visitors save your contact and send you theirs.",
    // No side padding below sm: the phone caps itself at calc(100vw - 40px).
    demo: <Shown sample="Sample page"><SwiftLinksPhone /></Shown>,
    // Product-correct CTA — still lands on /cards/new (the SwiftLink lives on
    // the same card record; the builder covers it), only the label changes.
    ctaLabel: "Create your free Swift Links page",
    specifics: {
      title: "Built for the link in your bio.",
      items: [
        { title: "A look in one tap", body: "Pick a Look and the whole page follows. Photo match takes its colors from your photo. Free has Photo match, a light and a dark look; gradients, glass and the rest are on Pro." },
        { title: "Links, headers and video", body: `Buttons and section headers that break a long page into chapters, in any order. Free includes ${PLAN_LIMITS.FREE_MAX_LINKS} extra links; Pro has unlimited links and big featured links with photo or video previews.` },
        { title: "Visitors become contacts", body: "A Connect button on the page lets visitors save your contact and send you their details, which land in your contacts." },
      ],
    },
    connects: {
      title: "It's part of your card.",
      items: [
        { title: <To href="/products/digital-cards">Digital Cards</To>, body: "Every card comes with its own Swift Links page, made from the same details." },
        { title: <To href="/products/analytics">Dashboard & Analytics</To>, body: "Swift Links views and link taps sit beside your card's in the Traffic box." },
        { title: <To href="/products/lead-capture">Lead Capture</To>, body: "People who connect on the page land in your contacts like anyone else, and your follow-up can start." },
      ],
    },
    faq: {
      title: "Questions about Swift Links.",
      items: [
        { q: "Is Swift Links free?", a: `Yes. Every card comes with a Swift Links page on the free plan, with your socials and ${PLAN_LIMITS.FREE_MAX_LINKS} extra links. Pro adds every look, unlimited links and big featured links with video previews.` },
        { q: "Where is my Swift Links page?", a: "At swiftcard.me/links/ followed by your card's address. That is the link to put in your Instagram or TikTok bio." },
        { q: "Can I see who visits?", a: "You see every view, where it came from and every link they tapped. On Pro, a visit from someone who has shared their details with you shows their name." },
      ],
    },
    close: { title: "Give your bio a page that reports back.", body: "Build it from your card in a few minutes. It's free to start." },
  },

  "email-signatures": {
    label: "Swift Signature",
    title: "You send emails all day. Each one could carry your card.",
    metaTitle: "Digital Business Card Email Signature",
    metaDesc: "Turn your SwiftCard into a live email signature for Gmail, Outlook and Apple Mail. Every email carries your card and a save-contact button. Free to start.",
    lede: "Swift Signature turns your card into an email signature for Gmail, Outlook, Apple Mail and the rest. Copy it once, paste it into your email settings, and every message ends with your card, one tap from saving your contact.",
    demo: <Shown sample="Sample signature" className="w-full"><SignatureDemo /></Shown>,
    wide: true,
    ctaLabel: "Create your free Swift Signature",
    specifics: {
      title: "Set it up once.",
      items: [
        { title: "Copy once, paste anywhere", body: "Works in Gmail, Outlook, Apple Mail and any other email app that takes an HTML signature." },
        { title: "Easy to keep current", body: "Change your title or number and SwiftCard tells you. Copy it again, and every email from then on has the new card." },
        { title: "Clickable, not decorative", body: "One tap opens your card, where they can save your contact, reach you, or send you their details." },
      ],
    },
    connects: {
      title: "It's your card, in every email.",
      items: [
        { title: <To href="/products/digital-cards">Digital Cards</To>, body: "The signature is drawn from your card: the same design, photo, logo and colors." },
        { title: <To href="/products/lead-capture">Lead Capture</To>, body: "Anyone who opens your card from an email can share their details back." },
        { title: <To href="/products/analytics">Dashboard & Analytics</To>, body: "Opens from your emails count in your card's views like any other." },
      ],
    },
    faq: {
      title: "Questions about Swift Signature.",
      items: [
        { q: "Where do I find it?", a: "Open the Links tab and tap Swift Signature in the switch at the top. Tap Copy signature, then paste it into your email app's signature settings and save." },
        { q: "What happens when I change my card?", a: "SwiftCard reminds you to copy it again. A signature you've already pasted catches up on its own once your email app refreshes the picture, usually within a day." },
        { q: "Is it on the free plan?", a: "Yes, on every plan. On Free a small SwiftCard note sits at the bottom of your emails; Pro takes it off." },
      ],
    },
    close: { title: "Make every email carry your card.", body: "Copy it once and every message you send does the work. It's free to start." },
  },

  "lead-capture": {
    label: "Lead Capture",
    title: "You gave them your number. Did you get theirs?",
    metaTitle: "Business Card Lead Capture & Auto Follow-Up",
    metaDesc: "A digital business card with lead capture: visitors share their name, phone and email back, and SwiftCard sends the follow-up for you. Free to start.",
    lede: "When someone opens your card, they can send you their name, number and email right back. They land in your contacts with which card they opened and how they reached it, and your follow-up can start on its own.",
    // Opens on the "Share your info" form, the part this page is about (as on
    // the homepage). The phone's own caption is white, for a dark page; on
    // paper the figure labels it instead.
    demo: <Shown sample="What they see when they open your card. Sample card."><LeadCapturePhone caption={false} startAt="share" /></Shown>,
    // Every claim below is enforced in code — the texting ones especially.
    // Registered sender: A2P 10DLC campaign COJQ2MB, approved 2026-08-13.
    // Consent gate: the sms-ok tag — set ONLY by the owner switching a text
    // follow-up on for that contact; reminders/route.ts refuses to text
    // without it. Inbound: api/twilio/inbound logs replies to lead_messages.
    // Sequences: EMAIL steps send on every plan; reminders/route.ts holds back
    // only TEXT steps for Free — hence "texts on Pro". Only texts keep to the
    // 8am to 9pm window (knowledge base, when-follow-ups-send): the old line
    // here said emails did too, and they don't.
    specifics: {
      title: "From a hello to a contact.",
      items: [
        { title: "Both ways, one visit", body: "They save you and you get them: the whole exchange happens on your card." },
        { title: "The context, kept", body: "Every contact is tagged with the card they opened and how they reached it: QR code, NFC tap, link or your bio." },
        { title: "Follow-up that runs itself", body: "Switch on follow-up emails for any contact and they go out on the schedule you pick, on every plan. On Pro, texts go out too and AI writes each message." },
      ],
    },
    connects: {
      title: "Where the contact goes next.",
      items: [
        { title: <To href="/products/analytics">Dashboard & Analytics</To>, body: "One thread per person: your notes, every view, and the emails and texts you've exchanged. Call, text or email them from your contacts list." },
        { title: <To href="/products/integrations">Integrations</To>, body: `On Pro, send each contact to ${CRM_LIST}, or download them all as a spreadsheet.` },
        { title: <To href="/products/swiftlinks">Swift Links</To>, body: "Your bio page asks for their details too, with its Connect button." },
      ],
    },
    faq: {
      title: "Questions about lead capture.",
      items: [
        { q: "Do they need an app to share their details?", a: "No. The form is on your card, in their phone's browser. You get a notification the moment someone fills it in." },
        { q: "Who gets text follow-ups?", a: "Only contacts you've switched texts on for, which confirms they agreed to hear from you. Texts go to US and Canadian numbers from a carrier-registered sender, only in daytime hours, and STOP is honored straight away. Texts are on Pro." },
        { q: "What happens when they reply?", a: "A text reply lands in that contact's conversation, next to the views and notes, and on Pro the rest of their follow-up pauses. A reply to an email goes to your own inbox." },
        { q: "Can I add someone who didn't fill in the form?", a: "Yes. Add a contact by hand, or on Pro, scan their paper business card and AI types it in for you." },
      ],
    },
    close: { title: "Get their details back, every time.", body: "Your card asks for them on every visit. It's free to start." },
  },

  analytics: {
    label: "Dashboard & Analytics",
    title: "See every time someone opens your card.",
    metaTitle: "See Who Viewed Your Business Card: Analytics",
    metaDesc: "Know the moment your card is viewed, where the view came from (QR, NFC, link or bio page), repeat visits and viewer cities, in one place. Free to start.",
    lede: "Card and Swift Links views by day, week and month, where each one came from, and every link they tapped. Everyone you've met sits in one list with their history. On Pro, you see which cities your views come from, and when someone you've saved opens your card again, the alert names them.",
    // The whole dashboard from a tablet up; a phone gets its Traffic box alone,
    // at full size, instead of the dashboard shrunk unreadable (plan D.4).
    // minWidth 720 is where the mock stops clipping; max-w-[900px] keeps it at
    // its natural width on a desktop.
    demo: (
      <Shown sample="Sample data" className="w-full">
        <div className="hidden w-full max-w-[900px] md:block"><WideDemo minWidth={720}><DashboardDemo /></WideDemo></div>
        <div className="w-full md:hidden"><DashboardTraffic /></div>
      </Shown>
    ),
    wide: true,
    specifics: {
      title: "What the dashboard shows.",
      items: [
        { title: "Views over time", body: "SwiftCard and Swift Links views by day, week and month, unique viewers and repeat views, and the links they tapped." },
        { title: "Where each view came from", body: "QR code, NFC tap, link or your bio page, so you can see which way of sharing is working." },
        { title: "One thread per person", body: "Notes, every view, and the emails and texts you've exchanged, in the order they happened." },
      ],
    },
    connects: {
      title: "Everything you share reports here.",
      items: [
        { title: <To href="/products/lead-capture">Lead Capture</To>, body: "Everyone who shares their details lands in the same list, and their follow-up runs from it." },
        { title: <To href="/products/integrations">Integrations</To>, body: "On Pro, send contacts on to your CRM or download a spreadsheet." },
        { title: <To href="/products/teams">Teams & Offices</To>, body: "On Office, an admin sees views, contacts and last activity for each person." },
      ],
    },
    faq: {
      title: "Questions about analytics.",
      items: [
        { q: "What counts as a view?", a: "One visit is one view. The same person opening the same page again within 30 minutes counts once; after that, coming back is a repeat view. Your own views of your own card never count." },
        { q: "Will I get a notification?", a: "Yes. You get a notification when your card or Swift Links page is viewed, with the source of the view, and when someone shares their details with you." },
        { q: "Can I try it first?", a: "Yes. The live demo is the real dashboard, filled with sample data, and needs no account." },
      ],
    },
    close: { title: "Know which introductions are paying off.", body: "Share your card and watch what happens next. It's free to start." },
  },

  teams: {
    label: "Teams & Offices",
    title: "When someone leaves, their contacts shouldn't leave with them.",
    metaTitle: "Digital Business Cards for Teams & Offices",
    metaDesc: "Issue digital business cards to your whole team, keep every lead in one CRM, and sync to the tools you use. Shared templates, seats and team analytics.",
    lede: "Office puts your whole team on matching cards. Set the logo, company details and design once, invite people by email, and every contact your team collects lands in one list that stays when someone leaves. Built for brokerages, home-service companies and sales teams.",
    demo: <Shown sample="Sample team" className="w-full"><TeamsDashboard /></Shown>,
    wide: true,
    specifics: {
      title: "Set it once for everyone.",
      items: [
        { title: "Brand it once", body: "Set your logo, company details and design, and lock it. Every card anyone on your team makes, today or a year from now, is on brand." },
        { title: "Everyone gets their own card", body: "Each teammate has their own name, title and photo, plus their own Swift Links page, Swift Signature and contacts." },
        { title: "See everyone at a glance", body: "One place shows every member's views, contacts and last activity, so you can see who's sharing their card and who needs a nudge." },
      ],
    },
    connects: {
      title: "Everything Pro does, for each person.",
      items: [
        { title: <To href="/products/lead-capture">Lead Capture</To>, body: "Contacts from every teammate's card land in the team's Contacts list, with who met them and where." },
        { title: <To href="/products/analytics">Dashboard & Analytics</To>, body: "Each teammate has their own dashboard; the admin sees the whole team's." },
        { title: <To href="/products/email-signatures">Swift Signature</To>, body: "Every teammate's emails carry their on-brand card." },
      ],
    },
    faq: {
      title: "Questions about Office.",
      items: [
        { q: "How do teammates join?", a: "From the Team tab, press Add team member and enter their email. They create their account with Google or an emailed link, with no password to set up, and their card arrives already on brand." },
        { q: "What happens when someone leaves?", a: "Remove them from the Team tab. Their company cards go offline, and the contacts they collected stay with the office." },
        { q: "Can teammates change the design?", a: "Not what you lock. The logo, company details and card design set in Branding are the same on every card; each person adds their own name, title and photo." },
        { q: "Is there a limit on team size?", a: "No. Add people as your team grows and remove them anytime." },
      ],
    },
    close: { title: "Put your whole team on one brand.", body: "Start with your own card, or set up Office for everyone." },
  },

  wallet: {
    label: "Ways to share",
    title: "You'll never run out of cards again.",
    metaTitle: "Apple Wallet Business Card: Tap to Share",
    metaDesc: "Keep your digital business card in Apple Wallet and share from the lock screen. One tap and they have your contact and links, no app needed. Free to start.",
    // The demo shows two phones: Wallet (QR included) and the share sheet, in
    // that order. Downloading the QR and the widget are real and said here.
    lede: "Hand someone your card in a second: from your Apple Wallet pass with the QR right on it, or from your phone's share sheet. You can also download your QR code for events, or add it to your home screen as a widget.",
    demo: <Shown sample="Sample card" className="w-full"><ShareWaysPhones light /></Shown>,
    wide: true,
    ctaLabel: "Get started",
    specifics: {
      title: "Your card, wherever you are.",
      items: [
        { title: "One tap to add", body: "Save your card to Apple Wallet and reach it from your lock screen." },
        { title: "Works with no signal", body: "Show QR has a setting that holds your contact itself, so their camera saves it with no internet on either phone." },
        // Not marketing licence: wallet.ts registers a webServiceURL +
        // authenticationToken, api/wallet/v1/* implements PassKit device
        // registration, and touchWalletPass pushes on change.
        { title: "Updates itself", body: "Change your title or number and the pass in your Wallet redraws itself. Nothing to re-add, nothing left out of date." },
      ],
    },
    connects: {
      title: "Every way opens the same card.",
      items: [
        { title: <To href="/products/watch">Apple Watch</To>, body: "Your pass shows on your Apple Watch too, and the SwiftCard watch app puts your QR code on your wrist." },
        { title: <To href="/products/digital-cards">Digital Cards</To>, body: "Whichever way you share it, it opens your card, so an edit shows everywhere." },
        { title: <To href="/products/lead-capture">Lead Capture</To>, body: "However they open it, they can send you their details back." },
      ],
    },
    faq: {
      title: "Questions about sharing.",
      items: [
        { q: "Can people without an iPhone save my card?", a: "Yes. Your QR code and link open your card in any phone's browser, iPhone or Android, and they tap Save Contact." },
        { q: "Does it work with no signal?", a: "Yes. Set Show QR to Contact and the code holds your contact itself, so it saves with no internet on either phone. Once someone has opened your card, it opens again for them without signal." },
        { q: "Do I need to buy an NFC card?", a: "No. QR, link and Apple Wallet need nothing extra. For tap-to-share, SwiftCard writes your card link to any blank NFC tag or card." },
      ],
    },
    close: { title: "Keep your card one tap away.", body: "Add it to your Wallet today. It's free to start." },
  },

  watch: {
    label: "Apple Watch",
    // Exact message requested by the owner.
    title: "Make your Apple Watch into a scannable business card you take with you everywhere.",
    metaTitle: "Apple Watch Business Card: Share From Your Wrist",
    metaDesc: "Turn your Apple Watch into a scannable business card. Raise your wrist, they scan the QR code, and your contact lands in their phone. Free to start.",
    lede: "Raise your wrist, show your code, and share your details hands-free, with no phone required. Your card goes wherever you go.",
    demo: <Shown sample="Sample card"><WatchShareImage /></Shown>,
    specifics: {
      title: "Your card on your wrist.",
      items: [
        { title: "A code that fills the screen", body: "Open SwiftCard on your watch and your QR code fills the screen, with your name and company just below." },
        { title: "It follows your phone", body: "The watch shows whichever card is active on your phone." },
        { title: "Hands-free", body: "Share at events, at the gym and on the move, without reaching for your phone." },
      ],
    },
    connects: {
      title: "It opens your whole card.",
      items: [
        { title: <To href="/products/digital-cards">Digital Cards</To>, body: "The code opens your full card on their phone, where they tap Save Contact." },
        { title: <To href="/products/wallet">Ways to share</To>, body: "Your Apple Wallet pass, QR included, shows on your Apple Watch too." },
        { title: <To href="/products/lead-capture">Lead Capture</To>, body: "From your card, they can send you their details back." },
      ],
    },
    faq: {
      title: "Questions about Apple Watch.",
      items: [
        { q: "What do I need?", a: "The SwiftCard iPhone app. The watch app comes with it: open the Watch app on your iPhone and turn SwiftCard on under Available Apps." },
        { q: "Which card does the watch show?", a: "Whichever card is active on your phone." },
        { q: "Does the person scanning need an app?", a: "No. Their camera opens your card in the browser, on iPhone or Android." },
      ],
    },
    close: { title: "Leave your phone in your pocket.", body: "Make your card, and it's on your wrist too. It's free to start." },
  },

  integrations: {
    label: "Integrations",
    title: "Contacts shouldn't sit in a dashboard nobody opens.",
    metaTitle: "Digital Business Card CRM Integrations",
    metaDesc: `Connect SwiftCard to ${integrationNames()}. Every lead you capture flows into the tools you already use, in real time.`,
    lede: `The moment someone shares their details, SwiftCard can send them to ${CRM_LIST}, to other apps through Zapier, or into a spreadsheet you download. Integrations are on Pro.`,
    demo: (
      <Shown sample="Sample contact">
        <div className="flex w-[380px] max-w-full flex-col items-center">
          {/* the contact that just came in */}
          <div className="flex w-full items-center gap-3 rounded-2xl border border-[var(--mk-line)] bg-white px-4 py-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mk-blue)] text-[0.8125rem] font-semibold text-white">SC</span>
            <span className="min-w-0">
              <span className="block text-[0.875rem] font-semibold leading-tight text-[var(--mk-ink)]">Sarah Chen</span>
              <span className="block text-[0.75rem] leading-tight text-[var(--mk-ink-3)]">shared her details · via QR</span>
            </span>
            <span className="ml-auto shrink-0 rounded-full border border-[var(--mk-line)] bg-[var(--mk-paper)] px-2 py-0.5 text-[0.625rem] font-semibold text-[var(--mk-blue)]">New contact</span>
          </div>
          {/* sent on to… */}
          <div className="flex flex-col items-center py-2.5" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-[var(--mk-line-strong)]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
            <span className="text-[0.6875rem] font-medium text-[var(--mk-ink-3)]">sent on automatically</span>
          </div>
          {/* …your tools. Same canonical list as the homepage band. */}
          <div className="grid w-full grid-cols-2 gap-3">
            {INTEGRATIONS.map((it) => (
              <div key={it.name} className="flex items-center gap-2.5 rounded-xl border border-[var(--mk-line)] bg-white px-3 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center">{it.logo}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[0.78125rem] font-semibold leading-tight text-[var(--mk-ink)]">{it.name}</span>
                  <span className="block truncate text-[0.65625rem] leading-tight text-[var(--mk-ink-3)]">{it.short}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </Shown>
    ),
    specifics: {
      title: "From a handshake to your CRM.",
      items: [
        { title: "They share their details", body: "A quick form on your card or Swift Links page. There's no app to download and nothing for you to type." },
        { title: "SwiftCard keeps the context", body: "Name, email and phone, plus which card they opened, when, and how they reached it, all on the contact." },
        { title: "It lands in your tools", body: `Sent to ${CRM_LIST} as it arrives, to other apps through Zapier, or downloaded as a spreadsheet whenever you like.` },
      ],
    },
    // Rendered from the canonical list, so a new integration appears here the
    // moment it's added instead of being forgotten for a release.
    connects: {
      title: "Where your contacts can go.",
      items: INTEGRATIONS.map((i) => ({
        title: <span className="inline-flex items-center gap-2.5"><span className="flex h-6 w-6 shrink-0 items-center justify-center" aria-hidden="true">{i.logo}</span>{i.name}</span>,
        body: i.blurb,
      })),
    },
    faq: {
      title: "Questions about integrations.",
      items: [
        { q: "Where do I connect them?", a: "In Settings, under Notifications and preferences, in the Send contacts to your CRM section. Connect each one once." },
        { q: "Can I test it before a real contact comes in?", a: "Yes. Each connected CRM has a Send test contact button. It adds a contact called SwiftCard Test the same way a real one arrives, and shows when the last contact was sent." },
        { q: "Which plan includes integrations?", a: "Pro, and Office for every teammate." },
      ],
    },
    close: { title: "Send every contact where your team already works.", body: "Connect your CRM once and it fills itself. It's free to start." },
  },
};

export function generateStaticParams() {
  return Object.keys(PRODUCTS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = PRODUCTS[slug];
  if (!p) return { title: "SwiftCard" };
  // Same shape as /for and /compare: keyword title, self-canonical (the
  // product pages had none, so ?utm / mixed-case variants could compete),
  // and an OG block so the share card carries the page, not the site default.
  const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://swiftcard.me";
  return {
    title: `${p.metaTitle} | SwiftCard`,
    description: p.metaDesc,
    alternates: { canonical: `${APP_URL}/products/${slug}` },
    ...marketingShare({ title: p.metaTitle, description: p.metaDesc, path: `/products/${slug}` }),
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = PRODUCTS[slug];
  if (!p) notFound();

  // The try-it builders (moved here from the homepage in the 2026-12
  // redesign): "See how your Swift Links page would look" on Swift Links and
  // "See how your Swift Signature would look" on Swift Signature. LinkedIn
  // photo import is offered in them only when the OAuth app is configured, as
  // on the homepage. Each builder's LinkedIn return comes back to this page
  // (?builder=swiftlink / ?builder=signature) and re-opens it.
  const linkedinEnabled = !!(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET);
  const builder =
    slug === "swiftlinks" ? <SwiftLinkMiniBuilder linkedinEnabled={linkedinEnabled} />
    : slug === "email-signatures" ? <SignatureMiniBuilder linkedinEnabled={linkedinEnabled} />
    : null;

  // In-app honesty clarifiers (App Review 2.3.1): inside the iOS shell these
  // marketing pages are in-app content, so aspirational phrasing gets an
  // exact "how it works today" note. NativeFeatureNote renders null on web.
  const nativeNote =
    slug === "watch" ? (
      <NativeFeatureNote>
        The Apple Watch app comes with SwiftCard for iPhone, version 1.0.5 and later: once it&apos;s installed, open the Watch app on your iPhone and turn SwiftCard on under Available Apps. On an earlier version, add your card to Apple Wallet and the pass (QR code included) shows up in Wallet on your Apple Watch.
      </NativeFeatureNote>
    ) : slug === "wallet" ? (
      <NativeFeatureNote>
        In this version of the app: Apple Wallet, QR download, and share-sheet sharing are available today. The home-screen QR widget appears once you add it from your iPhone home screen&apos;s widget gallery.
      </NativeFeatureNote>
    ) : null;

  const cta = p.ctaLabel ?? "Create your free card";
  const words = (
    <div className="min-w-0">
      <SectionHeader as="h1" id="product-title" label={p.label} title={p.title} lede={p.lede} />
      {nativeNote}
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <ButtonLink href="/cards/new" size="lg">{cta}</ButtonLink>
        {builder}
        {slug === "teams" && <NativeHidden><ButtonLink href={GET_OFFICE_HREF} variant="secondary" size="lg">Get Office for your team</ButtonLink></NativeHidden>}
        {slug === "analytics" && <TextLink href="/preview" prefetch={false}>Try the live demo</TextLink>}
      </div>
    </div>
  );

  return (
    <div>
      <ScrollReveal />
      <SiteNav />

      {/* `.hp` keeps the demos' own tokens (home.css); `.mk` is the paper
          around them (app/marketing.css). */}
      <main className="hp overflow-clip">
        <div className="mk">
          {/* 1–2. The problem, what it does, and the real product. */}
          <Section labelledBy="product-title" className="pt-28 sm:pt-36">
            {p.wide ? (
              <>
                {words}
                <div className="mt-12 flex justify-center sm:mt-16">{p.demo}</div>
              </>
            ) : (
              <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
                {words}
                <div className="flex justify-center">{p.demo}</div>
              </div>
            )}
          </Section>

          {/* 3. Three specifics. */}
          <Section id="specifics" tone="paper-2" labelledBy="specifics-title">
            <SectionHeader id="specifics-title" label="What you get" title={p.specifics.title} />
            <Specifics className="mt-10" items={p.specifics.items} />
          </Section>

          {/* 4. How it connects to the rest. */}
          <Section id="connects" labelledBy="connects-title">
            <SectionHeader id="connects-title" label="How it connects" title={p.connects.title} />
            <Specifics className="mt-10" items={p.connects.items} />
          </Section>

          {/* 5. Questions. */}
          <Section id="questions" tone="paper-2" labelledBy="questions-title">
            <SectionHeader id="questions-title" label="Questions" title={p.faq.title} />
            <dl className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {p.faq.items.map((f) => (
                <div key={f.q}>
                  <dt className="mk-h4">{f.q}</dt>
                  <dd className="mk-body mt-2">{f.a}</dd>
                </div>
              ))}
            </dl>
            {/* Web only: the iOS shell is never shown a route to pricing. */}
            <NativeHidden><p className="mt-10"><TextLink href="/pricing">Compare plans</TextLink></p></NativeHidden>
          </Section>

          {/* 6. One line for this page, one button. */}
          <ClosingCta
            title={p.close.title}
            body={p.close.body}
            action={{ href: "/cards/new", label: cta }}
            secondary={slug === "teams" && <NativeHidden><ButtonLink href={GET_OFFICE_HREF} variant="secondary" size="lg">Get Office for your team</ButtonLink></NativeHidden>}
          />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
