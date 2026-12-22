/**
 * ── "Continue with Google / Apple" on the share-back forms ──────────────────
 *
 * Owner decision 2026-12-22: a visitor who is about to share their details
 * back (the Save Contact sheet, the card's "Share My Info" form, the Swift
 * Links "Connect" form) can fill their name and email from their Google or
 * Apple account instead of typing them.
 *
 * It is a FILL, never a send and never a sign-in:
 *   - nothing loads from Google or Apple until the visitor taps a button (no
 *     script on the card page, so Google never learns who opened which card);
 *   - the tap opens a small window on our own /api/account-fill/start, which
 *     goes on to Google or Apple; their answer comes back to our callback, which
 *     hands the name and email to the form that opened it and closes;
 *   - nothing is stored and nothing reaches the card owner until the visitor
 *     taps the form's own Share button, exactly as when they type;
 *   - no SwiftCard account is made (Supabase is never involved).
 *
 * This file is shared by the browser and the server, so it holds only plain
 * data rules. Signing, token exchange and the callback page live in
 * account-fill-server.ts.
 */

/** `type` on every message the callback window sends to the form. */
export const ACCOUNT_FILL_MESSAGE = "sc-account-fill";
/** BroadcastChannel name: the second way back, for when the provider's pages
 *  cut the popup's link to its opener (window.opener comes back null). */
export const ACCOUNT_FILL_CHANNEL = "sc-account-fill";

export type AccountFillProvider = "google" | "apple";

export type AccountFill = {
  provider: AccountFillProvider;
  /** Empty when the provider gave none (Apple sends a name only the first
   *  time someone uses Apple with SwiftCard). */
  name: string;
  /** Empty when there was none, or when Apple gave a Hide My Email address. */
  email: string;
  /** Apple gave a private relay address. It is left out on purpose: Apple
   *  only forwards mail from senders the app registered, so a card owner
   *  writing from their own inbox would bounce. */
  emailHidden: boolean;
};

export type AccountFillError = "cancelled" | "failed" | "unavailable";

export type AccountFillMessage = {
  type: typeof ACCOUNT_FILL_MESSAGE;
  /** The one-time value the form put on /start. A message that doesn't carry
   *  the form's own value is ignored. */
  n: string;
  fill?: AccountFill;
  error?: AccountFillError;
};

export function isAccountFillProvider(v: unknown): v is AccountFillProvider {
  return v === "google" || v === "apple";
}

/** The form's one-time value: URL-safe, 16 to 64 characters. */
export function isFillNonce(v: unknown): v is string {
  return typeof v === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(v);
}

export function isAppleRelayEmail(email: string): boolean {
  return /@privaterelay\.appleid\.com$/i.test(email.trim());
}

const NAME_MAX = 100;
const EMAIL_MAX = 254;

function cleanName(v: unknown): string {
  if (typeof v !== "string") return "";
  return v
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX);
}

function cleanEmail(v: unknown): string {
  if (typeof v !== "string") return "";
  const e = v.trim().toLowerCase();
  if (e.length > EMAIL_MAX || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return "";
  return e;
}

type AppleUser = { name?: { firstName?: unknown; lastName?: unknown } | null; email?: unknown } | null | undefined;

/**
 * Turn what the provider returned into the two form values.
 *  - Google: the ID token's `name` (or given + family name) and `email`.
 *  - Apple: the name comes only in the one-time `user` object; the email is
 *    in the ID token. A relay address (or `is_private_email`) is left out.
 */
export function fillFromClaims(
  provider: AccountFillProvider,
  claims: Record<string, unknown>,
  appleUser?: AppleUser,
): AccountFill {
  let name = "";
  let rawEmail: unknown = claims.email;
  if (provider === "google") {
    name = cleanName(claims.name) || cleanName([claims.given_name, claims.family_name].filter((p) => typeof p === "string").join(" "));
  } else {
    const n = appleUser?.name;
    name = cleanName([n?.firstName, n?.lastName].filter((p) => typeof p === "string").join(" "));
    if (!rawEmail && appleUser?.email) rawEmail = appleUser.email;
  }
  let email = cleanEmail(rawEmail);
  const flaggedPrivate = claims.is_private_email === true || claims.is_private_email === "true";
  const emailHidden = provider === "apple" && (flaggedPrivate || (!!email && isAppleRelayEmail(email)));
  if (emailHidden) email = "";
  return { provider, name, email, emailHidden };
}

/** Validate a message from the callback window. Null unless it is ours and
 *  answers THIS form's request (its one-time value). */
export function readAccountFillMessage(data: unknown, nonce: string | null | undefined): AccountFillMessage | null {
  if (!nonce || !data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (d.type !== ACCOUNT_FILL_MESSAGE || d.n !== nonce) return null;
  if (d.error === "cancelled" || d.error === "failed" || d.error === "unavailable") {
    return { type: ACCOUNT_FILL_MESSAGE, n: nonce, error: d.error };
  }
  const f = d.fill as Record<string, unknown> | undefined;
  if (!f || !isAccountFillProvider(f.provider)) return null;
  return {
    type: ACCOUNT_FILL_MESSAGE,
    n: nonce,
    fill: {
      provider: f.provider,
      name: cleanName(f.name),
      email: cleanEmail(f.email),
      emailHidden: f.emailHidden === true,
    },
  };
}

/** Social apps' own browsers: Google refuses sign-in inside them, and a popup
 *  there has no reliable way back to the page. Kept in step with
 *  lib/in-app-browser.ts, which the component passes in. */
export function accountFillProviders(env: {
  /** This page's origin. */
  origin: string;
  /** The deployment's own origin (NEXT_PUBLIC_APP_URL). The callback is on
   *  that origin and answers only it, so the buttons show only there. */
  appOrigin: string;
  inAppBrowser: boolean;
  /** The iOS app's web view: no popups, and it has its own sign-in flows. */
  native: boolean;
  google: boolean;
  apple: boolean;
}): AccountFillProvider[] {
  if (env.native || env.inAppBrowser || env.origin !== env.appOrigin) return [];
  const out: AccountFillProvider[] = [];
  if (env.google) out.push("google");
  if (env.apple) out.push("apple");
  return out;
}
