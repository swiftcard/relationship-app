// ── What counts as ONE visit ─────────────────────────────────────────────────
//
// The same visitor touching the same card again inside this window is the same
// visit: a reload, a back-navigation, a double-fired tracker, a retried fetch.
// Beyond it, a return is a GENUINE REPEAT VIEW and records (and notifies) as
// its own event — an owner watching for repeat interest must see it.
//
// This one constant is shared by every layer that dedupes a view — the client
// tracker's re-fire guard, lib/record-view's row dedup, /api/card-events' event dedup
// (which is also what gates the owner's notification) — so "one visit" means
// the same thing everywhere and the dashboard, the CRM timeline, and the push
// can never disagree about whether a view happened.
//
// The card_views race-backstop unique index buckets on this same width
// (supabase/view-visit-window.sql) — change one, change both.
export const VIEW_VISIT_WINDOW_MS = 30 * 60 * 1000;

// ── The visit that leads up to a share ───────────────────────────────────────
//
// Someone scans the QR, looks around, taps Save Contact, then sends the
// share-back form. Everything that browser did on the owner's cards in this
// long before the form is the same person's visit, so it is credited to the
// contact they just became: stamped at the share (lib/known-contact
// stampShareVisit) and read back with the same window by the contact's
// timeline (/api/card-events GET), Recent visits (lib/recent-visits) and the
// Office contact drawer (lib/office-contact-detail). It was four separate
// copies of `2 * 60 * 60 * 1000` until 2026-12-21; one changed alone would
// make the timeline and Recent visits disagree about whose visit it was.
//
// A per-contact link (bound_via "link") gets no lead-in: it is evidence only
// from the moment it was opened.
export const SHARE_LEAD_IN_MS = 2 * 60 * 60 * 1000;
