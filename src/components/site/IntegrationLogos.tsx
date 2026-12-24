import { INTEGRATIONS } from "./integration-brands";

// Homepage integrations band. The list itself lives in integration-brands.tsx so
// this strip, the /products/integrations grid and the feature copy can never
// again advertise three different sets of tools.

export default function IntegrationLogos() {
  return (
    // Left-aligned with the section's text, like every other row on the page.
    // Centered, a phone wrapped it into an uneven pyramid (review pass,
    // 2026-12-23).
    <div data-integration-logos className="flex flex-wrap items-center justify-start gap-3 sm:gap-4">
      {INTEGRATIONS.map((it) => (
        // Plain paper (2026-12 redesign): a white chip on the warm hairline,
        // no drop shadow.
        <div key={it.name} className="flex items-center gap-2.5 rounded-2xl bg-white px-4 py-3 border border-[var(--mk-line,#E4DDD4)]">
          <span className="w-7 h-7 flex items-center justify-center shrink-0">{it.logo}</span>
          <span className="text-slate-800 text-[0.875rem] font-semibold whitespace-nowrap">{it.name}</span>
        </div>
      ))}
    </div>
  );
}
