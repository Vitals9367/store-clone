# PRD: StoreExtract Engine — Data-Layer & Service Refactor

**Status:** ready-for-agent
**Area:** `apps/api/src/cloner`, `apps/api/src/jobs`
**Companion:** [`docs/nestjs-conventions.md`](../docs/nestjs-conventions.md) ·
[`CONTEXT.md`](../CONTEXT.md) · ADRs [0001](../docs/adr/0001-headless-browser-capture.md),
[0002](../docs/adr/0002-structural-node-tree-not-semantic-sections.md),
[0003](../docs/adr/0003-captures-persisted-as-jsonb-snapshot.md)

> This PRD was rewritten after a design grilling that corrected the target product. The earlier
> draft aimed at a Liquid 1-1 fidelity clone; the real deliverable is a **StoreExtract** built on a
> structural **Node Tree**. See the ADRs for the load-bearing decisions.

---

## Problem Statement

The cloner's data layer and services are tangled, and worse, they drifted from the documented
product. The graded deliverable (per `CONTEXT.md`) is `extractStore(url): Promise<StoreExtract>` —
product data, a faithful page structure, colors, typography, metadata — that feeds Clone.Store's
Level 2/3 Blocky workflows. The code instead grew into a Liquid 1-1 fidelity clone with a
god-object `CaptureService`, filesystem-JSON persistence (slug collisions on concurrent jobs),
duplicated node-tree traversal, and no database. I can't reason about it or extend it safely.

## Solution

Refactor into a clean NestJS app (NestJS chosen for structure, DI, and readability — the whole app
ships) organized as four concerns, with Postgres as the source of truth:

1. **Capture (Facade + Builder).** `CaptureFacade.capture(url)` drives Playwright and the
   subservices (browser, DOM walk, stylesheet, assets, widgets) and a `NodeTreeBuilder` assembles
   the **Node Tree** in one place — no in-place mutation across services. Headless browser, because
   client-rendered builders (GemPages) aren't in static HTML (ADR 0001).
2. **Extraction (Facade + deterministic extractors).** `ExtractionFacade.extract(nodeTree, productJson, head)`
   runs four pure extractors → product, colors, typography, meta — producing the `StoreExtract`. No
   LLM, no theme-aware parser, no semantic section categorization (ADR 0002).
3. **Preview (Visitor + liquidjs).** `LiquidConverter` walks the Node Tree → a Liquid Section;
   `LiquidRenderer` renders it with `liquidjs` + captured product data → viewable HTML. This is a
   visualization aid, not the deliverable.
4. **Persistence (Repository).** A `Capture` entity stores the `StoreExtract` (incl. Node Tree) as
   `jsonb` + a cached `preview_html`; `CaptureRepository` saves and returns JSON (ADR 0003).

**Boundary:** `ClonerService.extractStore(url): Promise<StoreExtract>` is **pure** (capture +
extract, no persistence) so a Next.js route can import it directly. The **BullMQ job** wraps the
side effects: `extractStore` → render preview → persist.

---

## Domain shape

```ts
interface StoreExtract {
  source: string; slug: string; capturedAt: string;
  product: ProductData;   // from /products/<handle>.json
  nodeTree: NodeTree;     // evolved PageDocument: root, nodes, cssBundle, fonts, assets, widgets
  colors: ColorToken[];   // deterministic pass over :root CSS custom props (+ root_ dedup)
  typography: Typography; // heading/body family, base size, stacks, weights
  meta: PageMeta;         // title, description, OG/Twitter, canonical, favicon, JSON-LD
}
```

The Node Tree is the existing `PageDocument` model, evolved/renamed (`nodes` dict, `cssBundle`,
`fonts`, `assets`, `widgets`). `colors`/`typography`/`meta`/`product` are deterministic sibling
summaries, not part of the structure.

---

## Design Patterns (per https://refactoring.guru/design-patterns)

| Pattern | Applied to | Mess it removes |
|---|---|---|
| **Facade** | `CaptureFacade`, `ExtractionFacade` (under `ClonerService`) | god-object `CaptureService` |
| **Builder** | `NodeTreeBuilder` assembles the tree from stage outputs | scattered in-place mutation; order-dependence |
| **Visitor** | `NodeTreeWalker` shared by `LiquidConverter` / tree-walking extractors | duplicated `renderNode` traversal |
| **Repository** | `CaptureRepository` over the `Capture` entity | filesystem-JSON, slug races, no queryability |
| **Strategy** | per-type widget detection | branchy pattern-matching |

