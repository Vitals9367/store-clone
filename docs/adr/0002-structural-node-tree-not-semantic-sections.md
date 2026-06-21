# Engine outputs a structural Node Tree; semantic categorization is deferred to Level 2

The extraction engine's `StoreExtract` carries a faithful **Node Tree** (each meaningful DOM
element/text node, following the DOM) plus deterministic theme summaries (product, colors,
typography, meta). It does **not** segment the page into categorized Blocky components
(hero/faq/reviews/…). That semantic interpretation is Level 2's job — Level 2 reads the Node Tree
and maps it onto Blocky's vocabulary.

Why this shape, and why no `SectionCategory` enum, LLM, or theme-aware parser in this engine:

- **Deterministic.** Following the DOM is exact and testable. Semantic segmentation is fuzzy; doing
  it here would force either brittle per-builder parsers (every new GemPages/PageFly/Shogun variant
  breaks them) or an LLM in the critical path (cost, latency, non-determinism).
- **The GemPages problem dissolves.** A structural capture doesn't care whether a block is a
  `shopify-section-*` or a `gem-*` row — DOM is DOM. Builder-awareness is unnecessary.
- **Correct ownership.** Per the domain model, Level 2 "selects matching Blocky sections." Mapping
  structure to components is downstream; the engine's job is faithful structure + theme tokens +
  product.

Trade-off accepted: `StoreExtract` does not hand Level 2 pre-categorized sections — Level 2 runs
its own mapping over the Node Tree. Acceptable, since Level 2 is out of scope for this engine.

Considered and rejected: an in-engine LLM segmentation pass over a DOM skeleton (B2). Robust and
builder-agnostic, but adds non-determinism, per-page cost, and an API dependency to the graded path
for a job that belongs downstream.

Status: accepted. Demotes the earlier `Section` / `SectionCategory` / `SectionContent` concepts to
Level 2.
