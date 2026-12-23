"use client";

import dynamic from "next/dynamic";
import Deferred from "@/components/Deferred";
import { pendingLinkedInPhoto } from "@/lib/linkedin-photo-return";
import WideDemo from "@/components/site/WideDemo";

// ── The homepage's heavy replicas: code AND markup arrive only when needed ──
//
// Deferred (components/Deferred) keeps a block out of the server HTML until it
// is near the viewport. That alone still shipped every block's JavaScript in
// the page's first chunks — TeamsDashboard, DashboardDemo, the hero frames
// and the gallery are ~400 KB of code a phone parsed before the hero
// was interactive, and Lighthouse's model charges all of it against the LCP
// (page-weight pass, 2026-10-14). Each component here is a dynamic import with
// ssr:false inside a Deferred, so its chunk is fetched the moment the block
// mounts and not before. The page.tsx copy around them stays server-rendered.
//
// ssr:false is safe here precisely because Deferred never renders children on
// the server: nothing below ever had server HTML to hydrate.

const HeroFrames = dynamic(() => import("@/components/site/HeroFrames"), { ssr: false });
const HeroFramesCompact = dynamic(() => import("@/components/site/HeroFrames").then((m) => m.HeroFramesCompact), { ssr: false });
const TemplateGallery = dynamic(() => import("@/components/site/TemplateGallery"), { ssr: false });
// 2026-12 redesign: the Swift Links, Signature, Ways-to-share and Apple Watch
// sections left the homepage (each is on its product page), and with them
// their replicas here. The pain sections brought the share-back form, one
// piece of the dashboard for a phone, and the Contacts list.
const LeadCapturePhone = dynamic(() => import("@/components/site/LeadCapturePhone"), { ssr: false });
const DashboardDemo = dynamic(() => import("@/components/site/DashboardDemo"), { ssr: false });
const DashboardTrafficDemo = dynamic(() => import("@/components/site/DashboardDemo").then((m) => m.DashboardTrafficDemo), { ssr: false });
const ContactListDemo = dynamic(() => import("@/components/site/DashboardDemo").then((m) => m.ContactListDemo), { ssr: false });
const TeamsDashboard = dynamic(() => import("@/components/site/TeamsDashboard"), { ssr: false });
const HomeCardPhone = dynamic(() => import("@/components/site/HomeCardPhone"), { ssr: false });
const ShareScene = dynamic(() => import("@/components/site/HowItWorksScenes").then((m) => m.ShareScene), { ssr: false });
const SaveScene = dynamic(() => import("@/components/site/HowItWorksScenes").then((m) => m.SaveScene), { ssr: false });
const LeadScene = dynamic(() => import("@/components/site/HowItWorksScenes").then((m) => m.LeadScene), { ssr: false });

/** The hero's three frames on a computer: after load + idle, so they never
 *  hold up the headline, and only from lg, where the CSS shows them. The box
 *  around them is reserved at full size by HomeHero. */
export function LazyHeroFrames() {
  return (
    <Deferred when="idle" media="(min-width: 1024px)">
      <HeroFrames />
    </Deferred>
  );
}

/** The same picture on a phone or tablet: one screen, built as it nears the
 *  viewport, inside a panel HomeHero sizes. */
export function LazyHeroFramesCompact() {
  return (
    <Deferred media="(max-width: 1023.98px)" className="h-full">
      <HeroFramesCompact />
    </Deferred>
  );
}

/** LinkedIn is handing a photo back to the card builder, which lives in the
 *  gallery — by the URL, or by a ticket it is still waiting on. */
const cardBuilderReturn = () =>
  new URLSearchParams(window.location.search).get("builder") === "card" || !!pendingLinkedInPhoto("builder:card");

export function LazyTemplateGallery({ linkedinEnabled }: { linkedinEnabled: boolean }) {
  // Built at once on a ?builder=card return: deferred, the card builder never
  // mounted to read it, and the visitor came back from LinkedIn to the top of
  // the homepage with the builder shut and no photo.
  return (
    <Deferred minHeight={640} now={cardBuilderReturn}>
      <TemplateGallery linkedinEnabled={linkedinEnabled} />
    </Deferred>
  );
}

/** "Get their number back": the card page a visitor opens, on its "Share your
 *  info" form. The frame around it carries the caption. */
export function LazyLeadCapturePhone() {
  return (
    <Deferred minHeight={690} className="flex justify-center w-full">
      <LeadCapturePhone caption={false} startAt="share" />
    </Deferred>
  );
}

/** The whole dashboard, from a tablet up (the page hides it below 768px, where
 *  LazyDashboardTraffic stands in). */
export function LazyDashboardDemo() {
  return (
    <Deferred minHeight={520} media="(min-width: 768px)">
      {/* naturalHeight: the mock's height at its design width, held while its
          chunk downloads (measured 2026-10-14) — see WideDemo. */}
      <WideDemo minWidth={760} naturalHeight={740}>
        <DashboardDemo />
      </WideDemo>
    </Deferred>
  );
}

/** A phone gets one real piece of the dashboard at full size, the Traffic
 *  box, instead of the whole thing shrunk to unreadable. */
export function LazyDashboardTraffic() {
  return (
    <Deferred minHeight={440} media="(max-width: 767.98px)">
      <DashboardTrafficDemo />
    </Deferred>
  );
}

/** "Everyone you met, in one list": the Contacts page's list. */
export function LazyContactList() {
  return (
    <Deferred minHeight={300}>
      <ContactListDemo />
    </Deferred>
  );
}

export function LazyTeamsDashboard() {
  return (
    <Deferred minHeight={520}>
      <WideDemo minWidth={820} naturalHeight={914}>
        <TeamsDashboard />
      </WideDemo>
    </Deferred>
  );
}

/** The closing panel's real card: one copy for desktop, one for phones, each built only at its width. */
export function LazyHomeCardPhone({ width, media }: { width?: number; media: string }) {
  return (
    <Deferred media={media}>
      <HomeCardPhone width={width} />
    </Deferred>
  );
}

const SCENES = { share: ShareScene, save: SaveScene, lead: LeadScene } as const;

/** One "How it works" scene; the stage around it has a fixed height (home.css). */
export function LazyScene({ scene }: { scene: keyof typeof SCENES }) {
  const Scene = SCENES[scene];
  return (
    <Deferred rootMargin="200px 0px" className="w-full h-full grid place-items-center">
      <Scene />
    </Deferred>
  );
}
