import { APP_STORE_URL, APP_STORE_WRITE_REVIEW_URL } from "@/lib/app-store";
import RateUsLink from "@/components/RateUsLink";
import { Section, SectionHeader } from "@/components/site/paper";
import {
  fetchAppStoreReviews,
  fetchAppStoreRating,
  MIN_DISPLAY_RATING,
} from "@/lib/app-store-reviews";

// Displays REAL App Store reviews (Apple's public RSS feed), filtered to
// MIN_DISPLAY_RATING and up — owner, 2026-09-22: "I only want the Apple reviews
// that are 4.5 stars or higher to show up", plus "a place for users to just
// leave a review too". Renders NOTHING when there are no reviews to show, so
// it stays invisible until the app has some, and never shows an invented
// rating/count. Async server component: both fetches are cached (1h) in the lib.
//
// The score beside the heading is APPLE'S OWN lifetime average and rating
// count, not the average of the cards below — averaging a set we filtered to
// the top would print 5.0 whatever the app's real score was. Featuring a
// selection is fine; misstating the score is what FTC 16 CFR Part 465 forbids,
// so the selection is disclosed in one line under the grid.

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true" fill={n <= rating ? "#B45309" : "none"} stroke={n <= rating ? "#B45309" : "#94a3b8"} strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.5l2.36 4.78 5.28.77-3.82 3.72.9 5.26L11.48 15.5 6.76 18l.9-5.26L3.84 9.05l5.28-.77 2.36-4.78z" />
        </svg>
      ))}
    </span>
  );
}

export default async function AppStoreReviews() {
  // Two independent public endpoints — no reason to wait for one before the
  // other, and a failure in either must not take the section down.
  const [reviews, rating] = await Promise.all([
    fetchAppStoreReviews(12),
    fetchAppStoreRating(),
  ]);
  if (!reviews.length) return null; // pre-launch / nothing at the threshold → render nothing

  return (
    // On plain paper since the 2026-12 redesign (step 12): it sits inside the
    // page's .mk wrapper on /testimonials, its only consumer.
    <Section id="app-store-reviews" labelledBy="reviews-title">
      <SectionHeader id="reviews-title" label="From the App Store" title="What people say on the App Store." />
      {rating && (
        <p className="mk-body mt-4 flex flex-wrap items-center gap-2">
          <Stars rating={Math.round(rating.average)} />
          <span>
            <span className="font-semibold text-[var(--mk-ink)]">{rating.average.toFixed(1)}</span>
            {" on the App Store, across "}
            {rating.count === 1 ? "1 rating" : `${rating.count} ratings`}.
          </span>
        </p>
      )}

      <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {reviews.map((r) => (
          <li key={r.id} className="mk-panel">
            <Stars rating={r.rating} />
            {r.title && <p className="mk-h4 mt-3">{r.title}</p>}
            <p className="mk-body mt-2 flex-1 whitespace-pre-line line-clamp-6">{r.body}</p>
            <p className="mk-sample !mt-4">{r.author}, on the App Store</p>
          </li>
        ))}
      </ul>

      {/* The disclosure. The cards above are a selection, and this says so in
          the same breath as where the score came from. Without it, a filtered
          wall of five stars next to a number reads as "this is everything",
          which is the misrepresentation the rule is about. */}
      <p className="mk-body mt-8 max-w-2xl">
        Reviews written on the App Store, shown here when they&apos;re rated {MIN_DISPLAY_RATING} stars or
        higher{rating ? ". The score above is Apple's own, across every rating the app has received" : ""}.
      </p>

      {/* Leave a review. RateUsLink is the one web "rate us" control (owner,
          2026-09-22: the reviews page is another place people can review):
          straight to Apple's review form on iPhone/iPad/Mac, the listing's
          web page elsewhere with a "Best on iPhone" tip, and every tap
          counted as cta rate_us / reviews_page. See lib/rate-us.ts. */}
      {APP_STORE_WRITE_REVIEW_URL && (
        // sc-apple-only: the panel is "write a review on the App Store", so
        // an Android browser gets none of it (globals.css, data-sc-os); the
        // reviews above stay — they are just what people said.
        <div className="sc-apple-only mk-panel mt-10 max-w-2xl">
          <p className="mk-h4">Used SwiftCard? Leave a review.</p>
          <p className="mk-body mt-2">
            It posts under your App Store name, and it helps other people find SwiftCard.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <RateUsLink placement="reviews_page" className="mk-btn mk-btn-primary">
              Write a review
            </RateUsLink>
            {APP_STORE_URL && (
              <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className="mk-btn mk-btn-secondary">
                Read more on the App Store
              </a>
            )}
          </div>
        </div>
      )}
    </Section>
  );
}
