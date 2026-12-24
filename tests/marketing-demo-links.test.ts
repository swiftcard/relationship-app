import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DEMO_CARD_QR, DEMO_CARD_SLUG, DEMO_CARD_URL, DEMO_SAMPLE, DEMO_SAMPLE_WITH_PHOTO, onDemoCard } from "@/components/site/demo-card";
import { SAMPLE_DATA } from "@/components/card-templates/types";

// ── Marketing demos: nothing points at a made-up card, nothing dead is reachable
//
// Audit 2026-12-23 found, on the live site:
//  • every sample card's QR code, the Apple Watch QR and the share-sheet demo
//    encoded swiftcard.me/alexmorgan (or /mayacastillo, /raydelgado …): usernames
//    that do not exist, so a visitor who scanned one got "card not found", and
//    anyone could register the name and receive our traffic;
//  • the demo Share buttons shared that same dead link;
//  • the demo cards' tel:/mailto: links, made-up business websites, real
//    third-party profiles (linkedin.com/in/alexmorgan) and "#" social icons were
//    blocked for the mouse with pointer-events:none but still in the Tab order;
//  • the Teams demo had buttons that did nothing, and its person drawer could
//    not be closed with Escape.
// demo-card.ts now points everything at /demo-realty, the real demo card.

const ROOT = process.cwd();
const code = (f: string) => readFileSync(join(ROOT, f), "utf8");
const SITE = "src/components/site";
const siteFiles = readdirSync(join(ROOT, SITE)).filter((f) => f.endsWith(".tsx")).map((f) => `${SITE}/${f}`);
const MARKETING_FILES = [...siteFiles, "src/app/templates/page.tsx", "src/app/page.tsx"];

describe("demo-card", () => {
  it("is the live demo card, in each form the demos need", () => {
    expect(DEMO_CARD_SLUG).toBe("demo-realty");
    expect(DEMO_CARD_QR).toBe("swiftcard.me/demo-realty");
    expect(DEMO_CARD_URL).toBe("https://swiftcard.me/demo-realty");
  });

  it("onDemoCard() changes only the QR target", () => {
    const d = onDemoCard(SAMPLE_DATA);
    expect(d.cardUrl).toBe(DEMO_CARD_QR);
    expect({ ...d, cardUrl: SAMPLE_DATA.cardUrl }).toEqual(SAMPLE_DATA);
  });

  it("is still the card lib/seeded-views publishes as a marketing showcase", () => {
    expect(code("src/lib/seeded-views.ts")).toContain("/demo-realty are deliberate marketing");
  });

  it("leaves the app's own sample data alone (marketing only)", () => {
    expect(code("src/components/card-templates/types.tsx")).toMatch(/cardUrl: "swiftcard\.me\/alexmorgan"/);
  });
});

