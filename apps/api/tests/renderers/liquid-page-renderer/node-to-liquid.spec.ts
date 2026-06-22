import { describe, it, expect } from "vitest";
import { nodeToLiquid } from "@api/renderers/liquid-page-renderer/node-to-liquid";
import type { TreeNode } from "@api/scrapers/dto/tree-node.dto";

describe("nodeToLiquid", () => {
  describe("text node", () => {
    it("escapes HTML angle brackets and ampersands", () => {
      const node: TreeNode = { kind: "text", text: "<b>A & B</b>" };
      expect(nodeToLiquid(node)).toBe("&lt;b&gt;A &amp; B&lt;/b&gt;");
    });

    it("breaks Liquid expression delimiters", () => {
      const node: TreeNode = { kind: "text", text: "{{ product.title }}" };
      expect(nodeToLiquid(node)).toBe("{ { product.title } }");
    });

    it("breaks Liquid tag delimiters", () => {
      const node: TreeNode = { kind: "text", text: "{% if true %}yes{% endif %}" };
      expect(nodeToLiquid(node)).toBe("{ % if true % }yes{ % endif % }");
    });

    it("passes plain text through unchanged", () => {
      const node: TreeNode = { kind: "text", text: "hello world" };
      expect(nodeToLiquid(node)).toBe("hello world");
    });
  });

  describe("element node", () => {
    it("renders a tag with attributes and children", () => {
      const node: TreeNode = {
        kind: "element",
        tag: "a",
        attributes: { href: "/path", class: "btn" },
        children: [{ kind: "text", text: "Click" }],
      };
      expect(nodeToLiquid(node)).toBe('<a href="/path" class="btn">Click</a>');
    });

    it("renders a tag without attributes", () => {
      const node: TreeNode = {
        kind: "element",
        tag: "div",
        attributes: {},
        children: [{ kind: "text", text: "hi" }],
      };
      expect(nodeToLiquid(node)).toBe("<div>hi</div>");
    });

    it("renders void elements without a closing tag", () => {
      const node: TreeNode = {
        kind: "element",
        tag: "img",
        attributes: { src: "photo.jpg", alt: "photo" },
        children: [],
      };
      expect(nodeToLiquid(node)).toBe('<img src="photo.jpg" alt="photo">');
    });

    it("replaces body tag with div", () => {
      const node: TreeNode = {
        kind: "element",
        tag: "body",
        attributes: {},
        children: [{ kind: "text", text: "content" }],
      };
      expect(nodeToLiquid(node)).toBe("<div>content</div>");
    });

    it("replaces html tag with div", () => {
      const node: TreeNode = {
        kind: "element",
        tag: "html",
        attributes: {},
        children: [{ kind: "text", text: "content" }],
      };
      expect(nodeToLiquid(node)).toBe("<div>content</div>");
    });

    it("returns rawHtml as-is when present", () => {
      const raw = '<svg><path d="M0 0"/></svg>';
      const node: TreeNode = {
        kind: "element",
        tag: "div",
        attributes: {},
        children: [],
        rawHtml: raw,
      };
      expect(nodeToLiquid(node)).toBe(raw);
    });

    it("recursively renders nested children", () => {
      const node: TreeNode = {
        kind: "element",
        tag: "ul",
        attributes: {},
        children: [
          { kind: "element", tag: "li", attributes: {}, children: [{ kind: "text", text: "A" }] },
          { kind: "element", tag: "li", attributes: {}, children: [{ kind: "text", text: "B" }] },
        ],
      };
      expect(nodeToLiquid(node)).toBe("<ul><li>A</li><li>B</li></ul>");
    });

    it("escapes attribute values", () => {
      const node: TreeNode = {
        kind: "element",
        tag: "input",
        attributes: { value: 'say "hi"' },
        children: [],
      };
      expect(nodeToLiquid(node)).toBe('<input value="say &quot;hi&quot;">');
    });
  });
});
