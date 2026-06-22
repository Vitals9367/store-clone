import { describe, it, expect } from "vitest";
import { runExtractors } from "@api/scrapers/extractor.interface";
import type { Extractor } from "@api/scrapers/extractor.interface";
import { makeCaptureContext } from "@tests/helpers/capture-context";

const minimalCtx = makeCaptureContext();

describe("runExtractors", () => {
  it("runs all extractors in parallel and returns results in order", async () => {
    const e1: Extractor<string> = { extract: async () => "first" };
    const e2: Extractor<string> = { extract: async () => "second" };
    const e3: Extractor<string> = { extract: async () => "third" };
    const results = await runExtractors([e1, e2, e3], minimalCtx);
    expect(results).toEqual(["first", "second", "third"]);
  });

  it("returns empty array for empty extractor list", async () => {
    const results = await runExtractors([], minimalCtx);
    expect(results).toEqual([]);
  });

  it("passes CaptureContext to each extractor", async () => {
    const asyncExtractor: Extractor<number> = {
      extract: async (ctx) => ctx.fontUrls.length,
    };
    const results = await runExtractors([asyncExtractor], minimalCtx);
    expect(results).toEqual([0]);
  });

  it("propagates extractor rejection", async () => {
    const boom: Extractor<string> = {
      extract: async () => { throw new Error("extractor failure"); },
    };
    await expect(runExtractors([boom], minimalCtx)).rejects.toThrow("extractor failure");
  });
});