---

## Module layout (target)

```
apps/api/src/cloner/
  models/
    node-tree.ts            # NodeTree (evolved PageDocument)
    store-extract.ts        # StoreExtract, ColorToken, Typography, PageMeta, ProductData
  capture/
    capture.facade.ts       # capture(url) -> NodeTree
    browser-session.service.ts
    dom-walker.service.ts
    stylesheet.service.ts
    asset.service.ts        # downloads binaries to /files; metadata only
    widget-detector.service.ts
    node-tree.builder.ts
  extraction/
    extraction.facade.ts    # extract(nodeTree, productJson, head) -> StoreExtract
    product.extractor.ts
    color.extractor.ts
    typography.extractor.ts
    meta.extractor.ts
  preview/
    node-tree.walker.ts     # Visitor traversal (shared)
    liquid.converter.ts     # NodeTree -> Liquid Section (kept)
    liquid.renderer.ts      # Liquid + product -> HTML via liquidjs
  persistence/
    capture.entity.ts
    capture.repository.ts
  cloner.service.ts         # extractStore(url) -> StoreExtract (PURE)
  cloner.module.ts
```

**Removed from current code:** `HtmlRenderer` (self-contained HTML — replaced by the liquidjs
preview, one renderer, no drift) and `VerifyService` (pixel-diff — fidelity isn't graded under
ADR 0002; demote to an optional dev script, not a provider).

---

## Persistence

```
captures
  id            uuid pk
  source_url    text
  slug          text
  status        text        (queued|capturing|extracting|ready|failed)
  store_extract jsonb       <- full StoreExtract incl Node Tree (the deliverable)
  preview_html  text        <- rendered Liquid (liquidjs), cached for instant view
  node_count    int
  captured_at   timestamptz
  created_at    timestamptz
```

`autoLoadEntities: true`, `synchronize: false` (already configured) — add a migration, do not flip
synchronize. Liquid source is **not** persisted; derive on demand from `store_extract.nodeTree`.

### API

- `POST /jobs { url }` → `{ jobId }` (enqueue capture).
- `GET /jobs/:id` / `GET /jobs/:id/stream` → job state/progress; result references a `captureId`.
- `GET /captures` → list `{ id, sourceUrl, slug, status, nodeCount, capturedAt }`.
- `GET /captures/:id` → `store_extract` JSON (the deliverable).
- `GET /captures/:id/preview` → `preview_html`.
- `GET /captures/:id/liquid` → Liquid Section regenerated from `nodeTree`.

---

## User Stories

1. As a caller, I want `extractStore(url)` to return a `StoreExtract`, so that a Next.js route can
   import it directly without the queue.
2. As a developer, I want capture behind `CaptureFacade.capture(url)`, so that I call one method
   instead of wiring six services.
3. As a developer, I want the Node Tree assembled in `NodeTreeBuilder`, so that the result doesn't
   depend on which subservice ran first.
4. As a developer, I want capture to use Playwright, so that GemPages/client-rendered sections are
   present in the Node Tree (officialquasi).
5. As a developer, I want product data from `/products/<handle>.json`, so that title/price/variants/
   images are exact and need no scraping.
6. As a developer, I want a deterministic `ColorExtractor` over `:root` CSS custom props with
   `root_` dedup, so that the palette is clean, not a raw variable dump.
7. As a developer, I want a deterministic `TypographyExtractor`, so that heading/body families,
   base size, and weights are captured.
8. As a developer, I want a `MetaExtractor` (title, OG/Twitter, canonical, favicon, JSON-LD), so
   that the extract carries page metadata.
9. As a developer, I want the engine to NOT categorize sections, so that the brittle/fuzzy semantic
   mapping stays in Level 2 where it belongs.
10. As a developer, I want each capture saved as a Postgres row, so that concurrent jobs for the
    same URL don't overwrite each other.
11. As a developer, I want `GET /captures/:id` to return the `StoreExtract` JSON, so that the
    frontend and Level 2/3 consume it directly.
12. As a developer, I want `GET /captures/:id/preview` to serve cached `preview_html`, so that I can
    eyeball the captured page without re-rendering.
13. As a developer, I want the Liquid Section regenerated on demand from the stored Node Tree, so
    that I don't persist derivable artifacts.
14. As a developer, I want one `NodeTreeWalker` (Visitor), so that the Liquid converter and any
    tree-walking extractor share one traversal.
