import type { Metadata } from "next";
import { marketingShare } from "@/lib/share-meta";

// The templates page itself is a client component (interactive gallery), so its
// metadata lives here.
const DESCRIPTION =
  "Design your SwiftCard with AI from your headshot, logo and colors or from a card design you love, or pick one of six designer templates. A scannable QR and a \"Save Contact\" button are built in.";

export const metadata: Metadata = {
  title: "Templates | SwiftCard",
  alternates: { canonical: "/templates" },
  description: DESCRIPTION,
  ...marketingShare({ title: "SwiftCard card templates", description: DESCRIPTION, path: "/templates" }),
};

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
