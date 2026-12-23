import Link from "next/link";
import type { ReactNode } from "react";
import "@/app/marketing.css";

// ── The marketing site's shared section pieces (2026-12 redesign) ────────────
//
// "Plain paper, real product" (docs/website-plan.md, D.2). Every redesigned
// marketing page is built from these, so the rhythm, the type scale and the
// one accent colour are the same everywhere and are decided in one place:
// app/marketing.css. They render only inside a `.mk` wrapper
// (<PaperMain> or the marketing nav and footer) and are never used by the app.
//
// Server components with no client JavaScript: the words stay in the server
// HTML for search, and nothing here waits for hydration to work.
//
// What is deliberately missing: icon-in-a-box grids, gradient text, eyebrows
// in spaced capitals, and decoration. A section says what it means and shows
// the real product.
//
// Pinned by tests/marketing-design-system.test.ts and
// tests/render/marketing-paper.test.ts.

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/** The page's <main>: cream paper, Geist, the marketing tokens. */
export function PaperMain({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cx("mk mk-paper", className)}>{children}</main>;
}

export type Tone = "paper" | "paper-2" | "white";

/** One section of a page: the shared vertical rhythm and page width. */
export function Section({
  id, tone = "paper", labelledBy, className, children,
}: {
  id?: string;
  tone?: Tone;
  /** The id of the section's heading, so the landmark has a name. */
  labelledBy?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cx("mk-section", `mk-${tone}`, className)}>
      <div className="mk-container">{children}</div>
    </section>
  );
}

/** A section's heading block: an optional short label, the headline, a line under it. */
export function SectionHeader({
  id, label, title, lede, as = "h2", align = "left", className,
}: {
  /** Put on the heading; pass the same value to Section's labelledBy. */
  id?: string;
  label?: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  /** h1 gets the display size; h2 the section size. */
  as?: "h1" | "h2";
  align?: "left" | "center";
  className?: string;
}) {
  const Heading = as;
  const center = align === "center";
  return (
    <div className={cx(center ? "mx-auto max-w-3xl text-center" : "max-w-3xl", className)}>
      {label && <p className="mk-label mb-3">{label}</p>}
      <Heading id={id} className={as === "h1" ? "mk-display" : "mk-h2"}>{title}</Heading>
      {lede && <p className={cx("mk-lede mt-4", center && "mx-auto max-w-2xl")}>{lede}</p>}
    </div>
  );
}

/** A call to action. The href is passed through exactly: the `/cards/new?src=…`
 *  addresses are also the sign-up attribution data, so they are never rebuilt. */
export function ButtonLink({
  href, variant = "primary", size = "md", prefetch, className, children,
}: {
  href: string;
  variant?: "primary" | "secondary";
  size?: "md" | "lg";
  prefetch?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} prefetch={prefetch} className={cx("mk-btn", `mk-btn-${variant}`, size === "lg" && "mk-btn-lg", className)}>
      {children}
    </Link>
  );
}

/** A plain text link, for the quiet second action ("How it works"). */
export function TextLink({ href, prefetch, className, children }: { href: string; prefetch?: boolean; className?: string; children: ReactNode }) {
  return (
    <Link href={href} prefetch={prefetch} className={cx("mk-link", className)}>
      {children}<span aria-hidden="true"> →</span>
    </Link>
  );
}

/** The real product, large enough to read, in a frame. `sample` labels made-up
 *  data on the real product ("Sample card"); pass null for a real screen with
 *  nothing invented on it. */
export function Frame({
  kind = "window", sample = "Sample card", className, children,
}: {
  kind?: "window" | "phone";
  sample?: ReactNode | null;
  className?: string;
  children: ReactNode;
}) {
  return (
    <figure className={cx("m-0", className)}>
      {kind === "phone"
        ? <div className="mk-frame-phone"><div className="mk-frame-screen">{children}</div></div>
        : <div className="mk-frame">{children}</div>}
      {sample != null && <figcaption className="mk-sample">{sample}</figcaption>}
    </figure>
  );
}

/** Three specifics: a short title and a line or two each. No icons. */
export function Specifics({ items, className }: { items: { title: ReactNode; body: ReactNode }[]; className?: string }) {
  return (
    <ul className={cx("mk-specifics", className)}>
      {items.map((it, i) => (
        <li key={i} className="mk-specific">
          <h3 className="mk-h4">{it.title}</h3>
          <p className="mk-body mt-2">{it.body}</p>
        </li>
      ))}
    </ul>
  );
}

/** A problem and its answer: the headline, two lines, a link to how it works,
 *  and the real screen beside it (under it on a phone). */
export function FeatureRow({
  id, label, title, body, link, visual, reverse = false, className,
}: {
  id?: string;
  label?: ReactNode;
  title: ReactNode;
  body: ReactNode;
  link?: { href: string; label: ReactNode };
  visual: ReactNode;
  /** Put the screen on the left on desktop, for alternating rows. */
  reverse?: boolean;
  className?: string;
}) {
  return (
    <div className={cx("grid items-center gap-10 md:grid-cols-2 md:gap-16", className)}>
      <div className={cx("max-w-xl", reverse && "md:order-2")}>
        {label && <p className="mk-label mb-3">{label}</p>}
        <h2 id={id} className="mk-h2">{title}</h2>
        <div className="mk-lede mt-4">{body}</div>
        {link && <p className="mt-6"><TextLink href={link.href}>{link.label}</TextLink></p>}
      </div>
      <div className={cx("min-w-0", reverse && "md:order-1")}>{visual}</div>
    </div>
  );
}

/** The end of a page: plain paper, one line written for that page, one button.
 *  Cream by default, so it stands apart from the deeper-cream footer under it. */
export function ClosingCta({
  id = "get-started", title, body, action, secondary, tone = "paper", className,
}: {
  id?: string;
  title: ReactNode;
  body?: ReactNode;
  action: { href: string; label: ReactNode; prefetch?: boolean };
  /** A second, quieter button, for the rare page with two real ways in
   *  (Teams: your own card, or Office for the team). Usually left out. */
  secondary?: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <Section tone={tone} labelledBy={id} className={className}>
      <div className="mx-auto max-w-2xl text-center">
        <h2 id={id} className="mk-h2">{title}</h2>
        {body && <p className="mk-lede mt-4">{body}</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href={action.href} size="lg" prefetch={action.prefetch}>{action.label}</ButtonLink>
          {secondary}
        </div>
      </div>
    </Section>
  );
}
