# --- builder: install + compile the monorepo (cloner lib + api) ---
FROM node:22-bookworm-slim AS builder
RUN corepack enable
WORKDIR /app

# Playwright browsers come from the runtime image, not npm.
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

# All workspace manifests first (keeps the lockfile topology intact for caching).
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY tooling tooling
RUN pnpm install --frozen-lockfile --filter api...

COPY apps/api apps/api
RUN pnpm --filter api build

# --- runtime: Playwright image (bundles Chromium + system deps) ---
FROM mcr.microsoft.com/playwright:v1.61.0-noble AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3001 \
    CLONER_DATA_DIR=/data

# Built workspace (node_modules + dist for cloner & api)
COPY --from=builder /app /app
RUN mkdir -p /data

EXPOSE 3001
CMD ["node", "apps/api/dist/main.js"]
