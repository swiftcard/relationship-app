import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";
import { NOINDEX_PATHS } from "./src/lib/robots-paths";

// Security headers applied to every response. Deliberately conservative so
// nothing legitimate breaks:
//  - HSTS forces HTTPS (the site is HTTPS-only on Vercel already).
//  - X-Frame-Options + CSP frame-ancestors block clickjacking — no other site
//    can iframe SwiftCard (e.g. overlaying a fake "Save Contact" on a public
//    card page). `frame-ancestors 'self'` is the ONLY CSP directive set, so it
//    can't break script/style/third-party loading (Stripe, Google, Supabase).
//  - nosniff stops MIME-type confusion attacks.
//  - Referrer-Policy trims what we leak to outbound links.
//  - Permissions-Policy allows same-origin camera (the card scanner needs it)
//    and geolocation, disables microphone, and opts out of the Topics API.
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // base-uri and object-src (2026-11-15) close two classic injection routes
  // (a planted <base> tag re-pointing every relative link, and plugin embeds)
  // and touch nothing the app uses: it has no <base>, <object> or <embed>.
  // Still no script-src/style-src/connect-src, on purpose (see above).
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self), browsing-topics=()" },
  // Stops Flash/Acrobat-era clients reading the site through a cross-domain
  // policy file. Nothing serves one; this says so explicitly.
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  // Deliberately NOT set: Cross-Origin-Opener-Policy (the Google and LinkedIn
  // sign-in windows talk back to the page that opened them) and a full
  // script/connect CSP (Stripe, Google, Supabase, PostHog, Sentry and the two
  // app WebViews would each need allow-listing, and it cannot be tested
  // without production). tests/security-pass-2026-11-15.test.ts pins this list.
];

const nextConfig: NextConfig = {
  // ── Client router cache ────────────────────────────────────────────────────
  //
  // `dynamic` defaults to 0 in Next 15+, and every portal page is dynamic (each
  // one reads the session). So Home → Contacts → Home re-fetched and re-rendered
  // the dashboard from the server BOTH ways, showing a full skeleton each time.
  // Tab switching could never feel instant, which is most of what "the app
  // doesn't feel native" actually is.
  //
  // 30s, not longer: these screens show leads and view counts, and a stale
  // contact list is its own bug. 30 seconds covers the real pattern — bouncing
  // between tabs while doing one thing — and anything older refetches. Newly
  // captured leads still arrive immediately, because the capture path pushes a
  // notification rather than relying on the list being fresh.
  //
  // Back/forward is unaffected by this setting (Next always restores those from
  // cache to preserve scroll position), so this only changes forward taps.
  experimental: {
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  // The per-card preview route draws the brand picture (lib/brand-og) at
  // request time when a card can't be shown, reading these from public/.
  // public/ is not part of a function bundle unless named here.
  outputFileTracingIncludes: {
    "/card/[username]/opengraph-image": ["./public/og/**", "./public/brand-icon-192.png"],
    // Card Builder's server runs use the project commands as their rules (lib/card-builder-jobs/llm.ts).
    "/api/card-builder/worker": ["./.claude/commands/build-card.md", "./.claude/commands/find-offices.md", "./.claude/agents/opener-judge.md"],
    "/api/card-builder/follow-ups": ["./.claude/commands/build-card.md"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Private app and one-off pages stay out of search even when linked:
      // robots.txt only stops crawling, not indexing. See src/lib/robots-paths.ts.
      ...NOINDEX_PATHS.map((p) => ({ source: `${p}/:path*`, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] })),
    ];
  },
  async redirects() {
    return [
      // Canonicalize the domain: send www.swiftcard.me → apex so search engines
      // don't index two copies of every page. 308 keeps the method + is cached.
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.swiftcard.me" }],
        destination: "https://swiftcard.me/:path*",
        permanent: true,
      },
      // swiftcard.app is ours too (registered at Porkbun, attached to this
      // Vercel project 2026-06-24) but its DNS pointed at an old Google-hosted
      // vCard prototype until 2026-09-23. Once it points here, it must be a
      // redirect, not a second copy of every page under a different name.
      {
        source: "/:path*",
        has: [{ type: "host", value: "swiftcard.app" }],
        destination: "https://swiftcard.me/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.swiftcard.app" }],
        destination: "https://swiftcard.me/:path*",
        permanent: true,
      },
      // Legacy card URLs: /card/<username> → /<username> (canonical since
      // 2026-08-19). Every /card/ link ever printed, written to an NFC tag, put
      // in a Wallet pass or an email signature keeps working forever. As a rule
      // here it is answered at the edge; as a page (app/card/[username]/page.tsx,
      // kept only as a fallback) every scan paid a serverless render — a cold
      // start, ~2 s of blank screen — before the 308 was even sent (audit P-03).
      // The query string (?source=qr_code and friends) is carried over by Next
      // itself. One segment only, so /card/<u>/opengraph-image, which mail
      // clients and unfurl caches hold directly, still serves its picture.
      {
        source: "/card/:username",
        destination: "/:username",
        permanent: true,
      },
      // /signup is the most-guessed URL for a product like this; land it on the
      // real card-creation flow instead of a 404.
      {
        source: "/signup",
        destination: "/cards/new",
        permanent: false,
      },
      // The settings hub lives at /settings/flows — a slug that names one of its
      // seven sections rather than the page. Nothing in the product links to a
      // bare /settings, but it is the obvious thing to type or to guess from the
      // breadcrumb, and it 404'd (audit 2026-09-29). Not permanent: the hub may
      // yet move to /settings itself, and a cached 308 would outlive the fix.
      {
        source: "/settings",
        destination: "/settings/flows",
        permanent: false,
      },
      // The Dot comparison page is down: every line on it was about Dot, and
      // Dot's own site could not be read to check them (owner, 2026-12-24:
      // "remove anything you can't verify"). Anyone holding the old link gets
      // the comparison hub. Not permanent: the page can come back once its
      // facts have been checked on dot.cards, and a cached 308 would outlive that.
      {
        source: "/compare/dot-alternative",
        destination: "/compare",
        permanent: false,
      },
    ];
  },
};

// ── Sentry build integration (monitoring only) ───────────────────────────────
//
// Wraps the config above WITHOUT altering it: every header and redirect is
// unchanged. All this adds is build-time source-map handling so a minified
// production stack trace maps back to real source.
//
// The build must never fail because monitoring isn't configured. Source-map
// upload needs SENTRY_AUTH_TOKEN, which only exists on Vercel — so it's gated on
// the token being present. Without it (local builds, forks, CI) the wrapper is a
// pass-through and `next build` behaves exactly as before.
const uploadSourceMaps = !!process.env.SENTRY_AUTH_TOKEN && !!process.env.SENTRY_ORG && !!process.env.SENTRY_PROJECT;

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,

  // Don't turn the build log into noise; errors still surface.
  silent: true,
  telemetry: false,

  // Skip the upload step entirely when unconfigured, rather than letting the
  // plugin try and warn on every single build.
  sourcemaps: { disable: !uploadSourceMaps },

  // Source maps are uploaded to Sentry, then deleted from the deployed output so
  // they are never publicly served — readable traces for us, not for everyone.
  widenClientFileUpload: true,

  // Tree-shake the SDK's own debug logger out of the client bundle (webpack
  // builds; `disableLogger` was the deprecated spelling the build warned about).
  // Turbopack ignores this; what keeps the browser SDK small there is the
  // named re-export in src/lib/sentry-client-sdk.ts (audit P-02).
  webpack: { treeshake: { removeDebugLogging: true } },
});
