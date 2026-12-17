import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { mergeCustomization } from "@/lib/customization-merge";
import { AI_PROVIDERS_NOTICE_ID, AI_PROVIDERS_NOTICE_KEY } from "@/lib/ai-providers-notice";

// The "Our AI providers have changed" notice was dismissed, or its link to the
// privacy policy opened: it never shows for this account again
// (lib/ai-providers-notice). On the profile, so it holds on every device.
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // Best-effort: a failed write only means the notice comes back next load.
  await mergeCustomization(user.id, { set: { [AI_PROVIDERS_NOTICE_KEY]: AI_PROVIDERS_NOTICE_ID }, remove: [] });
  return NextResponse.json({ ok: true });
}
