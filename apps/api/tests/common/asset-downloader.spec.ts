import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { downloadAssets } from "@api/common/asset-downloader";

vi.mock("fs/promises", () => ({
  mkdir: vi.fn().mockResolvedValue(undefined),
  writeFile: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@api/common/http.client", () => ({
  httpClient: { get: vi.fn() },
}));

import { httpClient } from "@api/common/http.client";

const mockGet = vi.mocked(httpClient.get);
const okResponse = { data: new ArrayBuffer(0) };

describe("downloadAssets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns a full map when all downloads succeed", async () => {
    mockGet.mockResolvedValue(okResponse);

    const result = await downloadAssets(
      ["https://example.com/a.css", "https://example.com/b.js"],
      "/tmp/assets",
    );

    expect(Object.keys(result)).toHaveLength(2);
    expect(result["https://example.com/a.css"]).toMatch(/a-[0-9a-f]+\.css$/);
    expect(result["https://example.com/b.js"]).toMatch(/b-[0-9a-f]+\.js$/);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("logs a warning for each failed download and excludes it from the result", async () => {
    mockGet.mockImplementation((url: string) =>
      url === "https://example.com/bad.png"
        ? Promise.reject(new Error("Request failed with status code 404"))
        : Promise.resolve(okResponse),
    );

    const result = await downloadAssets(
      ["https://example.com/good.css", "https://example.com/bad.png"],
      "/tmp/assets",
    );

    expect(Object.keys(result)).toHaveLength(1);
    expect(result["https://example.com/good.css"]).toBeDefined();
    expect(result["https://example.com/bad.png"]).toBeUndefined();

    expect(console.warn).toHaveBeenCalledOnce();
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("[asset-downloader] failed to download https://example.com/bad.png:"),
    );
  });

  it("logs a warning when the request rejects", async () => {
    mockGet.mockImplementation((url: string) =>
      url === "https://example.com/flaky.js"
        ? Promise.reject(new Error("network failure"))
        : Promise.resolve(okResponse),
    );

    const result = await downloadAssets(
      ["https://example.com/ok.css", "https://example.com/flaky.js"],
      "/tmp/assets",
    );

    expect(Object.keys(result)).toHaveLength(1);
    expect(console.warn).toHaveBeenCalledOnce();
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("[asset-downloader] failed to download https://example.com/flaky.js:"),
    );
  });
});
