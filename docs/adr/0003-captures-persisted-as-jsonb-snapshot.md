# Captures persisted as a jsonb snapshot, not a relational node table

A capture is stored as one `captures` row with the `StoreExtract` (including the Node Tree) in a
`jsonb` column, plus a cached `preview_html` and a few promoted query columns (source_url, slug,
status, node_count, captured_at). We do **not** model the Node Tree as a relational `nodes` table.

A capture is an immutable, read-only snapshot replicated from an external page: we never re-parent
a node, never move a subtree, and always read the whole tree back. Per
[Modeling Hierarchical Trees in Postgres](https://leonardqmarcq.com/posts/dos-and-donts-of-modeling-hierarchical-trees-in-postgres),
that read-only-external-replication case is exactly where a `parent_id` adjacency table earns
nothing — it would add thousands of node rows per page and reassembly-on-read to buy per-node
queries and subtree-moves we never perform. The Node Tree's `nodes` field is already a flat
adjacency dict, so jsonb preserves that structure and returns JSON with zero reassembly.

The Liquid Section is not persisted — it is derived on demand from `store_extract.nodeTree`. Only
`preview_html` (the rendered Liquid) is cached, so viewing needs neither browser nor Liquid engine
at request time.

Trade-off accepted: no SQL querying of individual nodes. Not needed — captures are read whole.

Deferred: splitting binary assets into a `capture_assets` table for cross-capture dedupe. A later
migration if/when dedupe is wanted; not v1.

Status: accepted.
