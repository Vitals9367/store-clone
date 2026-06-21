import { describe, it, expect } from "vitest";
import { LiquidConverter } from "@api/cloner/preview/liquid.converter";
import type { NodeTree } from "@api/cloner/models/node-tree.model";

const doc: NodeTree = {
  version: "2.0",
  source: "https://store.com/products/x",
  slug: "store-x",
  capturedAt: "",
  viewport: { width: 1440, height: 900 },
  root: "n0",
  nodes: {
    n0: { id: "n0", kind: "element", tag: "div", attributes: { class: "wrap" }, children: ["n1", "n2"] },
    n1: { id: "n1", kind: "element", tag: "img", attributes: { src: "https://cdn/x.jpg" }, children: [] },
    n2: { id: "n2", kind: "text", text: "Hello" },
  },
  cssBundle: ".wrap{color:red}",
};

describe("LiquidConverter.convert", () => {
  it("emits a Shopify section with schema and linked CSS, embedding the cssBundle", () => {
    const { liquid, css, template } = new LiquidConverter().convert(doc);

    expect(liquid).toContain("{% schema %}");
    expect(liquid).toContain("{{ 'store-x.css' | asset_url | stylesheet_tag }}");
    expect(css).toContain(".wrap{color:red}");

    expect(JSON.parse(template).sections.main.type).toBe("store-x");
  });

  it("renders captured markup verbatim (original URLs, no remap)", () => {
    const { liquid } = new LiquidConverter().convert(doc);
    expect(liquid).toContain('src="https://cdn/x.jpg"');
    expect(liquid).toContain("Hello");
  });
});
