# Shopify Page Cloner — monorepo

Capture a Shopify product page, generate a Liquid theme section, run it as an
async job behind a React page.

```
apps/api          NestJS + BullMQ — enqueue capture jobs, run them, stream progress (SSE).
                  The capture pipeline lives here as injectable providers (src/cloner/*).
apps/web          React + Vite — paste URL, watch progress, download the Liquid section
```

## Flow

```
React page ──POST /api/jobs──► NestJS ──enqueue──► BullMQ (Redis)
                                                       │
                                          @Processor('capture'), concurrency 2
                                                       │
                                   PipelineService: CaptureService -> HtmlRenderer -> LiquidConverter
                                                       │
                          progress (job.updateProgress) ──► SSE ──► progress bar
                          artifacts written to data/ ──► served at /files/...
```

The heavy work (headless Chromium capture, asset downloads) runs in the BullMQ
worker, not the request — the API returns a `jobId` immediately. For v1 the
worker runs in the same Nest process; the `@Processor` can move to a standalone
`apps/worker` deploy with no code change.

## Quickstart

```bash
make dev          # starts redis + postgres (docker), installs, runs api + web
```

`make dev` brings up the backing services (healthchecked), ensures deps +
Chromium, then runs `pnpm dev` (Turbo) → api on :3001, web on :5173.

Manual equivalent:

```bash
docker compose up -d --wait     # redis (:6380) + postgres (:5434)
pnpm install
pnpm exec playwright install chromium
pnpm dev
```

Other make targets: `make up` / `make down` / `make logs` / `make clean`.

## Monorepo (pnpm + Turbo)

```
apps/api          NestJS + BullMQ + TypeORM. Capture pipeline inlined as a Nest
                  module: src/cloner/ (ClonerModule providers) + src/jobs/ (queue)
apps/web          React + Vite
tooling/*         shared eslint / prettier / typescript configs (@tooling/*)
infra/prod/       full-stack docker-compose for VM deploy (see its README)
```

The cloner is `apps/api/src/cloner/` — `ClonerModule` registers `CaptureService`,
`HtmlRenderer`, `LiquidConverter`, etc. as injectable providers; `PipelineService`
injects them and the BullMQ `@Processor` drives them.

Root scripts run through Turbo: `pnpm build`, `pnpm test`, `pnpm typecheck`,
`pnpm lint`, `pnpm format`. Dependency versions are pinned via pnpm catalogs in
`pnpm-workspace.yaml`.

## Production deploy

See [`infra/prod/README.md`](infra/prod/README.md) — `docker compose up -d --build`
on a VM brings up web + api + redis + postgres; app served on port 80.

Open the web page, paste a product URL (e.g.
`https://bleame.com/products/crystal-hair-eraser`), Clone → progress bar →
preview link + Liquid downloads.

### Env

| Var | Default | Purpose |
|-----|---------|---------|
| `PORT` | 3001 | API port |
| `REDIS_HOST` / `REDIS_PORT` | localhost / 6379 | BullMQ connection |
| `CLONER_DATA_DIR` | `<cwd>/data` | where artifacts are written + served |

## API

| Route | Purpose |
|-------|---------|
| `POST /jobs { url }` | enqueue a capture job → `{ jobId }` |
| `GET /jobs/:id` | job state + progress + result |
| `GET /jobs/:id/stream` | SSE: live status until completed/failed |
| `GET /files/output/<slug>.html` | preview HTML |
| `GET /files/theme/sections/<slug>.liquid` | generated section |


## Notes / limits

- **Concurrency is capped at 2** — each Playwright Chromium is ~300-500MB; a
  spike queues rather than forking browsers.
- Per-slug output dirs isolate concurrent jobs (same-slug re-runs overwrite).
- The API is built with `tsc` (not tsx/esbuild) because NestJS DI needs
  `emitDecoratorMetadata`, which esbuild does not emit reliably. Dev uses
  `tsc-watch`.
- Storage is the local filesystem (`data/`); swap for S3 behind the same write
  points later.
- Desktop-only capture (1440px); product binding is heuristic value-matching.
