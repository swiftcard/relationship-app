import { CONTACT_FIELD_MAX } from "@/lib/contact-limits";

// ── What a saved follow-up may look like ─────────────────────────────────────
//
// The browser saves a contact's WHOLE sequence (PATCH /api/leads/[id]), and the
// server used to store whatever arrived. Two ways that went wrong:
//
//   • `sent_at` came from the browser. A contact left open in another tab still
//     held the steps as unsent, so saving anything there wiped the sender's
//     mark and the same message went out again the next day.
//   • Nothing was checked: any number of steps, any length, any shape.
//
// So the server decides. Content comes from the browser, within limits; what has
// been SENT comes only from the saved copy.

export const SEQUENCE_LIMITS = {
  /** The longest built-in cadence. */
  stepsPerChannel: 5,
  maxDay: 365,
  /** A text is trimmed to fit 480 with the signature when it is sent. */
  text: 1000,
  email: CONTACT_FIELD_MAX.message,
  subject: 200,
} as const;

export type SequenceStep = {
  day: number;
  time?: string;
  message: string;
  subject?: string;
  channel?: string;
  sent_at: string | null;
  anchor?: string;
  not_sent?: string;
};

export type CleanSequence = { ok: true; sequence: SequenceStep[] | null } | { ok: false; message: string };

const INVALID = "That follow-up couldn't be read. Refresh the page and try again.";
const DAY_MS = 24 * 60 * 60 * 1000;
const channelOf = (s: { channel?: unknown }) => (s.channel === "sms" ? "sms" : "email");
const isStep = (s: unknown): s is Record<string, unknown> => !!s && typeof s === "object" && !Array.isArray(s);
const textOr = (v: unknown) => (typeof v === "string" ? v : undefined);

/**
 * The same scheduled message: same channel, same day, counted from the same
 * start. The start is what tells a step being saved again from a finished
 * cadence being set up afresh, which must send.
 */
const sameStep = (a: Record<string, unknown>, b: Record<string, unknown>) =>
  a.day === b.day && channelOf(a) === channelOf(b) && (a.anchor ?? null) === (b.anchor ?? null);

/**
 * The sequence to store: `incoming` from the browser, checked, with every sent
 * mark taken from `stored`. A step saved before these limits existed may stay
 * exactly as it is, so an old sequence can always be kept, paused or trimmed.
 */
export function cleanSequence(incoming: unknown, stored: unknown, now: Date = new Date()): CleanSequence {
  const refuse = (message: string): CleanSequence => ({ ok: false, message });
  if (incoming === null) return { ok: true, sequence: null };
  if (!Array.isArray(incoming) || incoming.length > 100 || !incoming.every(isStep)) return refuse(INVALID);

  const left = (Array.isArray(stored) ? stored : []).filter(isStep);
  const out: { step: SequenceStep; asSaved: boolean }[] = [];

  for (const item of incoming) {
    const at = left.findIndex((s) => sameStep(s, item));
    const saved = at >= 0 ? left.splice(at, 1)[0] : null;
    const unchanged = !!saved && saved.message === item.message && (saved.subject ?? null) === (item.subject ?? null);
    if (unchanged) {
      out.push({ step: saved as SequenceStep, asSaved: true });
      continue;
    }
    // Says it already went, but nothing here matches it: a copy from an old tab
    // of a step since removed. Storing it unsent would send it twice.
    if (!saved && (item.sent_at || item.not_sent)) continue;

    const { day, channel, message } = item;
    if (typeof day !== "number" || !Number.isInteger(day) || day < 0 || day > SEQUENCE_LIMITS.maxDay) return refuse(INVALID);
    if (channel !== undefined && channel !== null && channel !== "email" && channel !== "sms") return refuse(INVALID);
    if (typeof message !== "string") return refuse(INVALID);
    if (!message.trim()) return refuse("Every message needs some text before you activate it.");
    const isText = channelOf(item) === "sms";
    const max = isText ? SEQUENCE_LIMITS.text : SEQUENCE_LIMITS.email;
    if (message.length > max) return refuse(`Keep each ${isText ? "text" : "email"} under ${max.toLocaleString("en-US")} characters.`);
    const subject = textOr(item.subject);
    if (subject && subject.length > SEQUENCE_LIMITS.subject) return refuse(`Keep each email subject under ${SEQUENCE_LIMITS.subject} characters.`);
    const time = textOr(item.time);
    if (time && !/^\d{1,2}:\d{2}$/.test(time)) return refuse(INVALID);

    // The start of a NEW step: the browser's, unless it isn't a date or a wrong
    // clock puts it in the future, where the step would silently never be due.
    const start = Date.parse(textOr(item.anchor) ?? "");
    const anchor = saved ? textOr(saved.anchor)
      : Number.isFinite(start) && start <= now.getTime() + DAY_MS ? textOr(item.anchor)
      : now.toISOString();

    out.push({
      asSaved: false,
      step: {
        day,
        ...(time ? { time } : {}),
        message,
        ...(subject ? { subject } : {}),
        ...(channel ? { channel } : {}),
        sent_at: textOr(saved?.sent_at) ?? null,
        ...(anchor ? { anchor } : {}),
        ...(textOr(saved?.not_sent) ? { not_sent: textOr(saved?.not_sent) } : {}),
      },
    });
  }

  for (const channel of ["email", "sms"] as const) {
    const mine = out.filter((o) => channelOf(o.step) === channel);
    if (mine.every((o) => o.asSaved)) continue;
    if (mine.length > SEQUENCE_LIMITS.stepsPerChannel) {
      return refuse(`A follow-up can have up to ${SEQUENCE_LIMITS.stepsPerChannel} ${channel === "sms" ? "texts" : "emails"}.`);
    }
    // The sender tells steps apart by day and channel, so a second one on the
    // same day would be marked sent along with the first and never go.
    if (new Set(mine.map((o) => o.step.day)).size !== mine.length) {
      return refuse(`Only one ${channel === "sms" ? "text" : "email"} can go out on each day.`);
    }
  }
  return { ok: true, sequence: out.map((o) => o.step) };
}
