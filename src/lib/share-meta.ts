import type { Metadata } from "next";

// Link-preview metadata (iMessage, LinkedIn, Facebook, Slack, X) for a marketing
// page: its own title and description, plus the site-wide picture.
//
// WHY THIS EXISTS: Next merges metadata SHALLOWLY. A page that sets its own
// `openGraph` replaces the root layout's whole `openGraph` object, picture
// included, so 27 product, /for, compare and FAQ pages shared with no picture
// at all (audit 2026-12-23). Pages that set no `openGraph` kept the picture but
// shared under the homepage's title. Every marketing page now builds both blocks
// here. Pinned by tests/marketing-share-meta.test.ts.

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://swiftcard.me";

/** The picture from src/app/opengraph-image.tsx (1200×630). The root layout's
 *  metadataBase makes this path absolute in the rendered tags. */
export const SITE_SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "SwiftCard: The digital business card that shares everything",
} as const;

export function marketingShare({
  title,
  description,
  path,
  type = "website",
}: {
  title: string;
  description: string;
  /** The page's own path, starting with "/". */
  path: string;
  type?: "website" | "article";
}): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type,
      siteName: "SwiftCard",
      url: `${APP_URL}${path}`,
      title,
      description,
      images: [SITE_SHARE_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [SITE_SHARE_IMAGE.url],
    },
  };
}
