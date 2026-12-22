import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { getAdminSupabase } from "@/lib/supabase-admin";
import { isRateLimited } from "@/lib/rate-limit";
import { escapeHtml } from "@/lib/escape";
import { sendRawEmail, isOptedOut, contactUnsubUrl, emailDocument } from "@/lib/messaging";
import { publicCardSlug, getOwnerUsernames } from "@/lib/owner-usernames";
import { ownsLead } from "@/lib/lead-access";
import { contactCardUrl } from "@/lib/contact-links";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://swiftcard.me";

export async function POST(request: NextRequest) {
  const userSupabase = await createClient();
  const { data: { user } } = await userSupabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Sends to an arbitrary attacker-chosen address — without a cap this is an
  // unthrottled mail relay via SwiftCard's own sending reputation.
  if (await isRateLimited(`scanner-send:${user.id}`, 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const { toEmail, leadId } = await request.json() as { toEmail?: string; leadId?: string };
  if (!toEmail) return NextResponse.json({ error: "no_email" }, { status: 400 });

  // Same opt-out check every other lead-facing email in the app respects —
  // a recipient who's unsubscribed via ANY SwiftCard user's email must not
  // get a new one just because a different user scanned their card.
  if (await isOptedOut("email", toEmail)) {
    return NextResponse.json({ error: "opted_out", message: "This person has opted out of emails." }, { status: 409 });
  }

  const adminSupabase = getAdminSupabase();
  const { data: profile } = await adminSupabase
    .from("profiles")
    .select("name, username, plan")
    .eq("id", user.id)
    .single();

  if (profile?.plan !== "pro" && profile?.plan !== "enterprise") {
    return NextResponse.json({ error: "pro_required" }, { status: 403 });
  }

  // The card slug, not the account handle. Modern accounts have a separate
  // card slug and /card/<account handle> 404s — so this emailed link, the one
  // thing the scanner send exists to deliver, dead-ended for every account
  // provisioned after that split.
  const slug = (await publicCardSlug(user.id)) ?? profile.username;
  const cardUrl = await scannedContactUrl({ userId: user.id, leadId, toEmail, plain: `${APP_URL}/${slug}` });
  // The name on the CARD being sent first: profiles.name is blank for every
  // account made through normal signup (the name is typed into the card
  // builder), so this went out as "Someone shared their contact card with you".
  const { data: sentCard } = slug
    ? await adminSupabase.from("cards").select("name").eq("username", slug).maybeSingle()
    : { data: null };
  const firstName = ((sentCard?.name as string | null) || (profile.name as string | null) || "").trim().split(/\s+/)[0] || "Someone";
  const safeFirstName = escapeHtml(firstName);

  const result = await sendRawEmail({
    to: toEmail,
    // Same act as the Share button: a user sending their card to a person.
    sender: "connect",
    // A reply belongs to the SENDER, not to us. Without this the recipient's
    // reply would land on connect@ and never reach the person they met.
    replyTo: user.email ?? null,
    fromName: firstName,
    subject: `${firstName} shared their contact card with you`,
    // Same act as the Share button, from the scanner: one person handing another
    // their card. Not a list send — no List-Unsubscribe headers.
    personal: true,
    // A real HTML document, not a bare <div> — this body carries "·" and "'",
    // which render as mojibake in any client that isn't told the encoding.
    html: emailDocument(`
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background-color:#ffffff;max-width:480px;margin:0 auto;padding:32px 16px;">
        <p style="font-size:16px;color:#1e293b;margin:0 0 16px;">Hi,</p>
        <p style="font-size:15px;color:#334155;line-height:1.6;margin:0 0 24px;">
          ${safeFirstName} shared their digital business card with you. Save their contact in one tap:
        </p>
        <a href="${cardUrl}"
           style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:13px 28px;border-radius:99px;font-size:14px;font-weight:600;">
          View ${safeFirstName}&apos;s card
        </a>
        <p style="font-size:12px;color:#94a3b8;margin-top:32px;">
          Sent via <a href="${APP_URL}" style="color:#94a3b8;">SwiftCard</a> ·
          <a href="${contactUnsubUrl(toEmail)}" style="color:#94a3b8;">Unsubscribe</a>
        </p>
      </div>
    `, `${firstName} shared their digital business card with you`),
  });

  if (result !== "sent") {
    return NextResponse.json({ error: "send_failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}

/**
 * The link this email carries: the contact's OWN link when the caller says
 * which saved contact it is for (lib/contact-links.ts), so the browser they
 * open it in is recognised as them, and their opens, Save Contact and taps
 * land in their Activity. This route used to send the plain card link only
 * (warm-lead build note A5: it had no contact to tie the link to).
 *
 * Tracked only when every one of these holds, because a link tied to the
 * wrong person names the wrong person:
 *   • the contact is one of this owner's (the same check as /card-link);
 *   • it is not the sample contact;
 *   • the address being emailed IS that contact's address.
 * Anything else, and any failure, sends the plain link exactly as before.
 */
async function scannedContactUrl(opts: { userId: string; leadId?: string; toEmail: string; plain: string }): Promise<string> {
  const { userId, leadId, toEmail, plain } = opts;
  if (typeof leadId !== "string" || !/^[0-9a-f-]{36}$/i.test(leadId)) return plain;
  try {
    const admin = getAdminSupabase();
    const [{ data: lead }, usernames] = await Promise.all([
      admin.from("leads").select("id, card_owner, email, tags").eq("id", leadId).maybeSingle(),
      getOwnerUsernames(userId),
    ]);
    if (!lead || !ownsLead(usernames, lead)) return plain;
    if (((lead.tags as string[] | null) ?? []).includes("demo")) return plain;
    const leadEmail = ((lead.email as string | null) ?? "").trim().toLowerCase();
    if (!leadEmail || leadEmail !== toEmail.trim().toLowerCase()) return plain;
    const slug = new URL(plain).pathname.slice(1);
    return await contactCardUrl(admin, { leadId: lead.id as string, cardSlug: slug, channel: "scanner", base: plain });
  } catch {
    return plain;
  }
}
