"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { detectNativeApp } from "@/lib/platform";
import { isSocialInAppBrowser } from "@/lib/in-app-browser";
import {
  ACCOUNT_FILL_CHANNEL,
  accountFillProviders,
  readAccountFillMessage,
  type AccountFill,
  type AccountFillProvider,
} from "@/lib/account-fill";

// "Continue with Google / Apple" above a share-back form: fills the visitor's
// name and email from their account. A fill, never a send and never a sign-in:
// nothing loads from Google or Apple until a button is tapped, and nothing
// leaves the form until the visitor taps its own Share button (see
// lib/account-fill.ts for the whole design).

// Next writes these values into the bundle at build time (each one has to be
// spelled out in full for that to happen). The try is for bundles made
// without Next, like the render tests', where `process` does not exist: there
// the buttons simply don't show, instead of the whole form failing to load.
const { APP_ORIGIN, GOOGLE_ON, APPLE_ON } = (() => {
  try {
    return {
      APP_ORIGIN: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://swiftcard.me").origin,
      GOOGLE_ON: !!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
      // Off until Apple Developer lists our return address on the Services ID
      // (lib/account-fill-server.ts). The start route checks the same switch.
      APPLE_ON: process.env.NEXT_PUBLIC_APPLE_FILL_ENABLED === "1",
    };
  } catch {
    return { APP_ORIGIN: "https://swiftcard.me", GOOGLE_ON: false, APPLE_ON: false };
  }
})();

const LABEL: Record<AccountFillProvider, string> = { google: "Google", apple: "Apple" };

// Which buttons this browser gets, as a string so the snapshot is stable.
// Server render: none, so the markup never depends on the user agent.
const noSubscribe = () => () => {};
function providersSnapshot(): string {
  return accountFillProviders({
    origin: window.location.origin,
    appOrigin: APP_ORIGIN,
    inAppBrowser: isSocialInAppBrowser(navigator.userAgent),
    native: detectNativeApp(),
    google: GOOGLE_ON,
    apple: APPLE_ON,
  }).join(",");
}

function oneTimeValue(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export default function AccountFillButtons({
  needed,
  onFill,
}: {
  /** Read once, when the form opens: false when the form already holds a
   *  name and an email (shared before), so the buttons don't show. Read once
   *  so they never vanish under the visitor's fingers as they type. */
  needed: boolean;
  /** The values to put in the form. Empty strings mean "leave as is". */
  onFill: (fill: AccountFill) => void;
}) {
  const [offered] = useState(needed);
  const list = useSyncExternalStore(noSubscribe, providersSnapshot, () => "");
  const providers = (list ? list.split(",") : []) as AccountFillProvider[];
  const [busy, setBusy] = useState<AccountFillProvider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filled, setFilled] = useState<AccountFill | null>(null);
  const pending = useRef<{ n: string; provider: AccountFillProvider; win: Window } | null>(null);
  const onFillRef = useRef(onFill);
  useEffect(() => { onFillRef.current = onFill; }, [onFill]);

  useEffect(() => {
    function handle(data: unknown) {
      const p = pending.current;
      const msg = readAccountFillMessage(data, p?.n);
      if (!p || !msg) return;
      // Both ways back can deliver the same answer; the first one wins.
      pending.current = null;
      setBusy(null);
      if (msg.fill) {
        setError(null);
        setFilled(msg.fill);
        onFillRef.current(msg.fill);
        return;
      }
      if (msg.error === "cancelled") return;
      setError(
        msg.error === "unavailable"
          ? `${LABEL[p.provider]} isn't available right now. Type your details below.`
          : `Couldn't get your details from ${LABEL[p.provider]}. Type them below instead.`,
      );
    }
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      handle(e.data);
    }
    window.addEventListener("message", onMessage);
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(ACCOUNT_FILL_CHANNEL);
      channel.onmessage = (e) => handle(e.data);
    } catch {
      channel = null;
    }
    return () => {
      window.removeEventListener("message", onMessage);
      channel?.close();
    };
  }, []);

  // The visitor closed the window without finishing: give the button back.
  // `pending` is kept, so an answer that still arrives (over the channel,
  // when the provider cut the window's link to this page and it only LOOKS
  // closed from here) still fills the form.
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => {
      if (pending.current?.win.closed) setBusy(null);
    }, 700);
    return () => clearInterval(t);
  }, [busy]);

  function start(provider: AccountFillProvider) {
    if (busy) return;
    setError(null);
    const n = oneTimeValue();
    // Opened in the tap itself, so no browser treats it as an unasked popup.
    const win = window.open(
      `/api/account-fill/start?p=${provider}&n=${encodeURIComponent(n)}`,
      "sc-account-fill",
      "popup=yes,width=480,height=680",
    );
    if (!win) {
      setError("Your browser blocked the sign-in window. Type your details below.");
      return;
    }
    pending.current = { n, provider, win };
    setBusy(provider);
  }

  if (!offered || providers.length === 0) return null;

  if (filled) {
    const from = LABEL[filled.provider];
    // Apple sends a name only the first time someone uses it with SwiftCard,
    // and may send a Hide My Email address, which is left out (lib/account-fill).
    const noName = filled.provider === "apple" ? "Apple only shares your name the first time" : `${from} didn't share your name`;
    const note = filled.name
      ? filled.emailHidden
        ? `Filled from ${from}. ${from} hid your email, so add one below if you'd like.`
        : `Filled from ${from}.`
      : filled.email
        ? `Filled your email from ${from}. ${noName}, so type it below.`
        : filled.emailHidden
          ? `${noName} and hid your email, so type them below.`
          : `${from} didn't share your name or email. Type them below.`;
    return (
      <p role="status" className="flex items-start gap-1.5 text-xs text-slate-500 px-1" data-account-fill-note>
        <svg className="w-3.5 h-3.5 mt-px shrink-0 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
        <span>{note}</span>
      </p>
    );
  }

  return (
    <div className="space-y-2" data-account-fill>
      {providers.includes("google") && (
        // Google's own button style: white, #747775 outline, the four-colour
        // G, and one of Google's approved labels.
        <button
          type="button"
          onClick={() => start("google")}
          disabled={!!busy}
          className="w-full h-11 rounded-full bg-white flex items-center justify-center gap-2.5 text-sm font-medium border transition-colors hover:bg-slate-50 disabled:opacity-60"
          style={{ borderColor: "#747775", color: "#1F1F1F" }}
        >
          <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          {busy === "google" ? "Waiting for Google…" : "Continue with Google"}
        </button>
      )}
      {providers.includes("apple") && (
        // Apple's black button with the Apple logo and an approved label.
        <button
          type="button"
          onClick={() => start("apple")}
          disabled={!!busy}
          className="w-full h-11 rounded-full flex items-center justify-center gap-2 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
          style={{ background: "#000", color: "#fff" }}
        >
          <svg className="w-4 h-4 shrink-0 -mt-0.5" viewBox="0 0 814 1000" fill="currentColor" aria-hidden="true">
            <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z" />
          </svg>
          {busy === "apple" ? "Waiting for Apple…" : "Continue with Apple"}
        </button>
      )}
      {error && <p role="alert" className="text-red-500 text-xs px-1">{error}</p>}
      <div className="flex items-center gap-3 pt-0.5" aria-hidden="true">
        <span className="h-px flex-1 bg-slate-200" />
        <span className="text-xs text-slate-400">or type it in</span>
        <span className="h-px flex-1 bg-slate-200" />
      </div>
    </div>
  );
}
