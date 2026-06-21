# PRD: Clone.Store Extraction Engine

> Status: ready-for-implementation
> Version: 0.1
> Author: Vitalijus / HyperionAI

---

## Problem Statement

Clone.Store currently operates at Level 1: a user pastes a Shopify product link, picks a
template, and gets a generated store page. The output is driven by internal templates, not
by the structure or style of the source store.

To reach Level 2 and Level 3, Clone.Store needs to understand what the source store
actually looks like — which sections it uses, what its colour palette is, and what fonts
it sets. Without this data, every cloned store looks the same regardless of the source.

## Solution

Build a data extraction engine that accepts any Shopify product link and returns a
structured `StoreExtract` document. The document captures:

- **Product data** — title, price, variants, images, description (via the public `.json` endpoint)
- **Sections** — which page sections are present, in document order, mapped to the Blocky section library categories (hero, gallery, benefits, reviews, faq, cta, footer, etc.)
- **Colours** — the theme's full palette, normalised to hex, with semantic roles inferred from CSS variable names
- **Typography** — heading and body font families, base size, weights, and web font references
- **Page metadata** — title, description, OG image, currency, theme name

Downstream workflows consume this single `StoreExtract` object:

- **Level 2** — select matching Blocky sections and populate them with product content
- **Level 3** — apply the extracted colour tokens and typography to the rebuilt sections

The engine targets Shopify storefronts that do not use anti-crawling measures. No
headless browser is required: Shopify renders all needed data into the static HTML and
exposes a structured product JSON endpoint.

---

## User Stories

1. As a Clone.Store workflow, I want to receive a fully populated `StoreExtract` for any given Shopify product URL, so that I can rebuild the store without manually inspecting the source.
2. As a Clone.Store Level 2 workflow, I want the list of sections in document order with Blocky-mapped categories, so that I can select the correct Blocky section components to render.
3. As a Clone.Store Level 2 workflow, I want complete product data (title, price, variants, images), so that I can populate Blocky section templates without a second fetch.
4. As a Clone.Store Level 3 workflow, I want the full colour palette as hex tokens with semantic roles, so that I can apply the source store's visual identity to the rebuilt sections.
5. As a Clone.Store Level 3 workflow, I want the heading and body font families, so that I can set matching typography on the rebuilt store.
6. As a Clone.Store Level 3 workflow, I want the base font size and heading weights, so that I can match the typographic hierarchy of the source.
7. As a Clone.Store Level 3 workflow, I want a list of web font references (Google Fonts, etc.), so that I can load the same fonts in the output store.
8. As a Clone.Store workflow, I want the page OG image and meta description, so that I can pre-fill social sharing metadata on the cloned store.
9. As a Clone.Store workflow, I want the source currency, so that I can configure the cloned store's currency setting correctly.
10. As a Clone.Store workflow, I want the Shopify theme name if detectable, so that I can record which themes are most commonly cloned.
11. As a developer integrating the engine, I want a typed `StoreExtract` TypeScript interface, so that downstream code has compile-time safety over the extraction result.
12. As a developer, I want the engine to fetch the product `.json` endpoint and the page HTML in parallel, so that extraction latency is minimised.
13. As a developer, I want clear HTTP errors surfaced with the URL and status code, so that failed fetches are easy to diagnose.
14. As a developer, I want the `fetchedAt` timestamp in the output, so that cached extracts can be invalidated by age.
15. As a CLI user, I want to run `clone-extract <url> --pretty` and receive formatted JSON on stdout, so that I can inspect extracts during development without writing code.
16. As a CLI user, I want a clear usage error when I omit the URL, so that I know immediately how to fix the invocation.
17. As a product owner, I want the section list to distinguish between header/footer and content sections, so that the Level 2 rebuild can slot content sections between standard wrapper sections.
18. As a product owner, I want every colour token to carry its semantic role (e.g. `heading`, `primary_button`, `border`), so that Level 3 can apply colours purposefully, not just by position.
19. As a product owner, I want product variant options (size, colour, etc.) in the extract, so that Level 2 can render the correct option selectors on the cloned product page.
20. As a product owner, I want all product images in the extract, so that Level 2 can populate the product gallery section with the real assets.

