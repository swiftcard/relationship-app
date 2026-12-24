import Link from "next/link";
import HeroClaim from "@/components/site/HeroClaim";
import { StoreBadges } from "@/components/AppStoreBadge";
import { LazyHeroFrames, LazyHeroFramesCompact } from "@/components/site/HomeLazy";
import { DEMO_CARD_SLUG } from "@/components/site/demo-card";
import { HERO_FRAMES_H, HERO_FRAMES_W } from "@/components/site/hero-frames-size";
import "@/app/marketing.css";

// ── The homepage hero (2026-12 redesign, plan D.3 §1) ───────────────────────
//
// One promise, one way in, and the product doing it:
//   - "Meet someone. Keep them." and the line that says how;
//   - the name box (HeroClaim) is the one primary action: typing your name is
//     the card builder's first field, and its address carries src=hero_claim;
//   - "See a real card" opens the live demo card, the quiet second action;
//   - beside them (under them on a phone) the three real frames: your card,
//     you saved in their phone, their details landing on yours (HeroFrames).
//
// Plain cream, no media to download: the headline is the largest paint and
// arrives with the HTML. The frames are built in the browser into a box
// reserved here at its final size, so nothing below them moves.
//
// The App Store badge on this row is phone-only (lg:hidden), the exact
// complement of the nav's desktop-only badge, so exactly one is above the fold
// at every width (tests/app-store-badge.test.ts).
//
// Renders inside a `.mk` wrapper (the homepage's). Measured by
// tests/render/home-hero.test.ts.

export default function HomeHero() {
  return (
    <section aria-labelledby="hero-title" className="mk-section mk-paper pt-[105px] lg:pt-[137px]">
      <style>{`
        .sc-hero-frames { --hf: 0.78; width: calc(${HERO_FRAMES_W}px * var(--hf)); height: calc(${HERO_FRAMES_H}px * var(--hf)); }
        .sc-hero-frames > div { width: ${HERO_FRAMES_W}px; height: ${HERO_FRAMES_H}px; transform: scale(var(--hf)); transform-origin: top left; }
        @media (min-width: 1280px) { .sc-hero-frames { --hf: 0.9; } }
        @media (min-width: 1440px) { .sc-hero-frames { --hf: 1; } }
      `}</style>
      <div className="mk-container lg:flex lg:items-center lg:justify-between lg:gap-12">
        <div className="min-w-0 max-w-[560px] lg:flex-1">
          <h1 id="hero-title" className="mk-display">Meet someone. Keep them.</h1>
          <p className="mk-lede mt-5 max-w-[520px]">
            Your digital business card saves you to their phone in one tap, gets their details back, and sends the follow-up for you.
          </p>
          <div className="mt-8">
            <HeroClaim />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {/* A real, live card. prefetch off: a card page is rendered per
                request, and prefetching it would cost one on every homepage
                visit whether or not anyone taps. 52px: the height of the lg
                badge beside it (measured, border included), so the two sit
                level. */}
            <Link id="hero-cta" href={`/${DEMO_CARD_SLUG}`} prefetch={false} className="mk-btn mk-btn-secondary min-h-[52px]">
              See a real card
            </Link>
            <StoreBadges size="lg" className="lg:hidden" />
          </div>
        </div>

        {/* Computers: the three frames, scaled to the column (--hf). */}
        <figure className="m-0 hidden lg:block shrink-0">
          <div className="sc-hero-frames">
            <div><LazyHeroFrames /></div>
          </div>
          <figcaption className="mk-sample">Sample card</figcaption>
        </figure>

        {/* Phones and tablets: one screen, your card, with the notification
            over it, rising out of a panel of fixed height. */}
        <figure className="m-0 mt-10 lg:hidden">
          <div className="relative mx-auto h-[440px] max-w-[520px] overflow-hidden rounded-[24px] border border-[var(--mk-line)] bg-[var(--mk-paper-2)]">
            <LazyHeroFramesCompact />
          </div>
          <figcaption className="mk-sample mx-auto max-w-[520px]">Sample card</figcaption>
        </figure>
      </div>
    </section>
  );
}
