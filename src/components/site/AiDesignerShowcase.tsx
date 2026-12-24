"use client";

import { useEffect, useRef, useState } from "react";
import CardScaler from "@/components/CardScaler";
import { ButtonLink, Section, SectionHeader } from "@/components/site/paper";
import { FreeCard } from "@/components/card-templates/CustomCard";
import {
  withoutSocials, type AiDesignBrief, type CardData, type CustomLayout,
} from "@/components/card-templates/types";
import { AI_THEMES, buildDesign, fallbackSpec, type AiTheme, type DesignContext } from "@/lib/ai-card-design";
import { DEMO_CARD_QR, DEMO_HEADSHOT_SMALL, DEMO_SAMPLE_WITH_PHOTO, onDemoCard } from "./demo-card";
import "@/app/home.css";

// ── The AI Card Designer, shown on /templates ────────────────────────────────
//
// Every card here is a REAL design: the same pure engine the product runs
// (lib/ai-card-design: fallbackSpec → buildDesign) drawn by the same renderer
// (FreeCard). Nothing is fetched and no model is called — the marketing page
// shows exactly what the designer produces for a theme and two colours, with
// the site's demo persona on it.
//
// Two capabilities, two panels:
//   • Create with AI — a brief (headshot, logo, colours, theme) and the card
//     it becomes; three briefs cycle so the range is visible without a click.
//   • Recreate a design — a card someone ELSE owns, "uploaded", and the same
//     design carrying the demo persona's details. Same layout object, two
//     data sets: that is literally what the feature does.
//
// The feature itself is Pro and lives in Edit card → Card design → Custom
// design, and the section says "On Pro" the way the homepage does (owner,
// 2026-12-23). The CTA is one "Get started" into the free builder, where the
// card is made first (owner, 2026-09-25: no pricing line under it), which
// keeps the page sell-free for the iOS shell with nothing to hide.
//
// 2026-12 redesign (step 12): plain paper. The animated gradient border, the
// icons in boxes, the scan light and the sparkles are gone; the cards still
// change every few seconds, because that is the point being shown, and they
// stay still under reduced motion. "Copy any card, exactly" and "a polished
// card in seconds" became what the designer does: it redraws the design with
// your details, and you review it before you keep it.

const DEMO_LOGO = "/marketing/demo-logo.svg";
const DEMO: CardData = onDemoCard({ ...withoutSocials(DEMO_SAMPLE_WITH_PHOTO), photoUrl: DEMO_HEADSHOT_SMALL, logoUrl: DEMO_LOGO });

function contextFor(d: CardData): DesignContext {
  return {
    name: d.name, title: d.title, company: d.company, phone: d.phone, email: d.email,
    website: d.website ?? "", address: d.address ?? "",
    hasPhoto: !!d.photoUrl, hasLogo: !!d.logoUrl,
  };
}

function design(theme: AiTheme, colors: string[], ctx: DesignContext, opts: { headshot: boolean; logo: boolean; variant?: number }): CustomLayout {
  const brief: AiDesignBrief = { theme, colors, headshot: opts.headshot, logo: opts.logo, variant: opts.variant ?? 0 };
  return buildDesign(fallbackSpec(brief), ctx, brief);
}

// ── Create with AI: three briefs, three finished cards ──────────────────────

// Variants chosen from a contact sheet of every theme × variant (2026-09-24):
// the three cleanest compositions the engine makes with a photo AND a logo on.
const BRIEFS: { theme: AiTheme; colors: [string, string]; variant?: number }[] = [
  { theme: "modern", colors: ["#1e3a8a", "#4da8f5"], variant: 3 },  // photo-right
  { theme: "luxury", colors: ["#0c0a09", "#c9a96e"], variant: 1 },  // centered
  { theme: "creative", colors: ["#7c3aed", "#ec4899"], variant: 0 }, // orb-corner
];
const DESIGNS = BRIEFS.map((b) => ({
  ...b,
  label: AI_THEMES.find((t) => t.key === b.theme)?.label ?? b.theme,
  layout: design(b.theme, b.colors, contextFor(DEMO), { headshot: true, logo: true, variant: b.variant }),
}));
const CYCLE_MS = 4500;

// ── Recreate a design: cards other people own, then the same design as yours ─
//
// Deliberately NOT the demo persona: each of these is a card the visitor
// "found" — a screenshot from the web, a photo of a printed card — so it has
// to belong to someone else for the point to land. The result is the SAME
// brief built for the demo persona: same composition, same palette, same
// type — their look, your details. The found card's logo is a monogram drawn
// here (a data URI), so no real company's mark is ever on the page.

