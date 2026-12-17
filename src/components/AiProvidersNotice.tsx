"use client";

import { useState } from "react";
import Link from "next/link";

// The one-time "Our AI providers have changed" notice at the top of the
// dashboard (who sees it: lib/ai-providers-notice). Dismissing it, or opening
// the privacy policy from it, puts it away for good.
export default function AiProvidersNotice() {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;

  function done() {
    setHidden(true);
    // keepalive: the link navigates away at once, and the write must still land.
    void fetch("/api/profile/ai-providers-notice", { method: "POST", keepalive: true }).catch(() => {});
  }

  return (
    <div data-ai-providers-notice role="status" className="flex items-start justify-between gap-3 rounded-2xl px-5 py-3.5 mb-5 bg-blue-950/30 border border-blue-800/40">
      <p className="text-sm text-blue-200/90 leading-snug min-w-0">
        <span className="font-semibold text-blue-100">Our AI providers have changed.</span>{" "}
        AI features can send data to OpenAI, Google or Anthropic. Our{" "}
        <Link href="/privacy" onClick={done} className="font-semibold underline text-blue-100">Privacy Policy</Link>{" "}
        says what each one receives.
      </p>
      <button
        type="button"
        onClick={done}
        className="shrink-0 -my-1 px-2 py-1 rounded-full text-blue-300/80 hover:text-blue-100 text-xs font-medium"
      >
        Dismiss
      </button>
    </div>
  );
}
