import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { LiquidConverter } from "@api/cloner/preview/liquid.converter";
import { LiquidRenderer } from "@api/cloner/preview/liquid.renderer";
import type { NodeTree } from "@api/cloner/models/node-tree.model";

const fixture = join(__dirname, "../fixtures/bleame-crystal-hair-eraser.json");

let doc: NodeTree;
beforeAll(() => {
  doc = JSON.parse(readFileSync(fixture, "utf8"));
});

describe("LiquidConverter", () => {
  it("emits a section with schema and linked css", () => {
    const { liquid, css, template } = new LiquidConverter().convert(doc);
    expect(liquid).toContain("{% schema %}");
    expect(liquid).toContain("| asset_url | stylesheet_tag");
    expect(css.length).toBeGreaterThan(1000);
    expect(JSON.parse(template).sections.main.type).toBe(doc.slug);
  });
});

describe("LiquidRenderer", () => {
  it("renders a self-contained preview HTML from the node tree", async () => {
    const renderer = new LiquidRenderer(new LiquidConverter());
    const html = await renderer.render(doc, { title: "Bleame Crystal Hair Eraser", vendor: null, price: null, featuredImage: null, images: [], options: [] });
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("<title>Bleame Crystal Hair Eraser</title>");
    expect(html.toLowerCase()).toContain("bleame");
    expect(html).toContain("<style>");
  });
});
