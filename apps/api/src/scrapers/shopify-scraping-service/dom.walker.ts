import type { Page } from "playwright";
import type { TreeNode } from "@api/scrapers/dto/tree-node.dto";
import type { CapturedHead } from "@api/scrapers/dto/captured-head.dto";
import { DomCaptureException } from "@api/common/exceptions/scraping.exception";

export interface CrossOriginHref {
  index: number;
  href: string;
}

export interface DomCapture {
  root: TreeNode;
  headHtml: string;
  head: CapturedHead;
  inlineScripts: string[];
  headScriptSrcs: string[];
  inlineCss: string[];
  crossOriginHrefs: CrossOriginHref[];
  sectionIds: string[];
  fontFamilies: string[];
}

export async function walkDom(page: Page, url: string): Promise<DomCapture> {
  try {
    return await page.evaluate(collectDom);
  } catch (cause) {
    throw new DomCaptureException(url, cause);
  }
}

function collectDom(): DomCapture {
  const KEEP_ATTRS = new Set([
    "class", "id", "src", "srcset", "sizes", "href", "alt", "style", "type",
    "value", "placeholder", "role", "open", "poster", "preload", "autoplay",
    "muted", "loop", "playsinline", "controls",
  ]);
  const SKIP_TAGS = new Set(["noscript", "template"]);
  const inlineScripts: string[] = [];

  function isHidden(el: Element): boolean {
    const s = getComputedStyle(el);
    return s.display === "none" || s.visibility === "hidden" || el.hasAttribute("hidden");
  }

  function readAttributes(el: Element): Record<string, string> {
    const attrs: Record<string, string> = {};
    for (const { name, value } of Array.from(el.attributes)) {
      if (KEEP_ATTRS.has(name) || name.startsWith("data-") || name.startsWith("aria-")) {
        attrs[name] = value;
      }
    }
    return attrs;
  }

  function toTreeNode(node: ChildNode): TreeNode | null {
    switch (node.nodeType) {
      case Node.TEXT_NODE: {
        const text = node.textContent?.trim();
        return text ? { kind: "text", text } : null;
      }
      case Node.ELEMENT_NODE:
        return toElementNode(node as Element);
      default:
        return null;
    }
  }

  function toElementNode(el: Element): TreeNode | null {
    const tag = el.tagName.toLowerCase();

    if (SKIP_TAGS.has(tag)) return null;

    if (tag === "script") {
      const content = !el.hasAttribute("src") ? el.textContent?.trim() : null;
      if (content) inlineScripts.push(content);
      return null;
    }

    if (isHidden(el)) return null;

    const attributes = readAttributes(el);

    if (tag === "svg") {
      return { kind: "element", tag, attributes, children: [], rawHtml: el.outerHTML };
    }

    const children = Array.from(el.childNodes)
      .map(toTreeNode)
      .filter((n): n is TreeNode => n !== null);

    return { kind: "element", tag, attributes, children };
  }

  function readStylesheets() {
    const inlineCss: string[] = [];
    const crossOriginHrefs: CrossOriginHref[] = [];

    for (const [index, sheet] of Array.from(document.styleSheets).entries()) {
      try {
        inlineCss[index] = Array.from(sheet.cssRules).map(r => r.cssText).join("\n");
      } catch {
        inlineCss[index] = "";
        if (sheet.href) crossOriginHrefs.push({ index, href: sheet.href });
      }
    }

    return { inlineCss, crossOriginHrefs };
  }

  function captureHead(): CapturedHead {
    const title = document.title.trim() || null;

    const metaTags = [];
    for (const meta of Array.from(document.querySelectorAll("meta"))) {
      const key = meta.getAttribute("name") ?? meta.getAttribute("property");
      const content = meta.getAttribute("content");
      if (key && content) metaTags.push({ key: key.trim(), content: content.trim() });
    }

    const links = [];
    for (const link of Array.from(document.querySelectorAll("link"))) {
      const rel = link.getAttribute("rel");
      const href = link.getAttribute("href");
      if (rel && href) links.push({ rel: rel.trim(), href: href.trim() });
    }

    const jsonLdRaw = [];
    for (const script of Array.from(document.querySelectorAll('script[type="application/ld+json"]'))) {
      const text = script.textContent?.trim();
      if (text) jsonLdRaw.push(text);
    }

    return { title, metaTags, links, jsonLdRaw };
  }

  function captureSectionIds(): string[] {
    return Array.from(document.querySelectorAll('[id^="shopify-section-"]')).map(el => el.id);
  }

  function captureFontFamilies(): string[] {
    return Array.from(document.fonts).map(font => font.family);
  }

  function captureHeadScriptSrcs(): string[] {
    return Array.from(document.head.querySelectorAll("script[src]"))
      .map(el => el.getAttribute("src"))
      .filter((src): src is string => !!src);
  }

  const root = toTreeNode(document.body);
  if (!root) throw new Error("Failed to capture page body");

  const { inlineCss, crossOriginHrefs } = readStylesheets();

  return {
    root,
    headHtml: document.head.outerHTML,
    head: captureHead(),
    inlineScripts,
    headScriptSrcs: captureHeadScriptSrcs(),
    inlineCss,
    crossOriginHrefs,
    sectionIds: captureSectionIds(),
    fontFamilies: captureFontFamilies(),
  };
}
