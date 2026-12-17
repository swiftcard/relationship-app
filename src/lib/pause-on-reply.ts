import { getAdminSupabase } from "@/lib/supabase-admin";
import { reportError } from "@/lib/report-error";
import { REPLY_PAUSE_TAG } from "@/lib/lead-tags";
import type { FollowUpStep } from "@/lib/lead-followup";

// ── They texted back: the automated messages stop ────────────────────────────
//
// A scheduled "just checking in" landing after someone has already answered is
// the moment an automation stops looking like a person. A text reply pauses
// EVERY channel that still has something to send, emails included: they are in
// a conversation now, whichever way it started.
//
// Only the automation is paused. Texting permission (`sms-ok`) stays, and so do
// the sends the owner makes by hand — which is why this does not reuse
// `sms-paused`: that tag means "doesn't want texts" and blocks Share too.
//
// The owner switching a channel back on is what resumes it
// (PATCH /api/leads/[id]). Email replies go to the owner's own mailbox, so
// SwiftCard never sees one and cannot do this for it.

/** A Postgres text[] literal, for an exact "still what I read" comparison. */
const textArray = (tags: string[]) => `{${tags.map((t) => `"${t.replace(/(["\\])/g, "\\$1")}"`).join(",")}}`;

/** Pause tags this contact needs after a reply; empty when nothing is running. */
export function replyPauseTags(sequence: unknown, tags: string[] | null | undefined): string[] {
  const steps = (Array.isArray(sequence) ? sequence : []) as FollowUpStep[];
  const have = tags ?? [];
  const waiting = new Set<"email" | "sms">();
  for (const s of steps) {
    if (!s || s.sent_at) continue;
    // A legacy step names no channel and may go either way, so both stop.
    if (s.channel !== "sms") waiting.add("email");
    if (s.channel !== "email") waiting.add("sms");
  }
  // A channel the owner already switched off keeps the owner's own "Off".
  if (have.includes("email-paused")) waiting.delete("email");
  if (have.includes("sms-paused") || !have.includes("sms-ok")) waiting.delete("sms");
  return (["email", "sms"] as const).filter((c) => waiting.has(c)).map((c) => REPLY_PAUSE_TAG[c]).filter((t) => !have.includes(t));
}

/** Pause this contact's follow-ups because they replied. Never throws. */
export async function pauseFollowUpsOnReply(leadId: string): Promise<void> {
  try {
    const admin = getAdminSupabase();
    let failure: string | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data: lead, error: readErr } = await admin
        .from("leads").select("follow_up_sequence, tags").eq("id", leadId).maybeSingle();
      if (readErr) { failure = readErr.message; continue; }
      const current = Array.isArray(lead?.tags) ? (lead.tags as string[]) : null;
      const add = replyPauseTags(lead?.follow_up_sequence, current);
      if (!add.length) return;
      let write = admin.from("leads").update({ tags: [...(current ?? []), ...add] }).eq("id", leadId);
      // Only while the tags are still what was read, so a label the owner adds
      // at the same moment survives. The last try writes regardless: a message
      // to someone who already answered is the worse thing to get wrong.
      if (attempt < 2) write = current ? write.filter("tags", "eq", textArray(current)) : write.is("tags", null);
      const { data: wrote, error: writeErr } = await write.select("id");
      if (!writeErr && wrote?.length) return;
      failure = writeErr?.message ?? "the contact changed while pausing";
    }
    await reportError("twilio.inbound.pause-failed", new Error(failure ?? "unknown"), { leadId });
  } catch (e) {
    await reportError("twilio.inbound.pause-failed", e, { leadId });
  }
}