15. As a developer, I want the BullMQ job to call `extractStore`, render the preview, and persist,
    so that the job layer holds the side effects and `extractStore` stays pure.
16. As a developer, I want all new code to follow `docs/nestjs-conventions.md`, so that the module
    stays idiomatic.
17. As a developer, I want a DB migration (not `synchronize`), so that schema changes are explicit.
18. As a developer, I want each of the three sample stores (officialquasi, mellowsleep, bleame) to
    produce a `StoreExtract` with the expected fields populated, so that the engine is verified.

---

## Implementation Decisions

- **Capture engine:** Playwright headless Chromium (ADR 0001). Product via static `.json`.
- **`extractStore` is pure:** `ClonerService.extractStore(url)` = `CaptureFacade.capture` →
  `ExtractionFacade.extract`. No DB, no FS except asset binaries (served at `/files`).
- **Extractors are pure functions** over the Node Tree (+ product.json + head tags). Offline,
  fixture-driven.
- **No LLM, no theme-aware parser, no semantic sections** (ADR 0002).
- **Node Tree = evolved `PageDocument`.** Reused, not duplicated.
- **Persistence:** one `Capture` entity, `store_extract` jsonb + `preview_html`, derive Liquid on
  demand (ADR 0003). `CaptureRepository` wraps the injected `Repository<Capture>`.
- **Preview:** `LiquidConverter` (kept) → `LiquidRenderer` via `liquidjs` (new dep). Drop
  `HtmlRenderer`.
- **Job:** `CaptureProcessor` (concurrency 2) → `extractStore` → render preview → `repo.save`,
  status `queued → capturing → extracting → ready|failed`.
- **`ClonerPaths`** shrinks to asset-on-disk paths only (`samples/`, `output/`, `theme/` helpers
  removed — document lives in the DB; Liquid is regenerated, not written to disk).

---

## Testing Decisions

Assert external behavior — the `StoreExtract` a consumer sees — not internal call order. Prefer
pure, fixture-driven tests; the browser is touched once to produce fixtures, not in CI.

**Seams (highest first):**

1. **Extractors** (best seam, pure) — run `ColorExtractor`, `TypographyExtractor`, `MetaExtractor`,
   `ProductExtractor` over a committed **Node Tree fixture** per sample store. Assert: colors
   non-empty + `root_` collapsed, typography heading/body families present, `meta.title` set,
   `product.title`/`price` from the `.json`. No browser.
2. **`LiquidConverter` + `LiquidRenderer`** (pure) — convert the fixture's Node Tree → Liquid, render
   via `liquidjs` + fixture product → HTML; assert it contains the product title and key blocks.
   **Prior art:** existing `apps/api/src/cloner/cloner.spec.ts` — port its render/convert contract.
3. **`CaptureRepository` round-trip** (DB seam) — `save(extract)` then `findJson(id)` returns a
   deep-equal `StoreExtract`; `list()` includes it. Local Postgres or rolled-back test DB.
4. **`extractStore(url)`** (integration, live, opt-in) — runs the three sample URLs through real
   Playwright; assert each `StoreExtract` has a non-empty Node Tree, colors, typography, and
   `meta.title`. Not in default CI.

**Fixtures:** commit one captured Node Tree per sample store under `apps/api/test/fixtures/` (keep
the existing `bleame-crystal-hair-eraser.json`); regenerate via the live capture when the model
changes.

---

## Out of Scope

- Semantic section segmentation / `SectionCategory` / Blocky mapping — Level 2 (ADR 0002).
- LLM-based extraction — rejected (ADR 0002).
- Theme-aware / page-builder-specific parsers — not needed under a structural capture.
- Pixel-fidelity verification (`VerifyService`) — fidelity isn't the goal; demote to dev script.
- `capture_assets` table / cross-capture asset dedupe — deferred migration (ADR 0003).
- Relational per-node table / `ltree` / closure table — rejected (ADR 0003).
- S3/object storage for assets — filesystem + `/files` stays for v1.
- Auth on endpoints; splitting the worker into a separate deploy.

## Further Notes

- The three sample stores must each yield a populated `StoreExtract`. officialquasi (GemPages) is
  the hardest and the reason capture is browser-based.
- `liquidjs` is a new dependency (preview rendering).
- Follow `docs/nestjs-conventions.md` for every new provider/entity/module.
- No issue tracker is wired into this repo, so this PRD lives in `plans/`. Move it to the tracker
  and apply `ready-for-agent` when one is connected. Linear MCP is available if you want it pushed.
