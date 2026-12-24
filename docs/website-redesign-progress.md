# Website redesign (December 2026): progress

The plan, "Plain paper, real product", is in `docs/website-plan.md` (Phase 1
audit and plan, approved 2026-12-23). It is kept outside the repo. This file
tracks what is done and what is left. The work is on the `website-redesign`
branch and has not been merged.

## Done

| Step | What | Commits |
|---|---|---|
| 1–5 | Fixes: share images, dead links, contrast and tap targets, true claims, no production fetches | c8466f87, f61be343, 070f850e, 90e74ec1, 08fa3578 |
| | Owner decisions: no "MOST POPULAR" anywhere; demo domains end in `.example` | 1a0035d4, f3574fbf |
| 6 | Design system (`marketing.css`, `site/paper.tsx`) | 0b47ef6a |
| 7 | Nav and footer | 95d7586b |
| 8 | Homepage, plus the review fixes | 9ab633f6 to cecd08d2 |
| 9 | Pricing; Pro never called "unlimited" where a cap applies | cc119e68, c19dc67a |
| 10 | The nine product pages; the app's own "unlimited" wording; Zapier count; Teams line | d53b1092, 5cdfb98a, f771ef75, f6e65177 |
| 11 | The eight /for pages | dec00ca5 |
| 12 | Compare, Templates, About and Contact, FAQ, Press and Why SwiftCard | 4b7320f5 to 93fa810b |
| 13 | SEO pass; KB without the Dot page; the template gallery's layout shift | f1c431cf, 5de78265, 09fb0773 |
| Review | Contact form POST; fictional demo addresses; no unmeasured speed claims; Blog Writer brief | 7903d35a, 99287617, 0bf3e2c2, d569406b |

## Left for later (owner decisions)

- **App Store screenshots, at the next screenshot update** (owner, 2026-12-24):
  - the analytics screenshot's headline "Know who's looking" over-promises.
    A visitor is named only when they share their details. Change the
    headline when the screenshots are next redone;
  - the screenshots also show `lenabrooks.photo` as the sample card's
    website and email, a real-looking domain. Use a `.example` one, like
    the website's demos.
  The press page (`/press`) shows these screenshots, labelled as sample
  data, until then.
- **Proof** (testimonials, press mentions, customer logos, usage numbers):
  left out until real, approved ones exist.
- **The plan cards** (`PlanTierCards`): restyle as a separate step at the end.
- **Four new /for pages** (HVAC and plumbing, consultants and coaches,
  salespeople, small-business owners): after the redesign is approved, each
  with unique content tied to a real workflow.

## Open, needs a yes before it changes

- **The live demo card** (`swiftcard.me/demo-realty`, "See a real card") is a
  database row, and it still shows "1200 Ocean Ave". The seed file
  (`supabase/demo-accounts.sql`) has the fictional address now. The live row
  changes only with a one-row update.
- **The real card page's share text**, "Connect with <name> and save their
  contact instantly." (`src/app/[username]/page.tsx`), is product copy
  outside the marketing pages. The demos no longer say "instantly".
- **The Blog Writer brief's other competitor lines** (`src/lib/crew/blog/market.ts`)
  are older than the compare pages' December 2026 checks. Dot and Linq are fixed.
