import { createHmac, timingSafeEqual } from "node:crypto";
import { appUrl } from "@/lib/app-url";
import { GOOGLE_AUTH_URL, GOOGLE_TOKEN_URL, NATIVE_GOOGLE_REDIRECT_PATH } from "@/lib/native-google-login";
import {
  ACCOUNT_FILL_CHANNEL,
  ACCOUNT_FILL_MESSAGE,
  fillFromClaims,
  isAccountFillProvider,
  isFillNonce,
  type AccountFillError,
  type AccountFill,
  type AccountFillProvider,
} from "@/lib/account-fill";

/**
 * Server half of "Continue with Google / Apple" on the share-back forms. The
 * design and the promises it keeps are in lib/account-fill.ts.
 *
 * WHERE EACH PROVIDER COMES BACK
 *  - Google returns to /api/integrations/google/callback, the one swiftcard.me
 *    redirect URI registered on the Google OAuth client (native sign-in lands
 *    there too, see native-google-login.ts). That route hands any state that
 *    starts with ACCOUNT_FILL_STATE_PREFIX to handleGoogleFillCallback before it
 *    touches CRM work. No Google console change is needed.
 *  - Apple returns to /api/account-fill/apple as a form POST. That address has
 *    to be added as a Return URL on the Services ID in Apple Developer, which is
 *    why the Apple button stays hidden until NEXT_PUBLIC_APPLE_FILL_ENABLED=1.
 *
 * Server-only: it reads OAUTH_SECRET and GOOGLE_CLIENT_SECRET.
 */

/** Marks a `state` as an account fill. Three dot-separated parts, so the CRM
 *  connect's verifyState() (exactly two) and the native login's prefix check
 *  both refuse it. */
export const ACCOUNT_FILL_STATE_PREFIX = "afill1.";

export const ACCOUNT_FILL_GOOGLE_REDIRECT_PATH = NATIVE_GOOGLE_REDIRECT_PATH;
export const ACCOUNT_FILL_APPLE_RETURN_PATH = "/api/account-fill/apple";
export const APPLE_AUTH_URL = "https://appleid.apple.com/auth/authorize";

/** Identity only: non-sensitive scopes, so Google shows no "unverified app"
 *  screen. */
export const ACCOUNT_FILL_GOOGLE_SCOPES = "openid email profile";

/** The Services ID that signs SwiftCard users in with Apple on the web. */
export function appleFillClientId(): string {
  return process.env.APPLE_FILL_CLIENT_ID || "me.swiftcard.web";
}

const STATE_MAX_AGE_MS = 15 * 60 * 1000;
// Domain separation: OAUTH_SECRET also signs CRM connect and native login
// states. A state minted for one purpose never verifies for another.
const STATE_DOMAIN = "swiftcard.account-fill.state.v1|";

function sign(payload: string): string {
  const secret = process.env.OAUTH_SECRET || "";
  if (!secret) throw new Error("OAUTH_SECRET missing, refusing to sign an account-fill state");
  return createHmac("sha256", secret).update(STATE_DOMAIN + payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function isAccountFillState(state: string | null | undefined): boolean {
  return typeof state === "string" && state.startsWith(ACCOUNT_FILL_STATE_PREFIX);
}

export function signAccountFillState(provider: AccountFillProvider, nonce: string): string {
  const payload = `${provider}.${nonce}.${Date.now()}`;
  return `${ACCOUNT_FILL_STATE_PREFIX}${Buffer.from(payload).toString("base64url")}.${sign(payload)}`;
}

/** The provider and the form's one-time value, or null if forged or expired. */
export function verifyAccountFillState(state: string | null | undefined): { provider: AccountFillProvider; nonce: string } | null {
  if (!isAccountFillState(state)) return null;
  const parts = (state as string).slice(ACCOUNT_FILL_STATE_PREFIX.length).split(".");
  if (parts.length !== 2) return null;
  let payload: string;
  try {
    payload = Buffer.from(parts[0], "base64url").toString("utf8");
    if (!safeEqual(sign(payload), parts[1])) return null;
  } catch {
    return null;
  }
  const [provider, nonce, ts] = payload.split(".");
  const at = Number(ts);
  if (!isAccountFillProvider(provider) || !isFillNonce(nonce) || !Number.isFinite(at)) return null;
  if (Date.now() - at > STATE_MAX_AGE_MS || at > Date.now() + 60_000) return null;
  return { provider, nonce };
}

/** The claims of a JWT, unverified. See the two callers for why that is enough. */
export function decodeJwtClaims(jwt: string | null | undefined): Record<string, unknown> | null {
  if (typeof jwt !== "string") return null;
  const parts = jwt.split(".");
  if (parts.length !== 3) return null;
  try {
    const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    return claims && typeof claims === "object" && !Array.isArray(claims) ? (claims as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function googleFillAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    redirect_uri: `${appUrl()}${ACCOUNT_FILL_GOOGLE_REDIRECT_PATH}`,
    response_type: "code",
    scope: ACCOUNT_FILL_GOOGLE_SCOPES,
    // The visitor picks the account every time: a phone already signed in to
    // someone else's Google must never fill in that person.
    prompt: "select_account",
    access_type: "online",
    state,
  });
  return `${GOOGLE_AUTH_URL}?${params}`;
}

export function appleFillAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: appleFillClientId(),
    redirect_uri: `${appUrl()}${ACCOUNT_FILL_APPLE_RETURN_PATH}`,
    response_type: "code id_token",
    // Apple requires form_post whenever name or email is asked for.
    response_mode: "form_post",
    scope: "name email",
    state,
  });
  return `${APPLE_AUTH_URL}?${params}`;
}

