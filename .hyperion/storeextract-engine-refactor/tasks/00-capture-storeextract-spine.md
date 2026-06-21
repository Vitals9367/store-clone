## Parent

`../prd.md`

## What to build

The walking skeleton: one end-to-end path from a pasted Product Page URL to a persisted
`StoreExtract` returned as JSON. Thin but complete through every layer.

- **Capture** behind `CaptureFacade.capture(url): Promise<NodeTree>` — Playwright headless Chromium
  (ADR 0001) driving the existing subservices (browser session, DOM walk, stylesheet, assets,
  widgets), with a `NodeTreeBuilder` assembling the Node Tree in one place (no in-place mutation
  scattered across services). The Node Tree is the existing `PageDocument` model, evolved/renamed.
- **Extraction** behind `ExtractionFacade.extract(...)` with **only** `ProductExtractor` for this
  slice — product data from the static `/products/<handle>.json` endpoint. Produces
  `StoreExtract { source, slug, capturedAt, product, nodeTree }` (colors/typography/meta come in
  slice 01).
- **`ClonerService.extractStore(url): Promise<StoreExtract>`** — pure (capture + extract), no
  persistence, importable directly.
- **Persistence** — a `Capture` TypeORM entity (`store_extract` jsonb + query columns:
  source_url, slug, status, node_count, captured_at), a migration (not `synchronize`), and a
  `CaptureRepository` (save + findJson + list).
- **Job + API** — BullMQ `CaptureProcessor` calls `extractStore` then `CaptureRepository.save`
  (status `queued → capturing → extracting → ready|failed`); `POST /jobs { url }`, `GET /jobs/:id`,
  `GET /captures`, `GET /captures/:id`.

Replaces the `CaptureService` god-object. Follow `docs/nestjs-conventions.md`.

## Acceptance criteria

- [ ] `extractStore(url)` returns a `StoreExtract` with populated `product` and a non-empty
      `nodeTree` (root + nodes), with no DB or filesystem writes (asset binaries to `/files` only).
- [ ] Capture uses Playwright; `officialquasi` (GemPages) yields a non-empty node tree.
- [ ] A `Capture` row persists the `StoreExtract` as jsonb via a migration; `synchronize` stays off.
- [ ] `POST /jobs { url }` enqueues; the processor captures, extracts, and persists with status
      transitions; `GET /captures/:id` returns the `StoreExtract` JSON; `GET /captures` lists it.
- [ ] Tests: `ProductExtractor` is unit-tested against a committed Node Tree fixture; a
      `CaptureRepository` save→findJson round-trip returns a deep-equal `StoreExtract`.
- [ ] `CaptureService` god-object is gone; capture logic lives behind `CaptureFacade` +
      `NodeTreeBuilder`.

## Blocked by

- None — can start immediately.
