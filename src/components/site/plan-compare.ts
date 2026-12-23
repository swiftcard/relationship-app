import { PLAN_LIMITS } from "@/lib/plan";
import { PLAN_FEATURES } from "@/lib/plan-content";
import { META } from "@/lib/template-style-presets";

// ── /pricing's comparison table ───────────────────────────────────────────────
//
// The same plans and the same claims as the plan cards (PLAN_FEATURES), laid
// out side by side. Nothing here is new: every row names, in `from`, the
// PLAN_FEATURES line it restates, and tests/pricing-compare.test.ts fails if
// that line is gone or reworded, so the table can never promise more than the
// cards do. Numbers come from PLAN_LIMITS and the template list, as the cards'
// do. Office is "Everything in Pro, for every person on your team", so every
// Pro row is on Office too.

export type Cell = true | false | string;
export type CompareRow = {
  feature: string;
  free: Cell;
  pro: Cell;
  office: Cell;
  /** The PLAN_FEATURES lines this row restates: [plan, words in that line]. */
  from: [keyof typeof PLAN_FEATURES, string][];
};
export type CompareGroup = { title: string; rows: CompareRow[] };

const templates = Object.keys(META).length;
const L = PLAN_LIMITS;
// "No limit", only where there is none at all: the number of cards, extra
// links and new contacts a month. Sending, the scanner and AI have daily or
// hourly ceilings on every plan, so no row says those are unlimited.
const UNLIMITED = "No limit";

export const PLAN_COMPARE: CompareGroup[] = [
  {
    title: "Your card",
    rows: [
      { feature: "Digital business cards", free: String(L.FREE_CARD_LIMIT), pro: UNLIMITED, office: UNLIMITED,
        from: [["free", "digital business card"], ["pro", "Unlimited cards"]] },
      { feature: "Share by QR code, link or NFC tap", free: true, pro: true, office: true,
        from: [["free", "a QR code, a link or an NFC tap"]] },
      { feature: `All ${templates} card designs`, free: true, pro: true, office: true,
        from: [["free", "card designs to choose from"]] },
      { feature: "Custom design: copy a card you like, or have AI design one", free: false, pro: true, office: true,
        from: [["pro", "Custom card design: copy a card you like, or have AI design one"]] },
      { feature: "Premium finishes, your own colors, a photo or video background", free: false, pro: true, office: true,
        from: [["pro", "Premium card finishes, your own colors & a photo or video background"]] },
    ],
  },
  {
    title: "Swift Links and Swift Signature",
    rows: [
      { feature: "Swift Links: your link-in-bio page with all your socials", free: true, pro: true, office: true,
        from: [["free", "Swift Links: your own link-in-bio page with all your socials"]] },
      { feature: "Extra links on Swift Links (website, booking page)", free: String(L.FREE_MAX_LINKS), pro: UNLIMITED, office: UNLIMITED,
        from: [["free", "extra links (like your website or booking page)"], ["pro", "Unlimited extra links on your Swift Links page"]] },
      { feature: "Every Swift Links look: gradients, glass, your own colors and fonts", free: false, pro: true, office: true,
        from: [["pro", "Every Swift Links look"]] },
      { feature: "Big featured links with photo or video previews", free: false, pro: true, office: true,
        from: [["pro", "Big featured links with photo or video previews on Swift Links"]] },
      { feature: "Swift Signature: your card as your email signature", free: true, pro: true, office: true,
        from: [["free", "Swift Signature: turn your card into your email signature"]] },
      { feature: "No SwiftCard note on your emails or Swift Links page", free: false, pro: true, office: true,
        from: [["free", "A small SwiftCard note at the bottom of your emails and Swift Links page"], ["pro", "No SwiftCard note at the bottom of your emails or Swift Links page"]] },
    ],
  },
  {
    title: "Contacts and follow-up",
    rows: [
      { feature: "New contacts a month", free: String(L.FREE_LEADS_PER_MONTH), pro: UNLIMITED, office: UNLIMITED,
        from: [["free", "new contacts a month"], ["pro", "No monthly limit on new contacts"]] },
      { feature: "One list of everyone you've met, with notes", free: true, pro: true, office: true,
        from: [["free", "Contacts CRM: one list of everyone you've met, with notes"]] },
      { feature: "Send your card back to any contact in one tap", free: true, pro: true, office: true,
        from: [["free", "Send your card back to any contact in one tap"]] },
      { feature: "Automatic follow-up emails", free: true, pro: true, office: true,
        from: [["free", "Automatic follow-up emails you can switch on for any contact"]] },
      { feature: "Follow-ups by text message", free: false, pro: true, office: true,
        from: [["pro", "Follow-ups by text message, not just email"]] },
      { feature: "AI writes each follow-up message", free: false, pro: true, office: true,
        from: [["pro", "AI writes your follow-up messages for each contact"]] },
      { feature: "Scan a paper card and AI types the contact in", free: false, pro: true, office: true,
        from: [["pro", "Scan a paper business card and AI types the contact in for you"]] },
      { feature: "Send contacts to your CRM or Zapier, or download a spreadsheet", free: false, pro: true, office: true,
        from: [["pro", "Send contacts straight to Salesforce, HubSpot, GoHighLevel, Pipedrive, Google Contacts or Zapier, or download them as a spreadsheet"]] },
    ],
  },
  {
    title: "Views",
    rows: [
      { feature: "Card views, Swift Links views and link taps", free: true, pro: true, office: true,
        from: [["free", "Basic stats: card views, Swift Links views and link taps"]] },
      { feature: "Who viewed your card (once they've shared their details) and which cities views come from", free: false, pro: true, office: true,
        from: [["pro", "See who viewed your card (when they've shared their details with you) and which cities your views come from"]] },
    ],
  },
  {
    title: "Your team",
    rows: [
      { feature: "Logo, company details and card design set once for every teammate", free: false, pro: false, office: true,
        from: [["office", "Set your logo, company details & card design once, and every teammate's card uses them"]] },
      { feature: "Lock the design so every card stays on brand", free: false, pro: false, office: true,
        from: [["office", "Lock the design so every card stays on-brand"]] },
      { feature: "Invite teammates by email, with no password to set up", free: false, pro: false, office: true,
        from: [["office", "Invite teammates by email"], ["office", "with no password to set up"]] },
      { feature: "Views, contacts and last activity for each person", free: false, pro: false, office: true,
        from: [["office", "See views, contacts & last activity for each person"]] },
      { feature: "Every contact your team collects in one list, kept when someone leaves", free: false, pro: false, office: true,
        from: [["office", "Every contact your team collects, in one list you can export. Contacts stay when someone leaves"]] },
      { feature: "Take a teammate's card offline, or fix their details", free: false, pro: false, office: true,
        from: [["office", "Take any teammate's card offline, or fix their details"]] },
    ],
  },
];
