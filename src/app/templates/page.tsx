"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import SiteNav from "@/components/site/SiteNav";
import SiteFooter from "@/components/site/SiteFooter";
import CardScaler from "@/components/CardScaler";
import ClassicPro from "@/components/card-templates/ClassicPro";
import ModernBold from "@/components/card-templates/ModernBold";
import PhotoFirst from "@/components/card-templates/PhotoFirst";
import LocalBusiness from "@/components/card-templates/LocalBusiness";
import LuxuryMinimal from "@/components/card-templates/LuxuryMinimal";
import LogoFirst from "@/components/card-templates/LogoFirst";
import { withoutSocials } from "@/components/card-templates/types";
import ScrollReveal from "@/components/ScrollReveal";
import { Section, SectionHeader } from "@/components/site/paper";
import AiDesignerShowcase from "@/components/site/AiDesignerShowcase";
import { QrAsImages } from "@/components/card-templates/qr-render-mode";
import { DEMO_HEADSHOT_SMALL, DEMO_SAMPLE_WITH_PHOTO, onDemoCard } from "@/components/site/demo-card";
import "@/app/home.css";

const TEMPLATES = [
  {
    id: "classic-pro",
    name: "Classic Professional",
    tagline: "Clean, trustworthy, and timeless.",
    bestFor: ["Consulting", "Law", "Finance", "Real Estate"],
    Component: ClassicPro,
  },
  {
    id: "modern-bold",
    name: "Modern Bold",
    tagline: "High contrast, strong presence.",
    bestFor: ["Tech", "Architecture", "Design", "Finance"],
    Component: ModernBold,
  },
  {
    id: "photo-first",
    name: "Photo First",
    tagline: "Personal and approachable. Face-forward.",
    bestFor: ["Coaching", "Real Estate", "Sales", "Personal Brand"],
    Component: PhotoFirst,
  },
  {
    id: "local-business",
    name: "Local Business",
    tagline: "Easy to scan. Built for trades and services.",
    bestFor: ["Contractors", "Barbers", "Nail Techs", "Restaurants"],
    Component: LocalBusiness,
  },
  {
    id: "luxury-minimal",
    name: "Luxury Minimal",
    tagline: "Refined and elegant. Every detail considered.",
    bestFor: ["Luxury Real Estate", "Interior Design", "Jewelry", "Spa"],
    Component: LuxuryMinimal,
  },
  {
    id: "logo-first",
    name: "Logo First",
    tagline: "Leads with your mark, not your face.",
    bestFor: ["Agencies", "Firms", "Contractors", "Funds"],
    Component: LogoFirst,
    // Its own data, rather than adding a logo to the shared sample: Classic Pro
    // and Local Business both render a logo too, so putting one on the shared
    // object would silently redesign the five cards already on this page.
    data: onDemoCard({ ...withoutSocials(DEMO_SAMPLE_WITH_PHOTO), photoUrl: DEMO_HEADSHOT_SMALL, logoUrl: "/marketing/demo-logo.svg" }),
  },
] as const;

