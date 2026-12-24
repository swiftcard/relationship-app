import type { Metadata } from "next";
import { marketingShare } from "@/lib/share-meta";

// /demo and /demo/manage are client pages, so their metadata lives here. Not
// for search: the ways in are the Book a demo button on the pricing page's
// Office card (this page is what that button opens before the page has
// hydrated), the homepage's Teams part (a plain link here, 2026-12 redesign),
// and the links in the booking emails.
const DESCRIPTION =
  "Book a 30-minute SwiftCard Office demo on Google Meet. Pick a time that works for you.";

export const metadata: Metadata = {
  title: "Book a demo | SwiftCard",
  description: DESCRIPTION,
  robots: { index: false, follow: false },
  ...marketingShare({ title: "Book a SwiftCard demo", description: DESCRIPTION, path: "/demo" }),
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