---

## Implementation Decisions

### Static scrape, no headless browser

All three sample storefronts (`officialquasi.com`, `mellowsleep.com`, `bleame.com`) serve
the required data in static HTML and via the Shopify product JSON endpoint. A headless
browser would add latency and infrastructure cost for no benefit at this stage. The fetch
layer uses native Node `fetch` with a browser-like User-Agent header and a fixed timeout.

A headless-browser fallback for JS-heavy or protected storefronts (Level 4 concern) can
be added later behind the same `extractStore()` interface without changing the output
contract.

### Output contract: `StoreExtract` (from prototype)

The central type produced by the engine. Trimmed to the decision-rich shape:

```ts
interface StoreExtract {
  source: string;        // original URL
  fetchedAt: string;     // ISO 8601
  meta: PageMeta;
  product: ProductData;
  sections: Section[];   // in document order
  colors: ColorToken[];
  typography: Typography;
}

type SectionCategory =
  | "announcement" | "header" | "hero" | "product_main"
  | "gallery" | "benefits" | "social_proof" | "reviews"
  | "comparison" | "faq" | "cta" | "footer" | "unknown";

interface Section {
  id: string;           // raw shopify-section-... id
  rawType: string;      // normalised type without random suffix
  category: SectionCategory;
  position: number;     // 0-based, top to bottom
}

interface ColorToken {
  name: string;   // CSS variable name, e.g. "--heading-color"
  hex: string;    // "#2e2a39"
  role: string;   // inferred semantic role
}
```

This shape came from the prototype phase and encodes the decisions about section
ordering, hex normalisation, and role inference.

### Section detection strategy

Shopify renders every section as a wrapper element with
`id="shopify-section-<template-id>__<type>_<random>"`. The engine reads these IDs in
DOM order, strips the template prefix and random suffix to get a normalised `rawType`,
then maps `rawType` to a `SectionCategory` via keyword rules (e.g. `faq` → `"faq"`,
`hero` → `"hero"`, `marquee` → `"social_proof"`). Unrecognised types fall to
`"unknown"`.

### Colour extraction strategy

The Shopify theme exposes its palette as RGB-triplet CSS custom properties in inline
`<style>` blocks, e.g. `--heading-color: 46, 42, 57`. The engine parses these, converts
`R, G, B` triplets to hex, and infers a semantic role from the variable name by stripping
`--` and the `-color` suffix (e.g. `--primary-button-text-color` → role
`primary_button_text`).

### Typography extraction strategy

Font families and weights are also exposed as CSS custom properties:
`--heading-font-family`, `--text-font-family`, `--base-font-size`,
`--heading-font-weight`. The engine collects all distinct `font-family` declarations seen
across inline styles as `fontStacks`, and extracts Google Fonts / `@font-face` family
names as `webFonts`.

### Parallel fetch

`extractStore()` fires the page HTML fetch and the `.json` product fetch concurrently
via `Promise.all`. HTML is parsed with Cheerio; the JSON is normalised by the product
extractor. All four sub-extractors (product, sections, styles, meta) run over the same
in-memory parsed objects — no second network round-trip.

### Four extractor modules, one orchestrator

| Module | Input | Output |
|---|---|---|
| `extractProduct` | raw product JSON | `ProductData` |
| `extractSections` | Cheerio API | `Section[]` |
| `extractColors` | Cheerio API | `ColorToken[]` |
| `extractTypography` | Cheerio API | `Typography` |
| `extractMeta` | Cheerio API + URL | `PageMeta` |

`extractStore(url)` orchestrates all five and assembles `StoreExtract`.

---

## Testing Decisions

### What makes a good test

