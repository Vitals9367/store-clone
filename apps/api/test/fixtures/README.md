# Test Fixtures

Committed Node Tree snapshots used by the deterministic extractor and converter
tests in slices 01 and 02. Each file is a full `PageDocument` / `NodeTree` JSON
captured from one of the three required sample stores.

## Files

| File | Store | URL |
|---|---|---|
| `bleame-crystal-hair-eraser.json` | Bleame | https://bleame.com/products/crystal-hair-eraser |

Fixtures for `officialquasi-bio-collagen-mask.json` and
`mellowsleep-cloud-alignment-pillow.json` are produced by the live integration
test (see below) and will be committed once the capture engine supports those
stores end-to-end.

## Regenerating fixtures

Run the live integration test with `RUN_LIVE=1` to hit real Playwright and
produce fresh `StoreExtract` objects. Save the `nodeTree` field of the result
as a new fixture file:

```bash
# From the repo root
RUN_LIVE=1 pnpm --filter api test test/live-extract.spec.ts
```

The test prints each `StoreExtract` so you can copy the `nodeTree` portion and
save it under `apps/api/test/fixtures/<slug>.json`.

Fixtures should be regenerated when:
- The `PageDocument` / `NodeTree` model changes shape
- A sample store updates its page structure significantly
- The capture engine changes how it walks the DOM
