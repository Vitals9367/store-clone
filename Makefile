.PHONY: dev up down logs install browser clean test

# One command: start backing services (redis + postgres), then the apps.
dev: up install browser
	pnpm dev

# Start backing services and wait until healthy.
up:
	docker compose up -d --wait

down:
	docker compose down

logs:
	docker compose logs -f

# Install workspace deps (only if node_modules is missing).
install:
	@[ -d node_modules ] || pnpm install

# Ensure the Playwright browser is present.
browser:
	@pnpm --filter api exec playwright install chromium >/dev/null 2>&1 || npx playwright install chromium

test:
	pnpm test

# Stop services and remove generated data + the postgres volume.
clean: down
	rm -rf data
	docker volume rm cloner-pg 2>/dev/null || true