export default function TemplatesPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("kontact_template");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration read from localStorage
    if (stored) setSelected(stored);
  }, []);

  function handleSelect(id: string) {
    setSelected(id);
    setSaved(false);
  }

  // "Apply this design" starts the real card builder on this template —
  // the same destination as every "Create your free card" button. It used to
  // PATCH /api/profile, which silently did nothing for the signed-out visitors
  // who now reach this page, and gave signed-in ones no next step either.
  function handleApply() {
    if (!selected) return;
    localStorage.setItem("kontact_template", selected);
    setSaved(true);
    router.push(`/cards/new?template=${encodeURIComponent(selected)}`);
  }

  const selectedTemplate = TEMPLATES.find((t) => t.id === selected);

  return (
    // QrAsImages: six template cards plus the AI designer's, each with a QR,
    // as inline SVG that was most of this page's 1.17 MB (SEO audit 2026-10-14).
    <QrAsImages>
    <div>
      {/* The standard site header, so this page can be navigated away from
          anywhere. It replaced a lone history-back button, which was a dead
          end for anyone arriving from a link or the footer. */}
      <SiteNav />
      <ScrollReveal />

      {/* `.hp` keeps the card previews' own tokens (home.css); `.mk` is the
          paper around them (app/marketing.css). pb-28 clears the apply bar. */}
      <main className="hp overflow-clip pb-28">
        <div className="mk">
          {/* The AI Card Designer opens the page: two capabilities and the
              four-step flow. Every card in it is a real design from the
              product's own engine. It carries the page's h1. */}
          <AiDesignerShowcase />

          {/* Templates, side by side so all six read at a glance (owner,
              2026-09-25: they used to be stacked one on top of the other). */}
          <Section id="templates" tone="paper-2" labelledBy="templates-heading">
            <SectionHeader id="templates-heading" label="Templates" title="Or start from a template." lede={`Pick one of ${TEMPLATES.length} designer templates and make it yours. They're on every plan.`} />

            {/* One column below 390px: two tiles side by side at 375px or less
                leave a tile name like "Classic Professional" no room. */}
            <div className="mt-10 sm:mt-14 grid grid-cols-1 min-[390px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {TEMPLATES.map((tmpl) => {
                const { Component } = tmpl;
                const isSelected = selected === tmpl.id;

                return (
                  // One tile, one button: the whole tile selects. Same reason as
                  // site/TemplateGallery: the preview is a real card with real
                  // contact links, so it must not be a nest of controls inside
                  // this one. One button, one name.
                  <div key={tmpl.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(tmpl.id)}
                      aria-pressed={isSelected}
                      aria-label={`Choose the ${tmpl.name} template`}
                      className="mk-tile"
                    >
                      <div
                        // inert, not aria-hidden: the preview holds real tel:/mailto:
                        // links, and aria-hidden over focusable content is its own
                        // violation. inert takes them out of BOTH the a11y tree and
                        // the tab order, which is what "this is a picture of a card"
                        // actually means.
                        inert
                        className="rounded-xl sm:rounded-2xl overflow-hidden"
                        style={{
                          // The card's phone/email/website are real tel:/mailto:/https:
                          // links. Inside the selector button they would swallow the
                          // click (tapping a contact row opened a mail client instead
                          // of choosing the template). Letting pointer events pass
                          // through makes the whole card select. Same as
                          // TemplateGallery's grid tiles.
                          pointerEvents: "none",
                        }}
                      >
                        <CardScaler>
                          <Component data={"data" in tmpl ? tmpl.data : onDemoCard({ ...withoutSocials(DEMO_SAMPLE_WITH_PHOTO), photoUrl: DEMO_HEADSHOT_SMALL })} />
                        </CardScaler>
                      </div>

                      <div className="flex items-start gap-2 sm:gap-3 mt-3 sm:mt-4">
                        <div className="min-w-0 flex-1">
                          <p className="mk-h4">{tmpl.name}</p>
                          <p className="mk-body mt-1">{tmpl.tagline}</p>
                        </div>
                        {/* A radio mark, so "which one is chosen" reads at a glance. */}
                        <span aria-hidden="true" className="mk-tile-mark mt-0.5">
                          <svg viewBox="0 0 24 24" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
                        </span>
                      </div>

                      {/* Who it suits: from a tablet up, where there is room for it. */}
                      <p className="mk-sample hidden sm:block">Best for {tmpl.bestFor.join(", ")}</p>
                    </button>
                  </div>
                );
              })}
            </div>
          </Section>
        </div>

        {/* The bar that appears once a template is chosen. The right padding on
            phones keeps "Apply this design" clear of the sales chat launcher
            fixed in the bottom-right corner; data-chat-avoid makes the launcher
            yield if a short window ever puts them together. */}
        {selected && (
          <div className="mk">
            <div className="mk-applybar">
              <div className="max-w-3xl mx-auto flex items-center justify-between gap-4 pr-14 sm:pr-0">
                <div className="min-w-0">
                  <p className="mk-h4 truncate">{selectedTemplate?.name}</p>
                  <p className="mk-muted hidden sm:block">{selectedTemplate?.tagline}</p>
                </div>
                <button type="button" onClick={handleApply} data-chat-avoid="" className="mk-btn mk-btn-primary shrink-0">
                  {saved ? "Opening builder…" : "Apply this design →"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer too, so the page has the same way out as every other page. */}
      <SiteFooter />
    </div>
    </QrAsImages>
  );
}
