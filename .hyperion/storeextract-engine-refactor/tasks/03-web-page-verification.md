## Parent

`../prd.md`

## What to build

The user-facing page plus end-to-end verification over the three required sample stores.

- **React page** (`apps/web`) — paste a Product Page URL → `POST /api/jobs` → subscribe to the SSE
  progress stream → on completion render the `StoreExtract` (product, colors, typography, meta
  summary) and a link to the Page Preview (`/captures/:id/preview`).
- **Sample verification** — an opt-in live integration test that runs the three sample URLs
  (`officialquasi.com/products/bio-collagen-mask`,
  `mellowsleep.com/products/cloud-alignment-pillow`,
  `bleame.com/products/crystal-hair-eraser`) through real Playwright and asserts each `StoreExtract`
  has a non-empty Node Tree, colors, typography, and `meta.title`. Not in default CI.
- **Fixtures** — commit one captured Node Tree fixture per sample store under
  `apps/api/test/fixtures/` so the deterministic extractor/converter tests in slices 01/02 run
  against all three (keep the existing `bleame-crystal-hair-eraser.json`).

## Acceptance criteria

- [ ] The React page captures a URL, shows live progress, and renders the resulting `StoreExtract`
      plus a working Preview link.
- [ ] An opt-in integration test produces a populated `StoreExtract` for all three sample URLs.
- [ ] A committed Node Tree fixture exists for each of the three sample stores.

## Blocked by

- `00-capture-storeextract-spine.md` (richer once `01` and `02` land, but not blocked by them)
