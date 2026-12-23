import { PLAN_LIMITS, TRIAL_DAYS } from "@/lib/plan";

// ── /pricing's questions ──────────────────────────────────────────────────────
//
// Trial, cancelling, refunds, going back to Free, Office seats: the questions a
// price raises. Every answer restates what is already true and written down,
// nothing new:
//   • trial: knowledge/docs/marketing-site "trial-and-refunds" and account
//     (Pro only, new customers only, a card at checkout, billing at the end);
//   • cancelling: account "cancel-subscription" (Settings, Plan and billing;
//     kept to the end of the paid period) and its nativeAnswer for Apple;
//   • refunds: the Terms ("Except where required by law, payments already
//     made are non-refundable");
//   • back to Free: account "cancel-subscription" detail and the Terms
//     (nothing deleted, extra cards offline, over-cap contacts hidden);
//   • seats: PLAN_FEATURES.office.
// Numbers come from plan.ts. The page is never shown in the iOS app (it
// redirects and renders nothing there), so these may talk about price.

const cards = PLAN_LIMITS.FREE_CARD_LIMIT;

export const PRICING_FAQ: { q: string; a: string }[] = [
  {
    q: "Is the Free plan really free?",
    a: `Yes. It has no time limit and needs no card. It comes with ${cards} card${cards === 1 ? "" : "s"}, ${PLAN_LIMITS.FREE_LEADS_PER_MONTH} new contacts a month and ${PLAN_LIMITS.FREE_MAX_LINKS} extra links on Swift Links, and follow-up emails are included.`,
  },
  {
    q: "How does the Pro trial work?",
    a: `New customers get Pro free for ${TRIAL_DAYS} days. You add a card at checkout, and billing starts when the trial ends unless you cancel first. If you've subscribed before or already had a Pro trial, billing starts the day you subscribe. Office has no trial.`,
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes. There's no contract. Cancel in Settings, under Plan and billing, and you keep everything until the end of the period you've paid for. Nothing renews after that. If you subscribed in the iPhone app, you cancel in your Apple account's subscriptions.",
  },
  {
    q: "Do you give refunds?",
    a: "Payments already made aren't refunded, except where the law requires it. Cancel before your trial ends and you aren't charged at all.",
  },
  {
    q: "What happens if I go back to Free?",
    a: "Nothing is deleted. You choose which card stays live, and your other cards go offline until you upgrade again. Contacts over the Free limit are hidden, not removed, and they come back when you upgrade.",
  },
  {
    q: "How do Office seats work?",
    a: `Every seat is one person, you included, with a minimum of ${PLAN_LIMITS.OFFICE_MIN_SEATS}. Add seats anytime and pay only for the rest of the billing period. Remove one and your bill drops at renewal.`,
  },
];
