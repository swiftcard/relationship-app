"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getVisitorId, getVisitorInfo, hasSharedWith, markSharedWith, type VisitorInfo } from "@/lib/visitor";
import { waitForHuman } from "@/lib/human-gate";
import { useDialogA11y } from "@/lib/use-dialog-a11y";
import { outbox, isQueuedOffline } from "@/lib/offline-outbox";
import { SCAN_SAVED_EVENT } from "@/lib/scan-saved-event";
import {
  arrivalFlags,
  askedBefore,
  firstNameOf,
  markAsked,
  shareAsYouBlock,
  shareAsYouBody,
} from "@/lib/share-as-you";

// "Share as you" (owner, 2026-12-22): a visitor who has shared their details
// on any SwiftCard is offered, once per owner, to share them with this owner
// too. The rules, and why each one exists, are in lib/share-as-you.ts.
// Nothing is sent until the visitor taps Share.

/** A dialog someone can actually see (a hidden one in the markup doesn't count). */
function visibleDialog(): boolean {
  return Array.from(document.querySelectorAll('[role="dialog"]')).some((el) => (el as HTMLElement).getClientRects().length > 0);
}

export default function ShareAsYouPrompt({
  cardOwner,
  ownerFirstName,
  source,
  trackingSuppressed = false,
  accent,
  accentText,
}: {
  cardOwner: string;
  ownerFirstName: string;
  /** How this visit arrived, sent as the contact's source, like the card's
   *  own Share My Info form does. */
  source: string;
  /** The owner's own view, the /preview frame: the page records nothing. */
  trackingSuppressed?: boolean;
  /** Swift Links passes its Look's colours; the card page uses the same
   *  --sc-accent the share-back sheet does. */
  accent?: string;
  accentText?: string;
}) {
  // Read during the first render, before CleanShareUrl and the view tracker
  // take ?ct= / ?shared= / ?save= off the address bar in their effects.
  const [arrival] = useState(() =>
    typeof window === "undefined" ? { knownToOwner: false, arrivedToSave: false } : arrivalFlags(window.location.search),
  );
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<VisitorInfo>({ name: "", phone: "", email: "" });
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [queued, setQueued] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState<"name" | "phone" | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const shareRef = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (trackingSuppressed) return;
    let cancelled = false;
    // Anything that asks or invites during the wait means this visit already
    // has its popup: the share-back sheet (a save), the signup invite, or a
    // share made some other way.
    let interrupted = false;
    const interrupt = () => { interrupted = true; };
    const events = ["sc:nudge", "sc:shared", SCAN_SAVED_EVENT];
    for (const e of events) window.addEventListener(e, interrupt);

    const state = () => ({
      trackingSuppressed,
      info: getVisitorInfo(),
      sharedWithOwner: hasSharedWith(cardOwner),
      askedBefore: askedBefore(cardOwner),
      knownToOwner: arrival.knownToOwner,
      arrivedToSave: arrival.arrivedToSave,
    });

    const early = shareAsYouBlock({ ...state(), personSeen: true, otherPopup: false });
    // The owner already has this person (their personal link): never ask here.
    if (early === "known-to-owner") markAsked(cardOwner);
    if (!early) {
      void (async () => {
        // The same gate a view passes: a person, page visible, 2.5 s of it.
        const person = await waitForHuman(() => cancelled);
        if (cancelled) return;
        const block = shareAsYouBlock({ ...state(), personSeen: person, otherPopup: interrupted || visibleDialog() });
        if (block) return;
        const info = getVisitorInfo();
        if (!info) return;
        markAsked(cardOwner);
        setForm(info);
        setOpen(true);
      })();
    }
    return () => {
      cancelled = true;
      for (const e of events) window.removeEventListener(e, interrupt);
    };
  }, [cardOwner, trackingSuppressed, arrival]);

  // ✕, the backdrop, Escape and "Not now" all end here: nothing is sent.
  function close() {
    setOpen(false);
    setError(null);
    setMissing(null);
  }

  useDialogA11y(open && status !== "done", close, sheetRef, shareRef);

  async function share(e: React.FormEvent) {
    e.preventDefault();
    if (status === "loading") return;
    if (!form.name.trim()) {
      setMissing("name");
      setError("Add your name so they know who shared.");
      nameRef.current?.focus();
      return;
    }
    if (!form.phone.trim()) {
      setMissing("phone");
      setError("Add a phone number so they can reach you.");
      phoneRef.current?.focus();
      return;
    }
    setMissing(null);
    setError(null);
    setStatus("loading");
    let wasQueued = false;
    try {
      // The share-back form's request, field for field (lib/share-as-you).
      const res = await outbox.fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(shareAsYouBody({ form, cardOwner, visitorId: getVisitorId(), source })),
      }, { timeoutMs: 20_000 });
      if (!res.ok) throw new Error("share failed");
    } catch (err) {
      if (isQueuedOffline(err)) {
        wasQueued = true;
      } else {
        setStatus("idle");
        setError("Couldn't send that. Check your connection and try again.");
        return;
      }
    }
    markSharedWith(cardOwner, form);
    setQueued(wasQueued);
    setStatus("done");
    setTimeout(() => setOpen(false), wasQueued ? 3500 : 1500);
  }

  if (!open) return null;

  const them = firstNameOf(form.name);
  const inputCls = (bad: boolean) =>
    `w-full bg-white text-gray-900 placeholder-gray-400 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-400 transition-colors border ${bad ? "border-red-400" : "border-gray-200"}`;
  const buttonStyle = { background: accent ?? "var(--sc-accent, #1D4ED8)", color: accentText ?? "var(--sc-accent-text, #fff)" };

  // The share-back sheet's look, exactly (SaveContactButton): portaled to
  // <body>, a bottom sheet on phones and a centred dialog on md+.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center"
      style={{ background: "rgba(0,0,0,0.5)" }}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sc-shareas-title"
        data-share-as-you
        className="w-full max-w-sm rounded-t-3xl md:rounded-3xl p-6 sc-shareas-in"
        style={{ background: "#FAF7F2", border: "1px solid #E4DDD4" }}
      >
        {status === "done" ? (
          <div className="text-center py-4">
            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-slate-900 font-bold text-base">{queued ? "Saved on your phone" : "Info shared!"}</p>
            {queued && (
              <p className="text-slate-500 text-sm mt-1">
                No signal right now. Leave this page open and it sends to {ownerFirstName} by itself once you&apos;re back online.
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between mb-4">
              <div>
                <p id="sc-shareas-title" className="text-slate-900 font-bold text-base leading-snug">
                  Share your details with {ownerFirstName}?
                </p>
                <p className="text-slate-500 text-sm mt-1">
                  Filled in from the last time you shared on SwiftCard.
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                className="w-11 h-11 -mr-3 -mt-3 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-black/5 transition-colors text-2xl leading-none shrink-0 ml-3"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {/* method="post": before hydration a submit takes the HTML
                default, and without a method that is GET, which would put
                these details in the URL (same rule as every share form). */}
            <form onSubmit={share} method="post" className="space-y-3">
              <label htmlFor="sc-shareas-name" className="sr-only">Your name (required)</label>
              <input
                ref={nameRef}
                id="sc-shareas-name"
                type="text"
                required
                autoComplete="name"
                aria-invalid={missing === "name" || undefined}
                aria-describedby={error ? "sc-shareas-err" : undefined}
                placeholder="Your name *"
                value={form.name}
                onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); if (error) { setError(null); setMissing(null); } }}
                className={inputCls(missing === "name")}
              />
              <label htmlFor="sc-shareas-phone" className="sr-only">Your phone number (required)</label>
              <input
                ref={phoneRef}
                id="sc-shareas-phone"
                type="tel"
                required
                autoComplete="tel"
                aria-invalid={missing === "phone" || undefined}
                aria-describedby={error ? "sc-shareas-err" : undefined}
                placeholder="Your phone *"
                value={form.phone}
                onChange={(e) => { setForm((f) => ({ ...f, phone: e.target.value })); if (error) { setError(null); setMissing(null); } }}
                className={inputCls(missing === "phone")}
              />
              <label htmlFor="sc-shareas-email" className="sr-only">Your email (optional)</label>
              <input
                id="sc-shareas-email"
                type="email"
                autoComplete="email"
                placeholder="Your email (optional)"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className={inputCls(false)}
              />
              {error && <p id="sc-shareas-err" role="alert" className="text-red-500 text-xs px-1">{error}</p>}
              <button
                ref={shareRef}
                type="submit"
                disabled={status === "loading"}
                className="w-full font-bold py-3 rounded-full text-sm transition-all disabled:opacity-50"
                style={buttonStyle}
              >
                {status === "loading" ? "Sending…" : them ? `Share as ${them}` : "Share my details"}
              </button>
              <button
                type="button"
                onClick={close}
                className="w-full text-slate-400 text-sm py-3 hover:text-slate-600 transition-colors"
              >
                Not now
              </button>
            </form>
          </>
        )}
      </div>
      <style>{`
        @keyframes sc-shareas-up { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes sc-shareas-pop { from { transform: scale(0.96); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .sc-shareas-in { animation: sc-shareas-up 0.25s ease-out; }
        @media (min-width: 768px) { .sc-shareas-in { animation: sc-shareas-pop 0.2s cubic-bezier(0.25,1,0.5,1); } }
      `}</style>
    </div>,
    document.body,
  );
}
