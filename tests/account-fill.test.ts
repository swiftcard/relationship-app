import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { readFileSync } from "node:fs";

// Same shape every deployed environment has (token-crypto reads it as hex).
process.env.OAUTH_SECRET ||= "c".repeat(64);
process.env.NEXT_PUBLIC_APP_URL = "https://swiftcard.me";

import {
  ACCOUNT_FILL_MESSAGE,
  accountFillProviders,
  fillFromClaims,
  isFillNonce,
  readAccountFillMessage,
} from "@/lib/account-fill";
import {
  ACCOUNT_FILL_APPLE_RETURN_PATH,
  ACCOUNT_FILL_STATE_PREFIX,
  accountFillPage,
  appleFillAuthorizeUrl,
  decodeJwtClaims,
  googleFillAuthorizeUrl,
  handleAppleFillReturn,
  handleGoogleFillCallback,
  signAccountFillState,
  verifyAccountFillState,
} from "@/lib/account-fill-server";
import { verifyState } from "@/lib/oauth-state";
import { isNativeGoogleLoginState } from "@/lib/native-google-login";

// ── "Continue with Google / Apple" on the share-back forms (owner, 2026-12-22) ──

const NONCE = "AbCdEfGhIjKlMnOpQrStUvWx";
const jwt = (claims: Record<string, unknown>) =>
  `e30.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.sig`;

