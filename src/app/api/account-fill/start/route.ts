import { NextResponse } from "next/server";
import { isAccountFillProvider, isFillNonce } from "@/lib/account-fill";
import {
  accountFillPage,
  appleFillAuthorizeUrl,
  googleFillAuthorizeUrl,
  signAccountFillState,
} from "@/lib/account-fill-server";
import { isRateLimited } from "@/lib/rate-limit";
import { clientIp } from "@/lib/client-ip";

export const runtime = "nodejs";

/**
 * First leg of "Continue with Google / Apple" on a share-back form (see
 * lib/account-fill.ts). The form opens this in a small window with the provider
 * (`p`) and its own one-time value (`n`); we sign both into the state and send
 * the window on to Google or Apple. Nothing here reads or writes any data.
 */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const provider = q.get("p");
  const nonce = q.get("n");
  if (!isAccountFillProvider(provider) || !isFillNonce(nonce)) return accountFillPage(null);

  // Public and unauthenticated. 30 a visitor address per 10 minutes is far
  // more than one person filling a form, and stops a loop.
  if (await isRateLimited(`account-fill:${clientIp(request)}`, 30, 10 * 60 * 1000)) {
    return accountFillPage({ nonce, error: "failed" });
  }

  try {
    if (provider === "google") {
      if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
        return accountFillPage({ nonce, error: "unavailable" });
      }
      return NextResponse.redirect(googleFillAuthorizeUrl(signAccountFillState("google", nonce)));
    }
    // Apple needs our return address registered on the Services ID first; the
    // same switch shows the button, so this only answers a stale page.
    if (process.env.NEXT_PUBLIC_APPLE_FILL_ENABLED !== "1") return accountFillPage({ nonce, error: "unavailable" });
    return NextResponse.redirect(appleFillAuthorizeUrl(signAccountFillState("apple", nonce)));
  } catch {
    // OAUTH_SECRET missing: say so to the form rather than hang the window.
    return accountFillPage({ nonce, error: "unavailable" });
  }
}
