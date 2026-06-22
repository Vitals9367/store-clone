import type { CaptureContext } from "@api/scrapers/capture-context";
import type { CapturedHead } from "@api/scrapers/dto/captured-head.dto";
import type { NodeTree } from "@api/scrapers/dto/node-tree.dto";
import type { ElementNode } from "@api/scrapers/dto/tree-node.dto";

export function makeTreeNode(overrides: Partial<ElementNode> = {}): ElementNode {
  return { kind: "element", tag: "html", attributes: {}, children: [], ...overrides };
}

export function makeNodeTree(overrides: Partial<NodeTree> = {}): NodeTree {
  return {
    version: "2.0",
    source: "https://example.com",
    capturedAt: new Date().toISOString(),
    root: makeTreeNode(),
    cssBundle: "",
    headHtml: "",
    inlineScripts: [],
    scriptUrls: [],
    ...overrides,
  };
}

export function makeCapturedHead(overrides: Partial<CapturedHead> = {}): CapturedHead {
  return { title: null, metaTags: [], links: [], jsonLdRaw: [], ...overrides };
}

export function makeCaptureContext(overrides: Partial<CaptureContext> = {}): CaptureContext {
  return {
    nodeTree: makeNodeTree(),
    headHtml: "",
    head: makeCapturedHead(),
    sectionIds: [],
    fontFamilies: [],
    productJsonUrl: null,
    fontUrls: [],
    imageUrls: [],
    ...overrides,
  };
}