/** What the callback page would post to the form, read back out of its HTML. */
async function postedMessage(res: Response): Promise<Record<string, unknown> | null> {
  const html = await res.text();
  const m = html.match(/var d=(\{.*?\}),o=/);
  return m ? JSON.parse(m[1]) : null;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("what the provider's answer fills in", () => {
  it("Google: name and email from the ID token", () => {
    expect(fillFromClaims("google", { name: "Janet Walker", email: "Janet@Example.com", email_verified: true })).toEqual({
      provider: "google", name: "Janet Walker", email: "janet@example.com", emailHidden: false,
    });
  });

  it("Google: given + family name when there is no full name", () => {
    expect(fillFromClaims("google", { given_name: "José", family_name: "Müller", email: "j@m.de" }).name).toBe("José Müller");
  });

  it("Apple: the name comes from the one-time user object, the email from the token", () => {
    expect(fillFromClaims("apple", { email: "sam@icloud.com" }, { name: { firstName: "Sam", lastName: "Lee" } })).toEqual({
      provider: "apple", name: "Sam Lee", email: "sam@icloud.com", emailHidden: false,
    });
  });

  it("Apple: a Hide My Email address is left out and flagged, never filled", () => {
    const relay = fillFromClaims("apple", { email: "x7k2@privaterelay.appleid.com", is_private_email: "true" });
    expect(relay).toMatchObject({ email: "", emailHidden: true });
    expect(fillFromClaims("apple", { email: "a@b.co", is_private_email: true })).toMatchObject({ email: "", emailHidden: true });
  });

  it("Apple on a later use: no name, and the form keeps what the visitor typed", () => {
    expect(fillFromClaims("apple", { email: "sam@icloud.com" }).name).toBe("");
  });

  it("drops control characters, caps length, refuses a malformed email", () => {
    const f = fillFromClaims("google", { name: "A\u0000B\nC " + "x".repeat(300), email: "not an email" });
    expect(f.name).not.toMatch(/[\u0000-\u001f]/);
    expect(f.name.length).toBeLessThanOrEqual(100);
    expect(f.email).toBe("");
  });
});

describe("signed state", () => {
  it("round-trips provider and the form's one-time value", () => {
    expect(verifyAccountFillState(signAccountFillState("google", NONCE))).toEqual({ provider: "google", nonce: NONCE });
  });

  it("refuses a tampered or foreign state", () => {
    const s = signAccountFillState("apple", NONCE);
    expect(verifyAccountFillState(`${s.slice(0, -4)}beef`)).toBeNull();
    expect(verifyAccountFillState(s.replace(ACCOUNT_FILL_STATE_PREFIX, "ngl1."))).toBeNull();
    expect(verifyAccountFillState("anything")).toBeNull();
  });

  it("expires after 15 minutes", () => {
    vi.useFakeTimers({ now: new Date("2026-12-22T12:00:00Z") });
    const s = signAccountFillState("google", NONCE);
    vi.setSystemTime(new Date("2026-12-22T12:16:00Z"));
    expect(verifyAccountFillState(s)).toBeNull();
  });

  it("can never pass as a CRM connect or a native sign-in state", () => {
    const s = signAccountFillState("google", NONCE);
    expect(verifyState(s)).toBeNull();
    expect(isNativeGoogleLoginState(s)).toBe(false);
  });

  it("only accepts a URL-safe one-time value of 16 to 64 characters", () => {
    expect(isFillNonce(NONCE)).toBe(true);
    expect(isFillNonce("short")).toBe(false);
    expect(isFillNonce("has space in it 1234")).toBe(false);
  });
});

describe("where each provider is sent", () => {
  beforeEach(() => { process.env.GOOGLE_CLIENT_ID = "gid.apps.googleusercontent.com"; });

  it("Google comes back to the one registered swiftcard.me URI, asks identity only, picks the account every time", () => {
    const u = new URL(googleFillAuthorizeUrl("st"));
    expect(u.origin + u.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(u.searchParams.get("redirect_uri")).toBe("https://swiftcard.me/api/integrations/google/callback");
    expect(u.searchParams.get("scope")!.split(" ").sort()).toEqual(["email", "openid", "profile"]);
    expect(u.searchParams.get("prompt")).toBe("select_account");
    expect(u.searchParams.get("access_type")).toBe("online");
  });

  it("Apple posts back to our own return address with name and email", () => {
    const u = new URL(appleFillAuthorizeUrl("st"));
    expect(u.origin + u.pathname).toBe("https://appleid.apple.com/auth/authorize");
    expect(u.searchParams.get("redirect_uri")).toBe(`https://swiftcard.me${ACCOUNT_FILL_APPLE_RETURN_PATH}`);
    expect(u.searchParams.get("response_mode")).toBe("form_post");
    expect(u.searchParams.get("scope")).toBe("name email");
    expect(u.searchParams.get("client_id")).toBe("me.swiftcard.web");
  });

  it("the Google callback hands account fills off before any CRM work", () => {
    const src = readFileSync("src/app/api/integrations/google/callback/route.ts", "utf8");
    const fill = src.indexOf("isAccountFillState(searchParams.get(\"state\"))");
    expect(fill).toBeGreaterThan(-1);
    expect(fill).toBeLessThan(src.indexOf("verifyState(state"));
    expect(fill).toBeLessThan(src.indexOf("getAdminSupabase()"));
  });
});

describe("the page the window ends on", () => {
  it("posts only to our own origin, never to any page", async () => {
    const html = await accountFillPage({ nonce: NONCE, error: "cancelled" }).text();
    expect(html).toContain('o="https://swiftcard.me"');
    expect(html).not.toMatch(/postMessage\(d,\s*["']\*["']\)/);
  });

  it("says nothing to anyone without a verified request", async () => {
    const html = await accountFillPage(null).text();
    expect(html).not.toContain("postMessage");
    expect(html).not.toContain("BroadcastChannel");
  });

  it("cannot be broken out of by a name", async () => {
    const res = accountFillPage({ nonce: NONCE, fill: { provider: "google", name: "</script><script>alert(1)</script>", email: "", emailHidden: false } });
    const html = await res.text();
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});

describe("Google return leg", () => {
  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = "gid.apps.googleusercontent.com";
    process.env.GOOGLE_CLIENT_SECRET = "gsecret";
  });
  const cb = (q: Record<string, string>) =>
    new Request(`https://swiftcard.me/api/integrations/google/callback?${new URLSearchParams(q)}`);

  it("exchanges the code and fills the form with the account's name and email", async () => {
    const fetchMock = vi.fn(async () => Response.json({ id_token: jwt({ aud: "gid.apps.googleusercontent.com", name: "Janet Walker", email: "janet@example.com" }) }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await handleGoogleFillCallback(cb({ code: "c1", state: signAccountFillState("google", NONCE) }));
    expect(await postedMessage(res)).toEqual({
      type: ACCOUNT_FILL_MESSAGE, n: NONCE, fill: { provider: "google", name: "Janet Walker", email: "janet@example.com", emailHidden: false },
    });
    const body = String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body);
    expect(body).toContain("redirect_uri=https%3A%2F%2Fswiftcard.me%2Fapi%2Fintegrations%2Fgoogle%2Fcallback");
  });

  it("never puts the code or the token in the page", async () => {
    const token = jwt({ aud: "gid.apps.googleusercontent.com", name: "Janet", email: "j@e.co" });
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ id_token: token })));
    const html = await (await handleGoogleFillCallback(cb({ code: "SECRETCODE", state: signAccountFillState("google", NONCE) }))).text();
    expect(html).not.toContain("SECRETCODE");
    expect(html).not.toContain(token);
  });

  it("Cancel at Google is a cancel, not an error", async () => {
    const res = await handleGoogleFillCallback(cb({ error: "access_denied", state: signAccountFillState("google", NONCE) }));
    expect(await postedMessage(res)).toEqual({ type: ACCOUNT_FILL_MESSAGE, n: NONCE, error: "cancelled" });
  });

  it("a failed exchange or a token for another app fills nothing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 400 })));
    expect((await postedMessage(await handleGoogleFillCallback(cb({ code: "c", state: signAccountFillState("google", NONCE) }))))?.error).toBe("failed");
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ id_token: jwt({ aud: "someone-else", name: "X" }) })));
    expect((await postedMessage(await handleGoogleFillCallback(cb({ code: "c", state: signAccountFillState("google", NONCE) }))))?.error).toBe("failed");
  });

  it("an Apple state can't be replayed through Google's leg, nor a forged one", async () => {
    expect(await postedMessage(await handleGoogleFillCallback(cb({ code: "c", state: signAccountFillState("apple", NONCE) })))).toBeNull();
    expect(await postedMessage(await handleGoogleFillCallback(cb({ code: "c", state: `${ACCOUNT_FILL_STATE_PREFIX}x.y` })))).toBeNull();
  });
});

