import { Injectable } from "@nestjs/common";
import type { Page } from "playwright";
import type { ElementOrTextNode, NodeId } from "@api/scraper/dto/node-tree.dto";
import type { DomCapture } from "@api/scraper/dto/dom-capture.dto";
import type { IDomWalker } from "@api/scraper/interfaces/dom-walker.interface";

/**
 * Walks the live DOM into a flat node tree. The walk itself runs in the BROWSER
 * via page.evaluate and must be fully self-contained (no module references).
 */
@Injectable()
export class DomWalker implements IDomWalker {
  async walk(page: Page): Promise<DomCapture> {
    return page.evaluate(inPageWalk);
  }
}

function inPageWalk(): DomCapture {
  const nodes: Record<string, ElementOrTextNode> = {};
  const inlineScripts: string[] = [];
  let counter = 0;
  const nextId = () => `n${counter++}`;

  const ATTR_KEEP = new Set([
    "class", "id", "src", "srcset", "sizes", "href", "alt", "style",
    "type", "value", "placeholder", "role", "open",
    "poster", "preload", "autoplay", "muted", "loop", "playsinline", "controls",
  ]);

  function walk(domNode: ChildNode): NodeId | null {
    if (domNode.nodeType === 3) {
      const text = domNode.textContent ?? "";
      if (!text.trim()) return null;
      const id = nextId();
      nodes[id] = { id, kind: "text", text };
      return id;
    }
    if (domNode.nodeType !== 1) return null;

    const el = domNode as Element;
    const tag = el.tagName.toLowerCase();
    if (tag === "noscript" || tag === "template") return null;
    if (tag === "script") {
      // Collect inline scripts (no src); external scripts captured via network intercept
      if (!el.hasAttribute("src")) {
        const content = el.textContent?.trim();
        if (content) (inlineScripts as string[]).push(content);
      }
      return null;
    }

    const cs = getComputedStyle(el);
    if (cs.display === "none") return null;
    if (el.hasAttribute("hidden")) return null;
    if (cs.visibility === "hidden") return null;

    const attributes: Record<string, string> = {};
    for (const attr of Array.from(el.attributes)) {
      if (ATTR_KEEP.has(attr.name) || attr.name.startsWith("data-") || attr.name.startsWith("aria-")) {
        attributes[attr.name] = attr.value;
      }
    }

    if (tag === "svg") {
      const id = nextId();
      nodes[id] = { id, kind: "element", tag, attributes, children: [], rawHtml: el.outerHTML };
      return id;
    }

    const id = nextId();
    const node: ElementOrTextNode = { id, kind: "element", tag, attributes, children: [] };

    nodes[id] = node;
    for (const child of Array.from(el.childNodes)) {
      const cid = walk(child);
      if (cid) node.children!.push(cid);
    }
    return id;
  }

  const root = walk(document.body)!;

  const inlineCss: string[] = [];
  const crossOriginHrefs: { index: number; href: string }[] = [];
  Array.from(document.styleSheets).forEach((sheet, index) => {
    try {
      const rules = sheet.cssRules;
      let text = "";
      for (const rule of Array.from(rules)) text += rule.cssText + "\n";
      inlineCss[index] = text;
    } catch {
      inlineCss[index] = "";
      if (sheet.href) crossOriginHrefs.push({ index, href: sheet.href });
    }
  });

  const headHtml = document.head?.outerHTML ?? "";

  return { root, nodes, inlineCss, crossOriginHrefs, headHtml, inlineScripts };
}
