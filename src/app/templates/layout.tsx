import type { Metadata } from "next";
import { marketingShare } from "@/lib/share-meta";
import { META } from "@/lib/template-style-presets";

// The templates page itself is a client component (interactive gallery), so its
// metadata lives here.
// Under 160 characters (SEO pass, 2026-12), and the AI designer is on Pro.
const DESCRIPTION =
  `Pick one of ${Object.keys(META).length} designer templates on every plan, or on Pro have AI design your card from your headshot, logo and colors, or from a card you like.`;

export const metadata: Metadata = {
  title: "Templates | SwiftCard",
  alternates: { canonical: "/templates" },
  description: DESCRIPTION,
  ...marketingShare({ title: "SwiftCard card templates", description: DESCRIPTION, path: "/templates" }),
};

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
