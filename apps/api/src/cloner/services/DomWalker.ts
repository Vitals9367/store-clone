import { Injectable } from "@nestjs/common";
import type { Page } from "playwright";
import type { ElementOrTextNode, NodeId } from "@api/cloner/models/node-tree.model";
import type { RawCapture } from "@api/cloner/capture/raw-capture.model";

/**
 * Walks the live DOM into a flat node tree. The walk itself runs in the BROWSER
 * via page.evaluate and must be fully self-contained (no module references).
 */
@Injectable()
export class DomWalker {
  async walk(page: Page): Promise<RawCapture> {
    return page.evaluate(inPageWalk);
  }
}

function inPageWalk(): RawCapture {
  const nodes: Record<string, ElementOrTextNode> = {};
  let counter = 0;
  const nextId = () => `n${counter++}`;

  const PSEUDO_PROPS = [
    "content", "display", "position", "top", "right", "bottom", "left",
    "width", "height", "background", "background-color", "background-image",
    "color", "border", "border-radius", "box-shadow", "transform", "opacity",
    "font-family", "font-size", "font-weight", "z-index",
  ];

  const ATTR_KEEP = new Set([
    "class", "id", "src", "srcset", "sizes", "href", "alt", "style",
    "type", "value", "placeholder", "role", "open",
    "poster", "preload", "autoplay", "muted", "loop", "playsinline", "controls",
  ]);

  function capturePseudo(el: Element, which: "::before" | "::after") {
    const cs = getComputedStyle(el, which);
    const content = cs.content;
    if (!content || content === "none" || content === "normal") return undefined;
    const css: Record<string, string> = {};
    for (const p of PSEUDO_PROPS) css[p] = cs.getPropertyValue(p);
    return { content, css };
  }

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
    if (tag === "script" || tag === "noscript" || tag === "template") return null;

    const cs = getComputedStyle(el);
    if (cs.display === "none") return null;
    if (el.hasAttribute("hidden")) return null;
    if (cs.visibility === "hidden") return null;
    // Deliberately NOT skipping zero-area nodes — page-builder sections can
    // report zero geometry pre-layout yet hold real content.
    const rect = el.getBoundingClientRect();

    const attributes: Record<string, string> = {};
    for (const attr of Array.from(el.attributes)) {
      if (ATTR_KEEP.has(attr.name) || attr.name.startsWith("data-") || attr.name.startsWith("aria-")) {
        attributes[attr.name] = attr.value;
      }
    }

    // Pin small images/svgs (icons) to their captured rendered size — icon
    // <img src=*.svg> often has no width/height and renders huge without it.
    if ((tag === "img" || tag === "svg") && rect.width > 0 && rect.width <= 200 && rect.height <= 200) {
      const existing = attributes["style"] ? attributes["style"] + ";" : "";
      if (!/\bwidth\s*:/.test(existing)) {
        attributes["style"] = `${existing}width:${Math.round(rect.width)}px;height:${Math.round(rect.height)}px`;
      }
    }

    if (tag === "svg") {
      const id = nextId();
      nodes[id] = { id, kind: "element", tag, attributes, children: [], rawHtml: el.outerHTML };
      return id;
    }

    const id = nextId();
    const node: ElementOrTextNode = { id, kind: "element", tag, attributes, children: [] };

    const before = capturePseudo(el, "::before");
    const after = capturePseudo(el, "::after");
    if (before || after) node.pseudo = { before, after };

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

  return { root, nodes, inlineCss, crossOriginHrefs, headHtml };
}
