import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { LiquidConverter } from "./services/LiquidConverter";
import { LiquidRenderer } from "./services/LiquidRenderer";
import { ClonerPaths } from "./cloner-paths.service";
import type { PageDocument } from "./models/PageDocument";

const fixture = join(__dirname, "../../test/fixtures/bleame-crystal-hair-eraser.json");
// render(doc)/convert(doc) are pure — paths is unused, so a default root is fine.
const paths = new ClonerPaths({ get: () => undefined } as never);

let doc: PageDocument;
beforeAll(() => {
  doc = JSON.parse(readFileSync(fixture, "utf8"));
});

describe("LiquidConverter", () => {
  it("emits a section with schema, linked css, and product bindings", () => {
    const { liquid, css, template } = new LiquidConverter(paths).convert(doc);
    expect(liquid).toContain("{% schema %}");
    expect(liquid).toContain("| asset_url | stylesheet_tag");
    if (doc.product) expect(liquid).toContain("{{ product.");
    expect(css.length).toBeGreaterThan(1000);
    expect(JSON.parse(template).sections.main.type).toBe(doc.slug);
  });
});

describe("LiquidRenderer", () => {
  it("renders a self-contained preview HTML from the node tree", async () => {
    const converter = new LiquidConverter(paths);
    const renderer = new LiquidRenderer(converter);
    const html = await renderer.render(doc);
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("<title>Bleame Crystal Hair Eraser</title>");
    expect(html.toLowerCase()).toContain("bleame");
    expect(html).toContain("<style>");
  });
});
