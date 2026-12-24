// The homepage's follow-up picture (2026-12 redesign, "Your follow-up goes out
// while you're on the next job."): one contact's "Follow-up Automations" box,
// copied from the real one in Contacts (components/ContactsClient), on a Free
// account, the plan every visitor starts on:
//   - Email automation switched on: "On · Medium · auto-sending emails", and
//     the Medium cadence's three emails, the first one sent ("Sent …", ✓),
//     the other two "Sends …" / "scheduled", each with its subject and message.
//   - Text automation off, with the small PRO tag and the line a Free account
//     reads there ("Automatic texts to this contact, on a cadence you pick").
// Words, order and states are the real panel's. Light colours are written out
// here rather than borrowed through the app's theme remap: this is one small
// static block, server-rendered, with nothing to switch.
// A picture of the product: inert and hidden from assistive tech, because the
// section text beside it says what it shows.

const EMAILS = [
  {
    when: "Sent Oct 15, 10:06 AM",
    sent: true,
    subject: "Great meeting you, Sarah",
    message: "Hi Sarah, it was good to meet you at the open house on Cole St. My details are on my card if you need them. Alex",
  },
  {
    when: "Sends Oct 28",
    sent: false,
    subject: "Still thinking about Cole St?",
    message: "Hi Sarah, a few new listings near Cole St came up this week. Want me to send them over?",
  },
  {
    when: "Sends Nov 11",
    sent: false,
    subject: "Checking in",
    message: "Hi Sarah, just checking in. Happy to set up a viewing whenever it suits you.",
  },
];

function Switch({ on }: { on: boolean }) {
  return (
    <span className="relative block w-11 h-[26px] rounded-full shrink-0" style={{ background: on ? "#059669" : "#D6D3D1" }}>
      <span className="absolute top-[3px] w-5 h-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)]" style={{ left: on ? 21 : 3 }} />
    </span>
  );
}

export default function FollowUpDemo() {
  return (
    <div inert aria-hidden="true" className="mx-auto w-full max-w-[440px] rounded-[20px] border border-[#E4DDD4] bg-white p-4 sm:p-5 text-left">
      {/* The contact, as the detail view heads it: name and where they came from. */}
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-full bg-[#2563EB] grid place-items-center text-white text-[0.9375rem] font-bold shrink-0">S</span>
        <div className="min-w-0">
          <p className="text-slate-900 text-[0.9375rem] font-bold truncate">Sarah Chen</p>
          <span className="inline-block mt-0.5 rounded-full bg-[#EAF0FD] px-2 py-0.5 text-[0.6875rem] font-semibold text-[#1D4ED8]">QR code scan</span>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-[#E7E5E4] bg-[#FAFAF9] p-3 sm:p-4">
        <p className="text-[0.6875rem] font-bold uppercase tracking-widest text-slate-500">Follow-up Automations</p>

        {/* Email: on, three emails, the first already sent */}
        <div className="mt-3 rounded-xl border border-[#BFD3F5] bg-white p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-slate-900 text-[0.875rem] font-semibold">Email automation</p>
              <p className="text-slate-500 text-[0.75rem] mt-0.5">On · Medium · auto-sending emails</p>
            </div>
            <Switch on />
          </div>
          <div className="mt-3 pt-3 border-t border-[#E7E5E4] space-y-2">
            {EMAILS.map((e) => (
              <div key={e.when} className="rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[0.75rem] font-semibold text-slate-500">{e.when}</span>
                  {e.sent
                    ? <span className="text-[0.75rem] font-semibold text-[#047857] shrink-0">✓</span>
                    : <span className="text-[0.75rem] text-slate-500 shrink-0">scheduled</span>}
                </div>
                <p className="text-[0.75rem] font-medium text-slate-600 truncate mt-0.5">Subject: {e.subject}</p>
                <p className="text-[0.8125rem] leading-snug text-slate-800 mt-0.5">{e.message}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Text: off on Free, with the small PRO tag the real row carries */}
        <div className="mt-3 rounded-xl border border-[#E7E5E4] bg-white p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-slate-900 text-[0.875rem] font-semibold flex items-center gap-1.5">
                Text automation
                <span className="text-[0.625rem] font-bold text-[#2563EB]">PRO</span>
              </p>
              <p className="text-slate-500 text-[0.75rem] mt-0.5">Automatic texts to this contact, on a cadence you pick</p>
            </div>
            <Switch on={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
