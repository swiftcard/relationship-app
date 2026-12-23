"use client";

import PhoneFrame, { phoneScreenWidth } from "@/components/PhoneFrame";
import { SwiftCardIcon } from "@/components/SwiftCardLogo";
import HomeCardPhone from "./HomeCardPhone";
import { DEMO_CARD_QR, DEMO_HEADSHOT_SMALL, DEMO_SAMPLE } from "./demo-card";
import { HERO_FRAMES_H, HERO_FRAMES_W } from "./hero-frames-size";

// ── The homepage hero's three real frames (2026-12 redesign, plan D.3) ───────
//
// The hero says "Meet someone. Keep them." and these show it happening, one
// real screen per beat, nothing drawn that the product doesn't do:
//
//   1. Your card, as they open it: the live card page's top (HomeCardPhone,
//      the same Classic Professional card and "Save Contact" panel).
//   2. Their phone after "Save Contact": the iPhone contact sheet holding
//      your photo, number, email and card link (what the vCard carries).
//   3. Your phone a moment later: the "New contact" notification, in the
//      exact words the push sends ("New contact: {name}" / "{name} shared
//      their info with you from your QR code.").
//
// The people are the site's sample identities (Alex Morgan, Sarah Chen) and
// the picture is captioned "Sample card" by the hero. Static, inert and
// aria-hidden: it is a picture of the product, the words beside it say it.
//
// Built in the browser (HomeLazy) inside a box the hero reserves at its final
// size, so nothing moves when it arrives.


/** The "New contact" notification, as it lands on your lock screen. */
function NewContactNotification({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-[22px] bg-white/95 px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_24px_48px_-28px_rgba(15,23,42,0.28)] ring-1 ring-[#E4DDD4] ${className}`}>
      <div className="flex items-start gap-3">
        <span className="shrink-0 mt-0.5"><SwiftCardIcon size={34} /></span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[0.875rem] font-semibold text-[#0F172A] truncate">New contact: Sarah Chen</p>
            <span className="text-[0.75rem] text-[#576070] shrink-0">now</span>
          </div>
          <p className="mt-0.5 text-[0.8125rem] leading-snug text-[#334155]">Sarah Chen shared their info with you from your QR code.</p>
        </div>
      </div>
    </div>
  );
}

const ACTIONS = [
  { l: "message", d: "M4 5h16v11H8l-4 4z" },
  { l: "call", d: "M6.6 3.5l3 3-2 2.2a12 12 0 006.7 6.7l2.2-2 3 3-2.2 2.3C10.5 18.7 5.3 13.5 4.3 6z" },
  { l: "video", d: "M3 7h12v10H3zM15 11l6-4v10l-6-4" },
  { l: "mail", d: "M3 6h18v12H3zM3 7l9 6 9-6" },
];

/** Their iPhone after "Save Contact": you, in their contacts. */
function SavedContactPhone({ width = 228 }: { width?: number }) {
  return (
    <PhoneFrame width={width} glare={false} screenStyle={{ background: "#F2F2F7", height: Math.round((phoneScreenWidth(width) * 852) / 393) }}>
      <div className="pb-10">
        <div className="flex items-center justify-between px-4 pt-1 text-[0.6875rem]">
          <span className="text-[#007AFF]">Contacts</span>
          <span className="text-[#007AFF] font-semibold">Edit</span>
        </div>
        <div className="flex flex-col items-center pt-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={DEMO_HEADSHOT_SMALL} alt="" loading="lazy" decoding="async" className="w-[72px] h-[72px] rounded-full object-cover" />
          <p className="text-[1.0625rem] font-semibold text-black mt-2 leading-tight">{DEMO_SAMPLE.name}</p>
          <p className="text-[0.6875rem] text-[#6b6b70] mt-0.5">{DEMO_SAMPLE.title} · {DEMO_SAMPLE.company}</p>
        </div>
        <div className="grid grid-cols-4 gap-1.5 px-3 mt-3.5">
          {ACTIONS.map((a) => (
            <div key={a.l} className="bg-white rounded-[9px] py-2 flex flex-col items-center gap-1">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="#007AFF"><path d={a.d} /></svg>
              <span className="text-[0.5625rem] text-[#007AFF]">{a.l}</span>
            </div>
          ))}
        </div>
        <div className="mx-3 mt-3 bg-white rounded-[10px] divide-y divide-[#e5e5ea]">
          <div className="px-3 py-2"><p className="text-[0.625rem] text-black">mobile</p><p className="text-[0.8125rem] text-[#007AFF]">{DEMO_SAMPLE.phone}</p></div>
          <div className="px-3 py-2"><p className="text-[0.625rem] text-black">email</p><p className="text-[0.8125rem] text-[#007AFF] truncate">{DEMO_SAMPLE.email}</p></div>
          <div className="px-3 py-2"><p className="text-[0.625rem] text-black">homepage</p><p className="text-[0.8125rem] text-[#007AFF] truncate">{DEMO_CARD_QR}</p></div>
        </div>
      </div>
    </PhoneFrame>
  );
}

/** Desktop: all three, left to right in the order they happen. */
export default function HeroFrames() {
  return (
    <div inert aria-hidden="true" className="relative pointer-events-none select-none" style={{ width: HERO_FRAMES_W, height: HERO_FRAMES_H }}>
      <div className="absolute left-0 top-0 z-10"><HomeCardPhone width={262} fixedHeight /></div>
      <div className="absolute top-[64px] left-[300px]"><SavedContactPhone /></div>
      <NewContactNotification className="absolute right-0 bottom-[18px] z-20 w-[316px]" />
    </div>
  );
}

/** Phones and tablets: one screen, your card, with the notification over it. */
export function HeroFramesCompact() {
  return (
    <div inert aria-hidden="true" className="relative h-full pointer-events-none select-none">
      <div className="absolute left-1/2 top-7 -translate-x-1/2"><HomeCardPhone width={244} fixedHeight /></div>
      <NewContactNotification className="absolute inset-x-3 bottom-5 z-10 mx-auto max-w-[340px]" />
    </div>
  );
}
