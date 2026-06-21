## Parent

`../prd.md`

## What to build

The Page Preview path: turn the persisted Node Tree into a viewable Liquid recreation.

- **`NodeTreeWalker`** — a shared Visitor traversal of the Node Tree.
- **`LiquidConverter`** — port the existing converter onto `NodeTreeWalker`; Node Tree → Liquid
  Section (`.liquid` markup + `{% schema %}`, linked CSS, `product.<handle>.json` template).
- **`LiquidRenderer`** — render the Liquid Section to HTML via `liquidjs` (new dependency) fed the
  captured product data. One renderer, no separate self-contained HTML path.
- **Persist** `preview_html` on the `Capture` row at job time (rendered once); regenerate the Liquid
  source on demand (not persisted).
- **API** — `GET /captures/:id/preview` (cached `preview_html`), `GET /captures/:id/liquid`
  (Liquid regenerated from `store_extract.nodeTree`).
- **Remove** `HtmlRenderer` (self-contained HTML — superseded) and `VerifyService` (pixel-diff —
  fidelity isn't graded under ADR 0002; demote to an optional dev script if kept at all).

## Acceptance criteria

- [ ] The capture job renders the Liquid Section via `liquidjs` and stores `preview_html`.
- [ ] `GET /captures/:id/preview` returns viewable HTML containing the product title and key blocks,
      with no re-capture and no Liquid engine at request time.
- [ ] `GET /captures/:id/liquid` regenerates the Liquid Section (with `{% schema %}` and
      `{{ product.* }}` bindings) from the stored Node Tree.
- [ ] `LiquidConverter` and any tree-walking code share `NodeTreeWalker` (no duplicated traversal).
- [ ] `HtmlRenderer` and `VerifyService` are no longer wired as providers.
- [ ] Converter/renderer unit-tested against a committed Node Tree fixture (port the existing
      `cloner.spec.ts` render/convert contract).

## Blocked by

- `00-capture-storeextract-spine.md`