Test the external behaviour of `extractStore(url)` — the shape and key values of the
returned `StoreExtract` — not the internal extractor functions. Internal extractors are
implementation details; the integration boundary is `extractStore()`.

A test is good if:
- It passes a real URL and asserts meaningful values in the result
- It would catch a regression where an extractor silently returns empty data
- It does not assert on every field — only the ones that prove the extractor did real work

### Test cases

Three integration tests, one per sample URL. Each test calls `extractStore(url)` and
asserts:

**Test 1 — `officialquasi.com/products/bio-collagen-mask`**
- `product.title` is `"Collagen Glow Up Mask 2.0"` (confirmed from `.json`)
- `product.images` has at least 1 entry
- `sections` has at least 3 entries
- `sections` contains at least one entry with `category: "product_main"`
- `colors` has at least 3 entries, each with a non-empty `hex` matching `#[0-9a-f]{6}`
- `typography.headingFont` is non-null

**Test 2 — `mellowsleep.com/products/cloud-alignment-pillow`**
- `product.title` is `"CloudAlign™ Pillow"` (confirmed from `.json`)
- `product.variants` has at least 1 entry
- `sections` has at least 3 entries
- `colors` has at least 3 entries
- `typography.bodyFont` is non-null

**Test 3 — `bleame.com/products/crystal-hair-eraser`**
- `product.title` is `"Bleame Crystal Hair Eraser"` (confirmed from `.json`)
- `product.featuredImage` is a non-empty string
- `sections` has at least 5 entries (bleame has the richest page structure: 18 sections observed)
- `sections` contains an entry with `category: "faq"` (confirmed from raw section ids: `__faq_Udk3h6`)
- `typography.headingFont` contains `"Poppins"` (confirmed: `--heading-font-family: Poppins, sans-serif`)
- `colors` contains a token with `role: "heading"` and `hex: "#2e2a39"` (confirmed: `--heading-color: 46, 42, 57`)

### Test runner

No test runner is currently configured. Add `vitest` as a dev dependency — it supports
native ESM and TypeScript out of the box, matching the project's `"type": "module"` + `tsx`
setup. Tests live in `src/__tests__/`.

---

## Out of Scope

- **Anti-crawling bypass** — Cloudflare, JS challenges, login walls. Engine targets open storefronts only.
- **Headless browser / JS rendering** — not needed for the three sample stores; deferred to Level 4.
- **Asset downloading** — images, fonts, and CSS files are referenced by URL in the output, not fetched or stored.
- **Shopify Liquid or theme file access** — engine works from public HTTP only, no Shopify Partner API or theme access.
- **Level 2 section rebuilding** — selecting and populating Blocky sections from the extract is out of scope; this engine only produces the data.
- **Level 3 visual application** — applying colours and fonts to rebuilt sections is out of scope.
- **Multiple pages per store** — engine extracts one product page per call. Multi-page crawling (collection, home, about) is a future concern.
- **Caching** — the engine always fetches live. Caching strategy (TTL, storage) is a caller concern.
- **Rate limiting / concurrency** — no built-in throttling. Callers handle concurrency if running at scale.

---

## Further Notes

- The `SectionCategory` vocabulary is intentionally aligned with Blocky's section library. Any new Blocky section types should be reflected here.
- The `"unknown"` category is a valid output for custom liquid sections or third-party app blocks that don't map to any Blocky section. Level 2 should skip unknowns.
- Bleame (`bleame.com`) had 18 detected section IDs on the product page — the richest of the three samples. It is the best store to use for integration testing section detection coverage.
- Colour triplets from Shopify are `R, G, B` integers (0–255), not percentages. The normalisation to hex is straightforward: `(r << 16) | (g << 8) | b`.
- `mellowsleep.com` uses a Shopify Alchemy-style RTE (`alchemy-rte` class) in its product body HTML. The HTML-strip logic in the product extractor should handle this correctly since it strips all tags.
