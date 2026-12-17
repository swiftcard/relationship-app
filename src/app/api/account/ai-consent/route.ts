import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { getAdminSupabase } from "@/lib/supabase-admin";
import { aiConsentAskReady, aiConsentCopy, readAiConsent } from "@/lib/ai-consent";
import { awaitingPlanChoice } from "@/lib/card-active";
import { AI_COMPANIES, aiRecipientNames, aiRecipients } from "@/lib/ai";

// Stores the account's decision on sending data to the AI provider.
//
// Was accept-only: a POST with no body meant "accepted", because the notice it
// backed had a single "Got it" button. App Review rejected that under
// 5.1.1(i)/5.1.2(i) — Apple asked for permission, which requires the option to
// refuse. So the decision is now explicit, and "declined" is a real stored
// state that src/lib/ai-consent.ts enforces on every AI route.
//
// The flag lives on profiles.customization alongside the other underscore
// -prefixed flags (_deleted, _usage). The legacy `_aiConsentAccepted` is
// written in sync below for anything old still reading it, but readAiConsent
// deliberately ignores it as an input — a "Got it" tap on the pre-rejection
// notice wasn't informed consent, so those accounts get the real ask once.
// Read side, for the globally-mounted native consent dialog (GlobalAiConsent
// in the root layout) and the Settings control: the current decision plus the
// exact disclosure copy, built server-side from the live provider so the
// client can never show a stale provider name.
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = getAdminSupabase();
  const [{ data: profile }, { count: cardCount, error: cardsError }] = await Promise.all([
    admin
      .from("profiles")
      .select("name, plan, customization, created_at, office_id")
      .eq("id", user.id)
      .single(),
    admin.from("cards").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);

  // `ready`: the account has finished Get Started (a card exists and the plan
  // step is behind it), so the dialog may open — see aiConsentAskReady. A
  // legacy card still stored on the profile counts as a card: the dashboard
  // migrates it into `cards` on its first load, and this read can land first.
  // A failed count reads as "has a card": the screen rule still keeps the
  // dialog off every setup step, and an account must never go unasked forever
  // over a blip. Either way nothing is SENT unasked — aiConsentPermits blocks.
  const cust = (profile?.customization ?? {}) as { _migrated?: boolean };
  const hasCard = cardsError ? true : (cardCount ?? 0) > 0 || (!cust._migrated && !!profile?.name);
  const ready = aiConsentAskReady({ hasCard, awaitingPlan: awaitingPlanChoice(profile) });

  const provider = aiRecipientNames();
  const providers = aiRecipients();
  return NextResponse.json({
    // "unset" too when an earlier "yes" named fewer companies than can receive data now.
    consent: readAiConsent(profile?.customization, providers),
    ready,
    provider,
    // What the prompt names, so the answer can say what it agreed to.
    providers,
    copy: aiConsentCopy(provider ?? "our AI provider"),
  });
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  // No body → "accepted", so an older shell build still records acceptance the
  // way it always did rather than silently failing to store anything.
  const decision = body?.decision === "declined" ? "declined" : "accepted";
  // The companies the person was shown, so a "yes" covers those and no more
  // (lib/ai-consent consentCovers). A prompt that sent none (an older page)
  // showed the companies in use now.
  const shown: string[] = Array.isArray(body?.companies)
    ? body.companies.filter((c: unknown): c is string => (AI_COMPANIES as readonly unknown[]).includes(c))
    : aiRecipients();

  const admin = getAdminSupabase();
  const { data: profile } = await admin
    .from("profiles")
    .select("customization")
    .eq("id", user.id)
    .single();

  const customization = (profile?.customization as Record<string, unknown> | null) ?? {};
  await admin
    .from("profiles")
    .update({
      customization: {
        ...customization,
        _aiConsent: decision,
        // Kept in sync so anything still reading the old flag agrees with the
        // new one instead of contradicting it.
        _aiConsentAccepted: decision === "accepted",
        ...(decision === "accepted" ? { _aiConsentFor: [...new Set(shown)] } : {}),
      },
    })
    .eq("id", user.id);

  return NextResponse.json({ ok: true, decision });
}
