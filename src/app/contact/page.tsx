"use client";

import { useEffect, useState } from "react";
import SiteNav from "@/components/site/SiteNav";
import SiteFooter from "@/components/site/SiteFooter";
import { Section, SectionHeader } from "@/components/site/paper";
import "@/app/home.css";

// Contact Us, on plain paper (2026-12 redesign, step 12). Two ways to reach
// the company and only two (owner, 2026-12-24): this form, which /api/contact
// delivers to the company inbox, and that inbox's address, hello@swiftcard.me.
// No founder, personal number, personal email or street address.
//
// It promises nothing nobody measures: "Replies within 24 hours", "weekdays,
// US Eastern time" and "we answer in the order messages arrive" are gone.
// ?topic=office (the Teams pages) preselects the Teams & Offices topic, and
// ?topic=report&card= (the in-app "Report this card" link) opens report mode.

const TOPICS = ["General question", "Help with my account", "Teams & Offices", "Partnerships & press"] as const;

const INBOX = "hello@swiftcard.me";

const REPORT_TOPIC = "Report a public card";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", topic: TOPICS[0] as string, message: "" });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  // Content-report mode (App Review 1.2): reached only from the in-app
  // "Report this card" link (?topic=report&card=<slug>). The extra topic
  // option exists ONLY in that mode, so the normal web form is unchanged.
  const [reportMode, setReportMode] = useState(false);

  // The homepage Teams section links here as /contact?topic=office.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const topic = params.get("topic");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of ?topic after mount; search params are browser-only
      if (topic === "office") setForm((p) => ({ ...p, topic: "Teams & Offices" }));
      if (topic === "report") {
        const slug = (params.get("card") ?? "").replace(/[^a-zA-Z0-9-_.]/g, "");
        setReportMode(true);
        setForm((p) => ({
          ...p,
          topic: REPORT_TOPIC,
          message: slug ? `Reporting this card: swiftcard.me/${slug}\n\nWhat's wrong with it: ` : p.message,
        }));
      }
    } catch {
      /* no search params — default topic stands */
    }
  }, []);

  function set(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The API takes name/email/message; the topic rides along at the top of
        // the message so the inbox sees it without an API change.
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          message: `Topic: ${form.topic}\n\n${form.message}`,
        }),
      });
      setStatus(res.ok ? "success" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div>
      <SiteNav />

      <main className="hp overflow-clip">
        <div className="mk">
          <Section labelledBy="contact-title" className="pt-28 sm:pt-36">
            <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
              {/* Left: what this page is for, and the other way to reach us. */}
              <div className="min-w-0">
                <SectionHeader
                  as="h1"
                  id="contact-title"
                  label="Contact"
                  title="Contact us."
                  lede="Questions about SwiftCard, help with your account, cards for a team, or press and partnerships: send a message with this form, or email us."
                />
                <dl className="mt-10 space-y-6">
                  <div>
                    <dt className="mk-h4">Email</dt>
                    <dd className="mk-body mt-1"><a href={`mailto:${INBOX}`} className="mk-link">{INBOX}</a></dd>
                  </div>
                  <div>
                    <dt className="mk-h4">Company</dt>
                    <dd className="mk-body mt-1">Swift Card Inc., New York, NY</dd>
                  </div>
                </dl>
              </div>

              {/* Right: the form. */}
              <div className="mk-panel sm:p-8">
                {status === "success" ? (
                  <div className="py-10 text-center" role="status">
                    <h2 className="mk-h3">Message sent.</h2>
                    <p className="mk-body mt-3">Thanks for writing. We&apos;ll reply to the email address you gave.</p>
                    <button
                      type="button"
                      onClick={() => { setStatus("idle"); setForm({ name: "", email: "", topic: TOPICS[0], message: "" }); }}
                      className="mk-btn mk-btn-secondary mt-8"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit}
                    // method="post" (owner, 2026-12-24): before hydration there
                    // is no submit handler, and the HTML default without a
                    // method is GET. The fields carry no name today, so nothing
                    // would reach the URL, but a name added later for autofill
                    // would put the visitor's email and message in it.
                    method="post"
                    className="space-y-5"
                  >
                    <div>
                      <h2 className="mk-h3">Send us a message</h2>
                      <p className="mk-body mt-2">It goes to the SwiftCard inbox at {INBOX}.</p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="ct-name" className="mk-field-label">Your name</label>
                        <input
                          id="ct-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={form.name}
                          onChange={(e) => set("name", e.target.value)}
                          placeholder="Alex Morgan"
                          className="mk-field"
                        />
                      </div>
                      <div>
                        <label htmlFor="ct-email" className="mk-field-label">Email address</label>
                        <input
                          id="ct-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={form.email}
                          onChange={(e) => set("email", e.target.value)}
                          placeholder="you@example.com"
                          className="mk-field"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ct-topic" className="mk-field-label">What&apos;s this about?</label>
                      <select
                        id="ct-topic"
                        value={form.topic}
                        onChange={(e) => set("topic", e.target.value)}
                        className="mk-field mk-field-select"
                      >
                        {(reportMode ? [REPORT_TOPIC, ...TOPICS] : [...TOPICS]).map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="ct-message" className="mk-field-label">Message</label>
                      <textarea
                        id="ct-message"
                        required
                        rows={5}
                        value={form.message}
                        onChange={(e) => set("message", e.target.value)}
                        placeholder="Tell us how we can help"
                        className="mk-field resize-none"
                      />
                    </div>

                    {status === "error" && (
                      <p role="alert" className="mk-field-error">
                        Your message didn&apos;t go through. Please try again in a minute, or email {INBOX}.
                      </p>
                    )}

                    <button type="submit" disabled={status === "loading"} className="mk-btn mk-btn-primary mk-btn-lg w-full disabled:opacity-60">
                      {status === "loading" ? "Sending…" : "Send message"}
                    </button>
                    <p className="mk-sample w-full justify-center">We use your email only to reply to you.</p>
                  </form>
                )}
              </div>
            </div>
          </Section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
