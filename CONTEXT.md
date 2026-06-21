# Clone.Store Extraction Engine — Domain Glossary

Terms resolved during design grilling. Implementation details live in code, not here.

---

## Product Page
The single Shopify product URL a user pastes into Clone.Store. This is the engine's input unit. Not a store home page, not a collection page — specifically a `/products/<handle>` URL.

## StoreExtract
The engine's output for one Product Page. Contains: **product data** (from the `.json` endpoint), the **Node Tree** (faithful DOM structure — the centerpiece), the **color palette** (ColorTokens), **typography**, and **page metadata**. It does **not** carry semantic, categorized Sections — interpreting the Node Tree into Blocky components is Level 2's job (see below). Consumed by Level 2 and Level 3 Clone.Store workflows.

## Semantic Sections (deferred — Level 2)
Interpreting the Node Tree into discrete, categorized Blocky components (hero / faq / reviews / …) is **not** done by this engine. It is Level 2's job: Level 2 reads a StoreExtract's Node Tree and selects + populates matching Blocky sections. The engine delivers faithful structure (the Node Tree) and theme tokens; the semantic mapping to Blocky's component vocabulary lives downstream. (Earlier designs put a `SectionCategory` enum here; that was demoted when the engine's output became the structural Node Tree, not categorized sections.)
_Avoid_: SectionCategory, segmentation (not concepts this engine owns).

## ColorToken
A single color from the theme's palette, extracted from CSS custom properties. Has a hex value and an inferred semantic role (e.g. `heading`, `primary_button`). Shopify themes declare duplicate `root_*` variants (`--root-heading-color` alongside `--heading-color`); these are collapsed — `root_` prefix is stripped and tokens with identical hex+role are deduplicated. The palette is clean, not a raw CSS variable dump.

## Typography
The theme's font configuration: heading font family, body font family, base size, font stacks, web font references, and weights.

## Extraction Engine
The TypeScript/Node module that exports `extractStore(url: string): Promise<StoreExtract>`. This is the public interface. Capture uses a headless browser (Playwright) so client-rendered sections (e.g. GemPages on officialquasi) are present in the captured DOM — a static HTML fetch misses them. Product data still comes from the static `/products/<handle>.json` endpoint (structured, no scraping). The CLI (`npm run dev -- <url>`) is a dev convenience only, not the deliverable. Callers (e.g. a Next.js API route) import `extractStore` directly.

Error contract: throws only on fetch failure (network error, non-2xx, timeout). For non-Shopify pages or partial extraction, returns a `StoreExtract` with null/empty fields — no throw. Null fields signal "not found"; caller decides whether that's acceptable.

## Node Tree
The structural capture of a Product Page: every meaningful DOM element and text node, flattened with parent/child references, captured by Playwright. It is the centerpiece of the StoreExtract and is **persisted** (it is the deliverable, not a throwaway intermediate). The Liquid Section is derived from it for Page Preview. Each meaningful DOM element and text node becomes a node; the tree follows the DOM faithfully — there is no semantic segmentation or categorization in this engine.

## Liquid Section
The recreation artifact built from the Node Tree: a drop-in Shopify section (`.liquid` markup + `{% schema %}`, linked CSS, and a `product.<handle>.json` template). This is the Clone.Store-proper output. It is source, not directly viewable — it needs a Liquid engine and product context to become HTML.
_Avoid_: clone, 1-1 clone (implies pixel fidelity is the goal — it is not).

## Page Preview
The Liquid Section rendered to viewable HTML via a Liquid engine (`liquidjs`) fed the captured product data, used to eyeball that capture worked. One renderer only — there is no separate self-contained HTML renderer (that would drift from the Liquid). Inside this engine the Preview is a visualization aid; the graded deliverable is the StoreExtract.

## Level 2
Clone.Store workflow that uses a StoreExtract to select matching Blocky sections and populate them with product content. Out of scope for the extraction engine itself.

## Level 3
Clone.Store workflow that applies ColorTokens and Typography from a StoreExtract to the rebuilt sections. Out of scope for the extraction engine itself.
