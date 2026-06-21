## Parent

`../prd.md`

## What to build

Add the three deterministic theme extractors to `ExtractionFacade`, surfaced through the existing
`StoreExtract` and `GET /captures/:id` endpoint. All pure functions over the captured Node Tree /
its CSS — no LLM, no browser at extraction time (ADR 0002).

- **`ColorExtractor`** → `ColorToken[]` from `:root` CSS custom properties. Collapse Shopify's
  duplicate `root_*` variants (strip `root_` prefix, dedupe tokens with identical hex+role); infer
  a semantic role from the variable name (e.g. `--heading-color` → `heading`). Clean palette, not a
  raw variable dump.
- **`TypographyExtractor`** → `Typography`: heading font family, body font family, base size, font
  stacks, web font references, weights.
- **`MetaExtractor`** → `PageMeta`: title, description, OG/Twitter tags, canonical URL, favicon,
  JSON-LD blocks.

`StoreExtract` gains `colors`, `typography`, `meta`. `ExtractionFacade.extract` runs all four
extractors now.

## Acceptance criteria

- [ ] `GET /captures/:id` returns a `StoreExtract` with populated `colors`, `typography`, and `meta`
      alongside `product` and `nodeTree`.
- [ ] `ColorExtractor` collapses `root_*` duplicates — no two tokens with identical hex+role; roles
      inferred from variable names.
- [ ] `TypographyExtractor` reports heading and body font families and base size.
- [ ] `MetaExtractor` reports `title` and at least canonical + OG when present.
- [ ] Each extractor is unit-tested against committed Node Tree fixtures (assert palette dedup,
      font families, `meta.title`) — no browser in these tests.

## Blocked by

- `00-capture-storeextract-spine.md`
