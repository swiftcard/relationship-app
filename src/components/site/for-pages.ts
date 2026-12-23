// The /for/[slug] pages ("Who it's for"), in the order the site lists them.
// One list for the footer's column and the homepage's "Built for" row, so the
// two can never offer different jobs. Every href is a real FOR_VERTICALS slug
// (src/app/for/[slug]/page.tsx) and is in the sitemap; tests/marketing-nav and
// tests/knowledge-truth check those.
// A plain .ts module: a constant from a "use client" file reaches a server
// component as a client reference, not as the array.
export const FOR_PAGES = [
  { label: "Real estate agents", href: "/for/real-estate-agents" },
  { label: "Contractors", href: "/for/contractors" },
  { label: "Insurance agents", href: "/for/insurance-agents" },
  { label: "Loan officers", href: "/for/loan-officers" },
  { label: "Lawyers", href: "/for/lawyers" },
  { label: "Photographers", href: "/for/photographers" },
  { label: "Barbers & stylists", href: "/for/barbers-and-stylists" },
  { label: "Car salespeople", href: "/for/car-salespeople" },
] as const;
