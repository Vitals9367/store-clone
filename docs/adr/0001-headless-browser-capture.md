# Headless browser capture, not static scrape

The extraction engine captures the Product Page with a headless browser (Playwright), not a
static HTML fetch. Client-rendered page builders — notably GemPages on `officialquasi`, one of
our three required sample stores — render their sections in the browser, so those sections are
absent from the server HTML. A static fetch would extract an empty/degraded Node Tree for such
stores. Product data is the exception: it still comes from the static `/products/<handle>.json`
endpoint (structured, no scraping needed).

Trade-off accepted: Playwright is slower and heavier (Chromium per capture, ~300-500MB, hence the
BullMQ concurrency cap) than a static fetch. We pay that cost to capture every store faithfully
rather than only native-theme stores.

Status: accepted. Supersedes the earlier "static scrape only — no headless browser" note in the
original domain design.
