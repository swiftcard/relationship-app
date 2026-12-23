import type { Metadata } from "next";
import { marketingShare } from "@/lib/share-meta";

// The pricing page itself is a client component (billing toggle state), so its
// metadata lives here.
const DESCRIPTION =
  "SwiftCard is free to start. Pro takes the limits off and adds follow-up texts, and Office covers your team. Compare every plan. No contracts.";

export const metadata: Metadata = {
  title: "Pricing | SwiftCard",
  alternates: { canonical: "/pricing" },
  description: DESCRIPTION,
  ...marketingShare({ title: "SwiftCard pricing", description: DESCRIPTION, path: "/pricing" }),
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
