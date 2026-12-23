import { SAMPLE_DATA, DEMO_HEADSHOT, type CardData } from "@/components/card-templates/types";

// ── Where the marketing demos point ──────────────────────────────────────────
//
// Every sample card on the marketing site draws a real, scannable QR code, and
// several demos share or link "the card". They used to point at usernames that
// do not exist (/alexmorgan, /mayacastillo, /raydelgado …), so anyone who
// scanned a QR off the homepage landed on "card not found", and anyone could
// register one of those names and receive our traffic (audit 2026-12-23).
//
// /demo-realty is a real Pro card with the same identity (Alex Morgan,
// Coastline Realty) that we publish on purpose: lib/seeded-views.ts keeps it
// indexable as a marketing showcase. Marketing only: the app's own sample data
// (card-templates/types SAMPLE_DATA) is left as it is.
//
// Every email and website a demo shows ends in .example, a name nobody can
// register (RFC 2606). The made-up ones before it (coastlinehomes.com,
// delgadoelectric.com, harborvine.com …) were real domains owned by real
// companies, printed on our homepage (owner, 2026-12-23).
//
// Pinned by tests/marketing-demo-links.test.ts.

export const DEMO_CARD_SLUG = "demo-realty";
/** The QR value, in the bare form card data carries ("swiftcard.me/…"). */
export const DEMO_CARD_QR = `swiftcard.me/${DEMO_CARD_SLUG}`;
export const DEMO_CARD_URL = `https://${DEMO_CARD_QR}`;

/** The demo headshot at 480px, for every place it is shown under ~160px (all
 *  of them but the Swift Links cover, which keeps DEMO_HEADSHOT at 900px). The
 *  900px file was being downloaded for 28px avatars (audit 2026-12-23). */
export const DEMO_HEADSHOT_SMALL = "/marketing/demo-girl-480.jpg";

/** A sample card whose QR opens the live demo card. */
export const onDemoCard = <T extends CardData>(data: T): T => ({ ...data, cardUrl: DEMO_CARD_QR });

export const DEMO_EMAIL = "alex@coastline.example";
export const DEMO_WEBSITE = "coastline.example";

/** The marketing sample identity (Alex Morgan, Coastline Realty): the app's
 *  SAMPLE_DATA with an email and website nobody can own. */
export const DEMO_SAMPLE: CardData = { ...SAMPLE_DATA, email: DEMO_EMAIL, website: DEMO_WEBSITE };
export const DEMO_SAMPLE_WITH_PHOTO: CardData = { ...DEMO_SAMPLE, photoUrl: DEMO_HEADSHOT };
