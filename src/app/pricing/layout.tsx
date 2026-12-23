import type { Metadata } from "next";
import { marketingShare } from "@/lib/share-meta";

// The pricing page itself is a client component (billing toggle state), so its
// metadata lives here.
const DESCRIPTION =
  "Simple, honest pricing for SwiftCard. Free forever to start. Upgrade when your network grows. No contracts, cancel anytime.";

export const metadata: Metadata = {
  title: "Pricing | SwiftCard",
  alternates: { canonical: "/pricing" },
  description: DESCRIPTION,
  ...marketingShare({ title: "SwiftCard pricing", description: DESCRIPTION, path: "/pricing" }),
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
