import type { Metadata } from "next";
import { marketingShare } from "@/lib/share-meta";

// The contact page itself is a client component (form state), so its metadata
// lives here.
const DESCRIPTION =
  "Questions about SwiftCard, help with your account, or teams, press and partnership inquiries? Send us a message, or email hello@swiftcard.me.";

export const metadata: Metadata = {
  title: "Contact Us | SwiftCard",
  alternates: { canonical: "/contact" },
  description: DESCRIPTION,
  ...marketingShare({ title: "Contact SwiftCard", description: DESCRIPTION, path: "/contact" }),
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