function monogram(text: string, bg: string, fg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${bg}"/><text x="50" y="50" dy=".36em" text-anchor="middle" font-family="Georgia, serif" font-size="46" font-weight="700" fill="${fg}">${text}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

type Found = { data: CardData; theme: AiTheme; colors: string[]; variant: number };
const FOUND: Found[] = [
  {
    data: { ...DEMO, name: "Jordan Ellis", title: "Principal Architect", company: "Ellis & Rowe", phone: "(212) 555-0142", email: "jordan@ellisrowe.example", website: "ellisrowe.example", address: "", initials: "JE", photoUrl: null, logoUrl: monogram("ER", "#1f2a44", "#faf7f2"), cardUrl: DEMO_CARD_QR },
    theme: "classic", colors: [], variant: 2, // split-panel, cream and navy
  },
  {
    data: { ...DEMO, name: "Priya Nair", title: "Founder & CEO", company: "Nair Labs", phone: "(650) 555-0117", email: "priya@nairlabs.example", website: "nairlabs.example", address: "", initials: "PN", photoUrl: null, logoUrl: monogram("N", "#22d3ee", "#0b1120"), cardUrl: DEMO_CARD_QR },
    theme: "tech", colors: ["#0b1120", "#22d3ee"], variant: 0, // diagonal, cyan on ink
  },
  {
    data: { ...DEMO, name: "Marcus Lee", title: "Landscape Designer", company: "Fern & Field", phone: "(503) 555-0163", email: "marcus@fernandfield.example", website: "fernandfield.example", address: "", initials: "ML", photoUrl: null, logoUrl: monogram("F", "#c8b27a", "#1f3a2d"), cardUrl: DEMO_CARD_QR },
    theme: "nature", colors: [], variant: 0, // orb-corner, forest green
  },
];
// The result keeps the found card's shape: no headshot where it had none, and
// the demo logo where its monogram was.
const RECREATIONS = FOUND.map((f) => ({
  source: f.data,
  found: design(f.theme, f.colors, contextFor(f.data), { headshot: false, logo: true, variant: f.variant }),
  yours: design(f.theme, f.colors, contextFor({ ...DEMO, photoUrl: null }), { headshot: false, logo: true, variant: f.variant }),
}));

// ── Small pieces ────────────────────────────────────────────────────────────

/** A card as a picture: inert, no pointer events (the demo persona's links must never be live). */
function Still({ data, layout, className = "" }: { data: CardData; layout: CustomLayout; className?: string }) {
  return (
    <div inert className={className} style={{ pointerEvents: "none" }}>
      <CardScaler>
        <FreeCard data={data} layout={layout} />
      </CardScaler>
    </div>
  );
}

function PanelHead({ title, blurb }: { title: string; blurb: string }) {
  return (
    <div>
      <h3 className="mk-h4">{title}</h3>
      <p className="mk-body mt-2">{blurb}</p>
    </div>
  );
}

// ── The cycling card: three real designs, one on top at a time ─────────────

/** Cycle while on screen, the tab is visible, motion is welcome, and the visitor hasn't picked one. */
function useDesignCycle(count: number) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [live, setLive] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) { setLive(true); return; }
    const io = new IntersectionObserver((entries) => setLive(entries.some((e) => e.isIntersecting)), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!live || paused) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setIdx((i) => (i + 1) % count);
    }, CYCLE_MS);
    return () => window.clearInterval(id);
  }, [live, paused, count]);

  const pick = (i: number) => { setIdx(i); setPaused(true); };
  return { ref, idx, pick };
}

