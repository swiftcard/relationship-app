import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  arrivalFlags,
  firstNameOf,
  shareAsYouBlock,
  shareAsYouBody,
  type ShareAsYouState,
} from "@/lib/share-as-you";

// ── "Share as you" for returning visitors (owner, 2026-12-22, option 1) ──────
// The sheet is also driven for real, in Chromium, by
// tests/render/share-as-you.interactive.test.ts.

const JANET = { name: "Janet Walker", phone: "2125550147", email: "janet@example.com" };
const SHOWS: ShareAsYouState = {
  trackingSuppressed: false,
  info: JANET,
  sharedWithOwner: false,
  askedBefore: false,
  knownToOwner: false,
  arrivedToSave: false,
  personSeen: true,
  otherPopup: false,
};

describe("when it shows", () => {
  it("a visitor who shared elsewhere, a person on the page, nothing else open", () => {
    expect(shareAsYouBlock(SHOWS)).toBeNull();
  });
});

describe("when it must NOT show", () => {
  it("to a visitor who has never shared anywhere", () => {
    expect(shareAsYouBlock({ ...SHOWS, info: null })).toBe("never-shared");
    // A half-saved record (no phone) can't make a contact either.
    expect(shareAsYouBlock({ ...SHOWS, info: { ...JANET, phone: " " } })).toBe("never-shared");
  });

  it("to a visitor who already shared with this owner", () => {
    expect(shareAsYouBlock({ ...SHOWS, sharedWithOwner: true })).toBe("shared-with-owner");
  });

  it("on the owner's own card, or anywhere tracking is suppressed", () => {
    expect(shareAsYouBlock({ ...SHOWS, trackingSuppressed: true })).toBe("tracking-suppressed");
  });

  it("on top of the share-back sheet, the signup popup, or any other dialog", () => {
    expect(shareAsYouBlock({ ...SHOWS, otherPopup: true })).toBe("other-popup");
  });

  it("before the human gate has passed", () => {
    expect(shareAsYouBlock({ ...SHOWS, personSeen: false })).toBe("no-person-yet");
  });

  it("more than once per owner per browser", () => {
    expect(shareAsYouBlock({ ...SHOWS, askedBefore: true })).toBe("asked-before");
  });

  it("to someone the owner already has: their personal link, or a link sent from their saved contact", () => {
    expect(shareAsYouBlock({ ...SHOWS, knownToOwner: true })).toBe("known-to-owner");
    expect(arrivalFlags("?ct=Ab12Cd34Ef")).toEqual({ knownToOwner: true, arrivedToSave: false });
    expect(arrivalFlags("?shared=1")).toEqual({ knownToOwner: true, arrivedToSave: false });
  });

  it("on a Scan-to-save visit, where the share-back sheet is about to ask", () => {
    expect(shareAsYouBlock({ ...SHOWS, arrivedToSave: true })).toBe("saving");
    expect(arrivalFlags("?save=1&source=qr_code")).toEqual({ knownToOwner: false, arrivedToSave: true });
  });
});

describe("the request is the share-back form's", () => {
  it("name, phone, email, card owner, visitor id and source", () => {
    expect(shareAsYouBody({ form: { ...JANET, name: " Janet Walker " }, cardOwner: "alex", visitorId: "vid-1", source: "qr_code" })).toEqual({
      name: "Janet Walker", phone: "2125550147", email: "janet@example.com", card_owner: "alex", visitor_id: "vid-1", source: "qr_code",
    });
    expect(shareAsYouBody({ form: { ...JANET, email: "" }, cardOwner: "alex", visitorId: "v", source: "direct_link" }).email).toBeNull();
  });

  it("the button says whose details go", () => {
    expect(firstNameOf("  Janet   Walker ")).toBe("Janet");
  });
});

describe("the sheet", () => {
  const src = readFileSync("src/components/ShareAsYouPrompt.tsx", "utf8");

  it("posts nothing until Share is tapped: the one request lives in the submit handler", () => {
    expect(src.match(/fetch\(/g)).toHaveLength(1);
    const share = src.indexOf("async function share(");
    expect(share).toBeGreaterThan(-1);
    expect(src.indexOf('outbox.fetch("/api/leads"')).toBeGreaterThan(share);
    expect(src).toContain("<form onSubmit={share}");
    // Not now and ✕ only close.
    expect(src).toMatch(/function close\(\) \{\n\s+setOpen\(false\);\n\s+setError\(null\);\n\s+setMissing\(null\);\n\s+\}/);
  });

  it("waits for the human gate, then re-checks every rule, before it opens", () => {
    const gate = src.indexOf("await waitForHuman(");
    const recheck = src.indexOf("shareAsYouBlock({ ...state(), personSeen: person");
    const opens = src.indexOf("setOpen(true)");
    expect(gate).toBeGreaterThan(-1);
    expect(recheck).toBeGreaterThan(gate);
    expect(opens).toBeGreaterThan(recheck);
  });

  it("counts as asked the moment it shows, whatever the answer", () => {
    expect(src.indexOf("markAsked(cardOwner);\n        setForm(info);")).toBeGreaterThan(-1);
  });

  it("reads ?ct= / ?shared= / ?save= in the first render, before the address bar is cleaned", () => {
    expect(src).toContain("arrivalFlags(window.location.search)");
    expect(src).toMatch(/const \[arrival\] = useState\(\(\) =>/);
  });
});

describe("mounted on both public pages, never in the owner's own view", () => {
  it("the card page: same rule as the view tracker", () => {
    const page = readFileSync("src/app/[username]/page.tsx", "utf8");
    expect(page).toContain("{!isEmbed && !isOwnerView && <ShareAsYouPrompt cardOwner={profile.username} ownerFirstName={firstName} source={source} />}");
  });

  it("Swift Links: not in the editor preview, not where the page records nothing", () => {
    const profile = readFileSync("src/components/SwiftLinkProfile.tsx", "utf8");
    expect(profile).toContain("{!embedded && !suppressTracking && trackFor && (");
    expect(profile).toContain("<ShareAsYouPrompt cardOwner={username} ownerFirstName={firstName} source={trackSource} accent={accent} accentText={accentText} />");
    // The Links page passes suppressTracking for the owner's view and /preview.
    expect(readFileSync("src/app/links/[username]/page.tsx", "utf8")).toContain("suppressTracking={isEmbed || isOwnerView}");
  });

  it("Connect's form is a dialog, so the prompt never opens on top of it", () => {
    expect(readFileSync("src/components/ConnectButton.tsx", "utf8")).toContain('role="dialog" aria-modal="true"');
  });

  it("the help assistant knows it", () => {
    expect(readFileSync("src/lib/knowledge/docs/product.ts", "utf8")).toContain("Share as <their first name>");
  });
});
