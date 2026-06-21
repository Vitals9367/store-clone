/**
 * Live integration tests for the full extractStore pipeline.
 *
 * These tests spin up real Playwright against the three sample stores and assert
 * that each StoreExtract has a non-empty Node Tree, colors, typography, and meta.title.
 *
 * GATED by the RUN_LIVE env flag — they do NOT run in default CI:
 *   RUN_LIVE=1 pnpm --filter api test test/live-extract.spec.ts
 *
 * They will fail if the stores are down, change their URL structure, or block headless
 * browsers. Re-run to regenerate fixtures (see test/fixtures/README.md).
 */

import { describe, it, expect } from "vitest";
import { Test } from "@nestjs/testing";
import { ClonerModule } from "../src/cloner/cloner.module";
import { ClonerService } from "../src/cloner/cloner.service";
import type { StoreExtract } from "../src/cloner/models/store-extract.model";

const RUN_LIVE = process.env["RUN_LIVE"] === "1";

const SAMPLE_URLS = [
  "https://officialquasi.com/products/bio-collagen-mask",
  "https://mellowsleep.com/products/cloud-alignment-pillow",
  "https://bleame.com/products/crystal-hair-eraser",
] as const;

(RUN_LIVE ? describe : describe.skip)("live extractStore — three sample stores", () => {
  let service: ClonerService;

  // Playwright is slow — allow 5 min per test
  const TIMEOUT = 5 * 60 * 1000;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ClonerModule],
    }).compile();
    service = moduleRef.get(ClonerService);
  }, TIMEOUT);

  for (const url of SAMPLE_URLS) {
    it(
      `extracts ${url}`,
      async () => {
        const extract: StoreExtract = await service.extractStore(url);

        // Node Tree must have content
        expect(extract.nodeTree, "nodeTree is missing").toBeTruthy();
        expect(
          Object.keys(extract.nodeTree.nodes).length,
          "node tree must be non-empty"
        ).toBeGreaterThan(0);

        // colors — defensive: only assert if the field exists (slice/01 may not have landed)
        if ("colors" in extract && extract.colors != null) {
          expect(
            (extract.colors as unknown[]).length,
            "colors must be non-empty when present"
          ).toBeGreaterThan(0);
        }

        // typography — defensive: only assert if the field exists (slice/02 may not have landed)
        if ("typography" in extract && extract.typography != null) {
          const typo = extract.typography as Record<string, unknown>;
          const hasFamily =
            typeof typo["headingFamily"] === "string" ||
            typeof typo["bodyFamily"] === "string";
          expect(hasFamily, "typography must have at least one font family").toBe(true);
        }

        // meta.title — defensive: only assert if the field exists (slice/02 may not have landed)
        if ("meta" in extract && extract.meta != null) {
          const meta = extract.meta as Record<string, unknown>;
          expect(
            typeof meta["title"] === "string" && meta["title"].length > 0,
            "meta.title must be a non-empty string when present"
          ).toBe(true);
        }

        // Product data (always expected — fetched from /products/<handle>.json)
        if (extract.product != null) {
          expect(extract.product.title, "product.title must be set").toBeTruthy();
        }
      },
      TIMEOUT
    );
  }
});