describe("Apple return leg", () => {
  const post = (fields: Record<string, string>) =>
    new Request("https://swiftcard.me/api/account-fill/apple", { method: "POST", body: new URLSearchParams(fields) });

  it("fills the name from the first-time user object and the email from the token", async () => {
    const res = await handleAppleFillReturn(post({
      state: signAccountFillState("apple", NONCE),
      code: "c",
      id_token: jwt({ iss: "https://appleid.apple.com", aud: "me.swiftcard.web", email: "sam@icloud.com" }),
      user: JSON.stringify({ name: { firstName: "Sam", lastName: "Lee" }, email: "sam@icloud.com" }),
    }));
    expect((await postedMessage(res))?.fill).toEqual({ provider: "apple", name: "Sam Lee", email: "sam@icloud.com", emailHidden: false });
  });

  it("refuses a token issued to another app", async () => {
    const res = await handleAppleFillReturn(post({
      state: signAccountFillState("apple", NONCE),
      id_token: jwt({ iss: "https://appleid.apple.com", aud: "com.other.app", email: "x@y.co" }),
    }));
    expect((await postedMessage(res))?.error).toBe("failed");
  });

  it("Cancel at Apple is a cancel", async () => {
    const res = await handleAppleFillReturn(post({ state: signAccountFillState("apple", NONCE), error: "user_cancelled_authorize" }));
    expect((await postedMessage(res))?.error).toBe("cancelled");
  });
});

describe("the form side", () => {
  it("only takes an answer meant for this form", () => {
    const good = { type: ACCOUNT_FILL_MESSAGE, n: NONCE, fill: { provider: "google", name: "Janet", email: "j@e.co", emailHidden: false } };
    expect(readAccountFillMessage(good, NONCE)?.fill?.name).toBe("Janet");
    expect(readAccountFillMessage(good, "SomeOtherFormsValue123")).toBeNull();
    expect(readAccountFillMessage(good, null)).toBeNull();
    expect(readAccountFillMessage({ ...good, type: "other" }, NONCE)).toBeNull();
  });

  it("shows no button in the app, in a social app's browser, or off our own origin", () => {
    const base = { origin: "https://swiftcard.me", appOrigin: "https://swiftcard.me", inAppBrowser: false, native: false, google: true, apple: false };
    expect(accountFillProviders(base)).toEqual(["google"]);
    expect(accountFillProviders({ ...base, apple: true })).toEqual(["google", "apple"]);
    expect(accountFillProviders({ ...base, native: true })).toEqual([]);
    expect(accountFillProviders({ ...base, inAppBrowser: true })).toEqual([]);
    expect(accountFillProviders({ ...base, origin: "https://www.swiftcard.me" })).toEqual([]);
  });

  it("decodes UTF-8 names in a token", () => {
    expect(decodeJwtClaims(jwt({ name: "Zoë Ångström" }))?.name).toBe("Zoë Ångström");
    expect(decodeJwtClaims("not.a")).toBeNull();
  });
});

describe("wired into every share-back form, and it only fills", () => {
  const forms = ["src/components/SaveContactButton.tsx", "src/components/LeadCaptureForm.tsx", "src/components/ConnectButton.tsx"];

  it.each(forms)("%s shows the buttons above the boxes", (file) => {
    expect(readFileSync(file, "utf8")).toMatch(/<AccountFillButtons needed=\{!\(form\.name\.trim\(\) && form\.email\.trim\(\)\)\} onFill=\{applyAccountFill\} \/>/);
  });

  it("the buttons never send anything themselves and load nothing until tapped", () => {
    const src = readFileSync("src/components/AccountFillButtons.tsx", "utf8");
    expect(src).not.toMatch(/\bfetch\(|sendBeacon|<script|accounts\.google\.com|appleid/);
    expect(src).toContain("window.open(\n      `/api/account-fill/start?p=${provider}");
  });

  it("Apple stays off until its return address is registered", () => {
    expect(readFileSync("src/components/AccountFillButtons.tsx", "utf8")).toContain('process.env.NEXT_PUBLIC_APPLE_FILL_ENABLED === "1"');
    expect(readFileSync("src/app/api/account-fill/start/route.ts", "utf8")).toContain('process.env.NEXT_PUBLIC_APPLE_FILL_ENABLED !== "1"');
  });

  it("the privacy policy and the help assistant both describe it", () => {
    expect(readFileSync("src/app/privacy/page.tsx", "utf8")).toContain("Filling a share form with Google or Apple");
    expect(readFileSync("src/lib/knowledge/docs/product.ts", "utf8")).toContain("Continue with Google\\\" fills in their name and email");
  });
});
