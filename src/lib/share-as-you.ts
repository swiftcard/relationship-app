import type { VisitorInfo } from "@/lib/visitor";

/**
 * ── "Share as you": one tap for a visitor who has shared before ─────────────
 *
 * Owner decision 2026-12-22 ("option 1"). Someone who once shared their details
 * on ANY SwiftCard keeps them in their own browser (lib/visitor.ts,
 * getVisitorInfo). When they open a different owner's card or Swift Links page,
 * a sheet offers to share those details with this owner too, already filled in
 * and editable. "Share as <name>" sends exactly what the share-back form sends
 * (/api/leads with visitor_id), so the owner gets a named contact and the
 * visit is credited to them like any share-back.
 *
 * Nothing about the visitor reaches the owner until they tap Share. "Not now"
 * or ✕ sends nothing and they stay anonymous to that owner. The sheet shows
 * once per owner per browser, whatever the answer.
 *
 * This file is the rule book; components/ShareAsYouPrompt.tsx is the sheet.
 */

/** Why the sheet does not show, or null when it may. Each one is pinned by
 *  tests/share-as-you.test.ts. */
export type ShareAsYouBlock =
  /** The owner looking at their own page, the /preview frame, or anywhere
   *  else the page records nothing. */
  | "tracking-suppressed"
  /** No details saved in this browser: they never shared anywhere. */
  | "never-shared"
  /** They already shared with this owner. */
  | "shared-with-owner"
  /** This browser was asked on this owner's pages before. */
  | "asked-before"
  /** They came by this owner's personal link (?ct=) or a link the owner sent
   *  from their saved contact (?shared=1): the owner already has them. */
  | "known-to-owner"
  /** A QR "Scan to save" visit (?save=1): the share-back sheet is about to ask. */
  | "saving"
  /** No person has been seen looking at the page yet (lib/human-gate). */
  | "no-person-yet"
  /** The share-back sheet, the signup popup or another dialog is open, or
   *  opened during this visit. */
  | "other-popup";

export type ShareAsYouState = {
  trackingSuppressed: boolean;
  info: VisitorInfo | null;
  sharedWithOwner: boolean;
  askedBefore: boolean;
  knownToOwner: boolean;
  arrivedToSave: boolean;
  personSeen: boolean;
  otherPopup: boolean;
};

export function shareAsYouBlock(s: ShareAsYouState): ShareAsYouBlock | null {
  if (s.trackingSuppressed) return "tracking-suppressed";
  if (!s.info || !s.info.name.trim() || !s.info.phone.trim()) return "never-shared";
  if (s.sharedWithOwner) return "shared-with-owner";
  if (s.askedBefore) return "asked-before";
  if (s.knownToOwner) return "known-to-owner";
  if (s.arrivedToSave) return "saving";
  if (!s.personSeen) return "no-person-yet";
  if (s.otherPopup) return "other-popup";
  return null;
}

/** The URL this page was opened with says the owner already has this person,
 *  or that a Scan-to-save is under way. Read before CleanShareUrl and the
 *  view tracker strip those parameters from the address bar. */
export function arrivalFlags(search: string): { knownToOwner: boolean; arrivedToSave: boolean } {
  const q = new URLSearchParams(search);
  return { knownToOwner: q.has("ct") || q.get("shared") === "1", arrivedToSave: q.get("save") === "1" };
}

const ASKED_KEY = "swiftcard_share_prompt"; // { [ownerSlug]: epoch ms }

export function askedBefore(owner: string): boolean {
  if (!owner || typeof window === "undefined") return false;
  try {
    return !!JSON.parse(localStorage.getItem(ASKED_KEY) ?? "{}")[owner];
  } catch {
    return false;
  }
}

/** Written when the sheet SHOWS (and when the owner turns out to know them
 *  already), so it never shows on this owner's pages in this browser again,
 *  whether the answer was Share, Not now, ✕ or closing the tab. */
export function markAsked(owner: string): void {
  if (!owner || typeof window === "undefined") return;
  try {
    const map = JSON.parse(localStorage.getItem(ASKED_KEY) ?? "{}");
    map[owner] = Date.now();
    localStorage.setItem(ASKED_KEY, JSON.stringify(map));
  } catch { /* private mode: it can't be remembered, and can't nag either, since info can't be read */ }
}

/** The first word of their name, for "Share as Janet". */
export function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

/** The body /api/leads gets — the share-back form's, field for field. */
export function shareAsYouBody(opts: { form: VisitorInfo; cardOwner: string; visitorId: string; source: string }) {
  return {
    name: opts.form.name.trim(),
    phone: opts.form.phone.trim(),
    email: opts.form.email.trim() || null,
    card_owner: opts.cardOwner,
    visitor_id: opts.visitorId,
    source: opts.source,
  };
}
