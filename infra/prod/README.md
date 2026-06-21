# Production deploy (single VM)

Runs the whole stack in containers: **web (nginx) + api (NestJS/BullMQ +
Playwright) + redis + postgres**. The web container reverse-proxies the API, so
only port 80 is exposed.

## Spin up on a VM

```bash
# prerequisites on the VM: docker + docker compose plugin
git clone <repo> && cd <repo>/infra/prod
cp .env.example .env          # set a real POSTGRES_PASSWORD
docker compose up -d --build  # builds images, starts all 4 services
```

App is then on `http://<vm-ip>/`.

```bash
docker compose ps             # health
docker compose logs -f api    # worker / capture logs
docker compose down           # stop (add -v to wipe volumes)
```

## What runs where

| Service | Image | Exposed | Notes |
|---------|-------|---------|-------|
| web | nginx (built from `apps/web`) | **80** | static React build + proxy `/api`, `/files` → api |
| api | Playwright base (built from `apps/api`) | internal 3001 | HTTP + BullMQ worker (Chromium in-image) |
| redis | redis:7 | internal | BullMQ broker |
| postgres | postgres:16 | internal | volume-backed |

## Notes

- The **api image is based on `mcr.microsoft.com/playwright`** so Chromium and
  its system libraries are present — no `playwright install` needed at runtime.
  Keep the image tag (`v1.61.0`) in `apps/api/Dockerfile` in sync with the
  `playwright` version in `packages/cloner`.
- Generated artifacts persist in the `cloner-data` volume (served at `/files/`).
- Worker concurrency is capped at 2 (each Chromium ~300-500MB) — size the VM
  accordingly; bump `@Processor` concurrency only with more RAM.
- To scale the worker separately later, split the `@Processor` into an
  `apps/worker` service in this compose with the same api image and
  `command: node apps/worker/dist/main.js`.
- Postgres is provisioned and wired via `DATABASE_URL` but not yet used by the
  app code — ready for when persistence (job history, users) is added.

## Local dev vs prod

Local dev uses the **root** `docker-compose.yml` (redis + postgres only, on
ports 6380/5434) plus `make dev`. This `infra/prod` compose is the full
containerized stack for a server.
