import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { HtmlRenderer } from "./services/HtmlRenderer";
import { LiquidConverter } from "./services/LiquidConverter";
import { ClonerPaths } from "./cloner-paths.service";
import type { PageDocument } from "./models/PageDocument";

const fixture = join(__dirname, "../../test/fixtures/bleame-crystal-hair-eraser.json");
// render(doc)/convert(doc) are pure — paths is unused, so a default root is fine.
const paths = new ClonerPaths({ get: () => undefined } as never);

let doc: PageDocument;
beforeAll(() => {
  doc = JSON.parse(readFileSync(fixture, "utf8"));
});

describe("HtmlRenderer", () => {
  it("renders self-contained preview HTML from the node tree", () => {
    const html = new HtmlRenderer(paths).render(doc);
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain('id="clone-theme"');
    expect(html).toContain("data-widget");
    expect(html.toLowerCase()).toContain("bleame");
  });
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
