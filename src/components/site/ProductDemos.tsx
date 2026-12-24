"use client";

import dynamic from "next/dynamic";

// ── The product pages' demos, one chunk each ─────────────────────────────────
//
// /products/[slug] is one route for eight pages, and each page shows ONE of
// these demos under its title. Imported straight into that server page, every
// product page shipped the code for all eight (402 KB of script on load
// against 182 KB on /compare, measured 2026-12-23), because a Server
// Component's dynamic import is not code-split
// (node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md). Here, in a
// Client Component, next/dynamic splits each one into its own chunk. They stay
// server-rendered (ssr is on): the HTML is what it was, and a page downloads
// only the demo it shows.
//
// The homepage defers its demos further, until they near the viewport
// (HomeLazy). A product page's demo is its first picture, under the title, so
// it renders straight away.

export const ProductTemplateGallery = dynamic(() => import("./TemplateGallery"));
export const ProductSwiftLinksPhone = dynamic(() => import("./SwiftLinksPhone"));
export const ProductSignatureDemo = dynamic(() => import("./SignatureDemo"));
export const ProductLeadCapturePhone = dynamic(() => import("./LeadCapturePhone"));
export const ProductDashboardDemo = dynamic(() => import("./DashboardDemo"));
export const ProductTeamsDashboard = dynamic(() => import("./TeamsDashboard"));
export const ProductShareWaysPhones = dynamic(() => import("./ShareWaysPhones"));
export const ProductWatchShareImage = dynamic(() => import("./WatchShareImage"));
// A phone gets the dashboard's Traffic box on its own, at full size, instead of
// the whole dashboard shrunk to fit (same as the homepage). Same module as
// ProductDashboardDemo, so it adds no chunk of its own.
export const ProductDashboardTraffic = dynamic(() => import("./DashboardDemo").then((m) => m.DashboardTrafficDemo));
// The two try-it builders that lived on the homepage until the 2026-12
// redesign moved them here, each to its own product's page. Same rule: one
// chunk each, so only that page downloads its builder.
export const ProductSwiftLinkMiniBuilder = dynamic(() => import("./SwiftLinkMiniBuilder"));
export const ProductSignatureMiniBuilder = dynamic(() => import("./SignatureMiniBuilder"));
