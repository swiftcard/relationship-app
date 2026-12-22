import { accountFillPage, handleAppleFillReturn } from "@/lib/account-fill-server";

export const runtime = "nodejs";

/**
 * Apple's return leg for "Continue with Apple" on a share-back form. Apple
 * posts here (response_mode=form_post); see lib/account-fill-server.ts. This
 * address must be listed as a Return URL on the Services ID in Apple Developer.
 */
export async function POST(request: Request) {
  return handleAppleFillReturn(request);
}

/** Opened directly, there is nothing to hand back. */
export async function GET() {
  return accountFillPage(null);
}