describe("no marketing demo hard-codes a card URL or QR target", () => {
  it.each(MARKETING_FILES)("%s", (file) => {
    const src = code(file);
    // A literal cardUrl is a QR code someone can scan. The mini builders build
    // the visitor's own future link with a template literal; that stays.
    expect(src).not.toMatch(/cardUrl:\s*"/);
    // A literal card link handed to a QR, a share button or a constant.
    expect(src).not.toMatch(/(url=|URL = )"https:\/\/swiftcard\.me\/[A-Za-z]/);
    expect(src).not.toMatch(/username="alexmorgan"|cardOwner="alexmorgan"/);
    // The app's sample QR value, shown or encoded on a marketing page.
    expect(src).not.toMatch(/SAMPLE_DATA(?:_WITH_PHOTO)?\.cardUrl/);
  });
});

// Every <div ...> tag whose attributes switch pointer events off.
function noPointerDivs(src: string): string[] {
  return [...src.matchAll(/<div\b[^>]*?(?:pointerEvents: "none"|style=\{showOnly\})[^>]*>/g)].map((m) => m[0]);
}

describe("demo cards are inert, not just unclickable", () => {
  const FILES = [
    `${SITE}/TemplateGallery.tsx`,
    `${SITE}/LeadCapturePhone.tsx`,
    `${SITE}/DashboardDemo.tsx`,
    `${SITE}/SignatureDemo.tsx`,
    `${SITE}/DemoSwiftLinks.tsx`,
  ];
  it.each(FILES)("%s", (file) => {
    const divs = noPointerDivs(code(file));
    expect(divs.length, `${file}: no pointer-events:none wrappers found`).toBeGreaterThan(0);
    for (const d of divs) expect(d, `${file}: pointer-events:none without inert leaves links in the Tab order`).toMatch(/\binert\b/);
  });

  it("the hero stage is one labelled picture with an inert inside", () => {
    const src = code(`${SITE}/HeroShowcase.tsx`);
    expect(src).toMatch(/role="img" aria-label=\{`Example SwiftCard: \$\{persona\.job\}`\}>\n\s*<div inert className="contents">/);
  });

  it("the Swift Links phone renders inside InertPreview", () => {
    expect(code(`${SITE}/SwiftLinksPhone.tsx`)).toMatch(/<InertPreview>\s*<SwiftLinkProfile/);
  });
});

describe("the Teams demo has no dead buttons", () => {
  const src = code(`${SITE}/TeamsDashboard.tsx`);

  it("every <button> does something", () => {
    const tags = [...src.matchAll(/<button\b[\s\S]*?(?=>\s*\n|>[^=])/g)].map((m) => m[0]);
    expect(tags.length).toBeGreaterThan(5);
    for (const t of tags) expect(t, `a demo button with no onClick: ${t.slice(0, 120)}`).toMatch(/onClick=/);
  });

  it("the controls that only work in the real console are drawn, not live", () => {
    for (const label of ["Tour", "+ Add team member", "Remind", "Export CSV", "Remove from team", "Copy card link"]) {
      expect(src).toMatch(new RegExp(`<Pictured[^>]*>\\s*(?:<svg[\\s\\S]*?</svg>\\s*)?${label.replace(/[+]/g, "\\+")}`));
    }
  });

  it("the person drawer closes with Escape", () => {
    expect(src).toMatch(/e\.key === "Escape"\) onCloseRef\.current\(\)/);
  });
});

// ── Demo emails and websites are names nobody can own (owner, 2026-12-23)
//
// The made-up business domains in the demos (coastlinehomes.com,
// delgadoelectric.com, harborvine.com, summithl.com …) were registered by real
// companies, so the homepage printed strangers' websites and addresses. Every
// address a demo shows now ends in .example, which RFC 2606 reserves: nobody
// can register it. Real platforms a Swift Links tile previews (YouTube, Zillow,
// Calendly …) are real on purpose and are not addresses of a person.
describe("demo addresses end in .example", () => {
  const DEMO_FILES = [...MARKETING_FILES, "src/app/preview/PreviewClient.tsx"];
  const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

  it("the marketing sample identity", () => {
    expect(DEMO_SAMPLE.email).toMatch(/@[a-z0-9-]+\.example$/);
    expect(DEMO_SAMPLE.website).toMatch(/^[a-z0-9-]+\.example$/);
    expect(DEMO_SAMPLE_WITH_PHOTO.email).toBe(DEMO_SAMPLE.email);
    expect(DEMO_SAMPLE_WITH_PHOTO.website).toBe(DEMO_SAMPLE.website);
    // Only the email and website differ from the app's sample card.
    expect({ ...DEMO_SAMPLE, email: SAMPLE_DATA.email, website: SAMPLE_DATA.website }).toEqual(SAMPLE_DATA);
  });

  it("no marketing demo draws the app's sample card, whose domain is a real company's", () => {
    for (const f of DEMO_FILES) {
      expect(strip(code(f)), f).not.toMatch(/\bSAMPLE_DATA(_WITH_PHOTO)?\b/);
    }
  });

  it.each(DEMO_FILES)("%s: every email address is @….example", (f) => {
    const emails = strip(code(f)).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g) ?? [];
    for (const e of emails) expect(e, `${f}: ${e}`).toMatch(/\.example$/);
  });

  it.each(DEMO_FILES)("%s: every website field and placeholder is ….example", (f) => {
    const src = strip(code(f));
    const websites = [...src.matchAll(/website:\s*"([^"]+)"/g)].map((m) => m[1]);
    const placeholders = [...src.matchAll(/placeholder="([^"]*\.[a-z]{2,}[^"]*)"/g)].map((m) => m[1]);
    for (const w of [...websites, ...placeholders]) expect(w, `${f}: ${w}`).toMatch(/\.example(\/|$)/);
  });

  it("the old made-up domains are gone from every demo", () => {
    const OLD = /coastlinehomes\.com|coastlinerealty\.com|coastline\.com|delgadoelectric\.com|harborvine\.com|beaconins\.com|meridianpb\.com|adlergrant\.law|marchettimotors\.com|summithl\.com|fadedistrict\.com|lenabrooks\.photo|ellisrowe\.com|nairlabs\.io|fernandfield\.com|morganco\.com|morganandco\.com|acme\.com|acmecorp\.com/;
    for (const f of DEMO_FILES) expect(strip(code(f)), f).not.toMatch(OLD);
  });
});
