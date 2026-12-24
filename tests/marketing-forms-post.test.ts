import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// ── A visitor's contact details can never be put in a URL ───────────────────
//
// Owner, 2026-12-24 (website redesign, merge review): the Contact page's form
// had no method. Before React hydrates there is no submit handler, so a
// submit takes the HTML default, and without a method that is GET: every
// named field goes into the query string, the browser history and the access
// log. The same rule already holds for password forms
// (credentials-never-in-url.test.ts) and the share-back form.
//
// So every form on the marketing pages that asks for an email address or a
// phone number declares method="post". The hero's name box is the one GET
// form, on purpose: it carries only the name someone wants on their card to
// /cards/new.

const root = process.cwd();
const code = (src: string) => src.replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const MARKETING = [
  "src/components/site",
  "src/components/demo",
  ...["page.tsx", "contact", "pricing", "products", "for", "compare", "templates", "about", "faq", "press", "testimonials", "company", "download", "blog", "demo", "preview"].map((p) => `src/app/${p}`),
];

function files(p: string, out: string[] = []): string[] {
  const full = join(root, p);
  if (!statSync(full, { throwIfNoEntry: false })) return out;
  if (statSync(full).isFile()) {
    if (p.endsWith(".tsx")) out.push(p);
    return out;
  }
  for (const e of readdirSync(full)) files(join(p, e), out);
  return out;
}

/** Each <form …> … </form> in a file, opening tag and body. */
function forms(src: string): { tag: string; body: string }[] {
  return [...src.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)].map((m) => ({ tag: m[0].slice(0, m[0].indexOf(">") + 1), body: m[1] }));
}

const ASKS_FOR_CONTACT = /type="email"|type="tel"|autoComplete="(?:email|tel)"|id="[^"]*email[^"]*"/;

describe("marketing forms that ask for contact details submit with POST", () => {
  const all = MARKETING.flatMap((p) => files(p));

  it("finds the marketing files (guards the walk)", () => {
    expect(all.length).toBeGreaterThan(30);
    expect(all).toContain("src/app/contact/page.tsx");
  });

  it("every such form carries method=\"post\"", () => {
    const found: string[] = [];
    const offenders: string[] = [];
    for (const f of all) {
      for (const { tag, body } of forms(code(readFileSync(join(root, f), "utf8")))) {
        if (!ASKS_FOR_CONTACT.test(body)) continue;
        found.push(f);
        if (!/method="post"/.test(tag)) offenders.push(`${f}: ${tag.replace(/\s+/g, " ").slice(0, 90)}`);
      }
    }
    expect(found).toContain("src/app/contact/page.tsx");
    expect(offenders).toEqual([]);
  });

  it("the Contact page still cancels the native submit first and sends by fetch", () => {
    const src = code(readFileSync(join(root, "src/app/contact/page.tsx"), "utf8"));
    const body = src.slice(src.indexOf("async function handleSubmit"));
    expect(body.slice(0, 120)).toMatch(/e\.preventDefault\(\)/);
    expect(body).toMatch(/fetch\("\/api\/contact"/);
  });
});