/** JSON that is safe inside an inline <script>. */
function scriptJson(v: unknown): string {
  return JSON.stringify(v)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * The page the popup ends on. With a verified request it hands the result to
 * the form that opened it (to our own origin only, never "*"), over
 * window.opener and a same-origin BroadcastChannel, then closes itself.
 * Without one (`answer` null) it says nothing to anyone.
 */
export function accountFillPage(answer: { nonce: string; fill?: AccountFill; error?: AccountFillError } | null): Response {
  const origin = new URL(appUrl()).origin;
  const message = answer
    ? { type: ACCOUNT_FILL_MESSAGE, n: answer.nonce, ...(answer.fill ? { fill: answer.fill } : { error: answer.error ?? "failed" }) }
    : null;
  const script = message
    ? `<script>(function(){var d=${scriptJson(message)},o=${scriptJson(origin)};` +
      `try{if(window.opener)window.opener.postMessage(d,o)}catch(e){}` +
      `try{var c=new BroadcastChannel(${scriptJson(ACCOUNT_FILL_CHANNEL)});c.postMessage(d);c.close()}catch(e){}` +
      `setTimeout(function(){window.close()},150)})()</script>`
    : "";
  const html =
    `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">` +
    `<title>SwiftCard</title></head>` +
    `<body style="margin:0;padding:56px 24px;text-align:center;font:15px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#334155;background:#FAF7F2">` +
    `<p style="margin:0">All set. You can close this window and go back to the card.</p>${script}</body></html>`;
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
}

/**
 * Google's return leg. The ID token comes straight from Google's token
 * endpoint, over TLS, in exchange for the code and our client secret, so its
 * claims are Google's own (OpenID Connect Core §3.1.3.7). The name and email
 * go into the page for the form and nowhere else: nothing is stored or logged.
 */
export async function handleGoogleFillCallback(request: Request): Promise<Response> {
  const q = new URL(request.url).searchParams;
  const st = verifyAccountFillState(q.get("state"));
  if (!st || st.provider !== "google") return accountFillPage(null);
  const nonce = st.nonce;

  const error = q.get("error");
  if (error === "access_denied") return accountFillPage({ nonce, error: "cancelled" });
  const code = q.get("code");
  if (error || !code) return accountFillPage({ nonce, error: "failed" });

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return accountFillPage({ nonce, error: "unavailable" });

  let idToken: string | undefined;
  try {
    const res = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl()}${ACCOUNT_FILL_GOOGLE_REDIRECT_PATH}`,
        grant_type: "authorization_code",
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.warn("[account-fill] google token exchange failed:", res.status);
      return accountFillPage({ nonce, error: "failed" });
    }
    ({ id_token: idToken } = (await res.json()) as { id_token?: string });
  } catch {
    console.warn("[account-fill] google token exchange threw");
    return accountFillPage({ nonce, error: "failed" });
  }

  const claims = decodeJwtClaims(idToken);
  if (!claims || claims.aud !== clientId) return accountFillPage({ nonce, error: "failed" });
  return accountFillPage({ nonce, fill: fillFromClaims("google", claims) });
}

/**
 * Apple's return leg, a form POST from the visitor's own browser. The ID token
 * is read but its signature is not checked, on purpose: the result only fills
 * boxes in that same visitor's form, which they could type anything into, and
 * it is never stored or trusted. The checks below only stop a token meant for
 * another app from filling the form.
 */
export async function handleAppleFillReturn(request: Request): Promise<Response> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return accountFillPage(null);
  }
  const field = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : "";
  };
  const st = verifyAccountFillState(field("state"));
  if (!st || st.provider !== "apple") return accountFillPage(null);
  const nonce = st.nonce;

  const error = field("error");
  if (error) return accountFillPage({ nonce, error: error === "user_cancelled_authorize" ? "cancelled" : "failed" });

  const claims = decodeJwtClaims(field("id_token"));
  if (!claims || claims.iss !== "https://appleid.apple.com" || claims.aud !== appleFillClientId()) {
    return accountFillPage({ nonce, error: "failed" });
  }
  let user: unknown = null;
  try {
    user = field("user") ? JSON.parse(field("user")) : null;
  } catch {
    user = null;
  }
  return accountFillPage({ nonce, fill: fillFromClaims("apple", claims, user as Parameters<typeof fillFromClaims>[2]) });
}