function DesignCycler({ className = "" }: { className?: string }) {
  const { ref, idx, pick } = useDesignCycle(DESIGNS.length);
  const active = DESIGNS[idx];
  return (
    <div ref={ref} className={`flex flex-col ${className}`.trim()}>
      {/* The brief: what the owner gives it, as one quiet row. */}
      <div className="mk-ai-brief" aria-label="What you give it">
        <span className="mk-ai-brief-item">
          <span className="flex -space-x-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={DEMO_HEADSHOT_SMALL} alt="" loading="lazy" decoding="async" className="w-7 h-7 rounded-full object-cover ring-2 ring-white" />
            {/* The demo mark is white (it ships on Logo First's navy), so it sits on a navy plate here too. */}
            <span className="w-7 h-7 rounded-full grid place-items-center overflow-hidden ring-2 ring-white" style={{ background: "#1e3a8a" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={DEMO_LOGO} alt="" loading="lazy" decoding="async" className="w-4 h-4 object-contain" />
            </span>
          </span>
          Headshot &amp; logo
        </span>
        <span className="mk-ai-brief-item">
          <span className="flex -space-x-1">
            {active.colors.map((c, i) => (
              <span key={i} className="mk-ai-swatch" style={{ background: c }} />
            ))}
          </span>
          Colors
        </span>
        <span className="mk-ai-brief-item">
          <span className="mk-ai-chip">{active.label}</span>
          Style
        </span>
      </div>

      {/* The result. */}
      <div className="mk-ai-stage flex-1 flex flex-col justify-center mt-4">
        {/* Capped at the card's natural width: CardScaler never scales up, so a wider box is just empty stage. */}
        <div className="relative w-full max-w-[460px] mx-auto" style={{ aspectRatio: "460 / 263" }}>
          {DESIGNS.map((d, i) => (
            <div key={d.theme} className={`hp-ai-slide absolute inset-0 ${i === idx ? "is-on" : ""}`} aria-hidden={i !== idx}>
              <Still data={DEMO} layout={d.layout} />
            </div>
          ))}
        </div>
      </div>
      <Dots items={DESIGNS.map((d) => ({ key: d.theme, label: `${d.label} design` }))} idx={idx} pick={pick} label="Example designs" />
    </div>
  );
}

// ── Panel A ─────────────────────────────────────────────────────────────────

function CreatePanel() {
  return (
    <div className="mk-ai-panel">
      <PanelHead title="Create with AI" blurb="Your headshot, logo, colors and a style. AI designs the card." />
      <DesignCycler className="flex-1 mt-6" />
    </div>
  );
}

// ── Panel B ─────────────────────────────────────────────────────────────────

function Dots({ items, idx, pick, label }: { items: { key: string; label: string }[]; idx: number; pick: (i: number) => void; label: string }) {
  return (
    <div className="mt-2 flex items-center justify-center" role="group" aria-label={label}>
      {items.map((d, i) => (
        <button
          key={d.key}
          type="button"
          onClick={() => pick(i)}
          aria-label={d.label}
          aria-pressed={i === idx}
          className="hp-ai-dot"
          data-on={i === idx ? "" : undefined}
        />
      ))}
    </div>
  );
}

function RecreatePanel() {
  const { ref, idx, pick } = useDesignCycle(RECREATIONS.length);
  return (
    <div className="mk-ai-panel">
      <PanelHead
        title="Copy a card you like"
        blurb="The card you already have, or one you found online. Take a photo or upload a picture, and AI redraws the design with your details."
      />

      <div ref={ref} className="flex-1 flex flex-col mt-6">
        <div className="mk-ai-stage flex-1 flex flex-col items-center justify-center gap-3">
          {/* What they found: someone else's card, as a photo. */}
          <div className="w-full max-w-[340px] px-2">
            <div className="mk-ai-photo">
              <div className="relative" style={{ aspectRatio: "460 / 263" }}>
                {RECREATIONS.map((r, i) => (
                  <div key={r.source.name} className={`hp-ai-slide absolute inset-0 ${i === idx ? "is-on" : ""}`} aria-hidden={i !== idx}>
                    <Still data={r.source} layout={r.found} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <span className="mk-ai-arrow" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
          </span>

          {/* The same design, now theirs. */}
          <div className="relative w-full max-w-[340px] px-2">
            <div className="relative" style={{ aspectRatio: "460 / 263" }}>
              {RECREATIONS.map((r, i) => (
                <div key={r.source.name} className={`hp-ai-slide absolute inset-0 ${i === idx ? "is-on" : ""}`} aria-hidden={i !== idx}>
                  <Still data={{ ...DEMO, photoUrl: null }} layout={r.yours} />
                </div>
              ))}
            </div>
            <span className="mk-ai-tag" aria-hidden="true">Yours</span>
          </div>
        </div>
        <Dots items={RECREATIONS.map((r) => ({ key: r.source.name, label: `${r.source.company} card, rebuilt for you` }))} idx={idx} pick={pick} label="Example recreations" />
      </div>
    </div>
  );
}

// ── The flow ────────────────────────────────────────────────────────────────

const STEPS = [
  { t: "Details or a card you like", d: "Your headshot, logo, colors and a style, or a picture of a card to copy." },
  { t: "AI designs it", d: "You see the design and decide whether to keep it." },
  { t: "Fine-tune it", d: "Move, resize and restyle anything on the card." },
  { t: "Publish", d: "It goes live at your card's link, ready to share." },
];

export default function AiDesignerShowcase() {
  return (
    // The top of /templates (its old "Your card, your way" hero was removed,
    // owner 2026-09-25), so this carries the page's h1 and clears the fixed nav.
    <Section id="ai-designer" labelledBy="ai-designer-heading" className="pt-28 sm:pt-36 scroll-mt-16">
      <SectionHeader
        as="h1"
        id="ai-designer-heading"
        label="AI card designer, on Pro"
        title="Your card, designed by AI."
        lede="On Pro, give it your headshot, logo and colors and it designs your card. Or show it a card you like, yours or one you found, and it copies the design with your details."
      />

      <div className="mt-12 grid gap-5 lg:grid-cols-2">
        <CreatePanel />
        <RecreatePanel />
      </div>

      <ol className="mk-ai-steps mt-12">
        {STEPS.map((s, i) => (
          <li key={s.t} className="mk-specific">
            <p className="mk-label">Step {i + 1}</p>
            <h3 className="mk-h4 mt-2">{s.t}</h3>
            <p className="mk-body mt-2">{s.d}</p>
          </li>
        ))}
      </ol>

      <div className="mt-10">
        <ButtonLink href="/cards/new" size="lg">Get started</ButtonLink>
      </div>
    </Section>
  );
}
