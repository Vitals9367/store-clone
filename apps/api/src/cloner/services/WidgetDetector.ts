import { Injectable } from "@nestjs/common";
import type { ElementOrTextNode, Widget, WidgetType } from "@api/cloner/models/node-tree.model";

const CAROUSEL_RE = /\b(swiper|slick-slider|flickity-enabled|splide|slider-component|media-gallery|product-gallery|flick)\b/i;
const STICKY_RE = /\b(sticky-atc|sticky-cart|sticky-add|product-form--sticky|sticky-bar)\b/i;

/**
 * Tags nodes that need JS re-implementation in the clone (original Shopify JS
 * won't survive rehosting). Stamps a data-widget attribute the renderer +
 * runtime read, and returns the tag list.
 */
@Injectable()
export class WidgetDetector {
  detect(nodes: Record<string, ElementOrTextNode>): Widget[] {
    const widgets: Widget[] = [];

    const tag = (node: ElementOrTextNode, type: WidgetType) => {
      node.attributes = node.attributes ?? {};
      if (node.attributes["data-widget"]) return;
      node.attributes["data-widget"] = type;
      widgets.push({ nodeId: node.id, type });
    };

    for (const node of Object.values(nodes)) {
      if (node.kind !== "element") continue;
      const cls = node.attributes?.["class"] ?? "";
      const t = node.tag ?? "";

      if (t === "marquee") { tag(node, "marquee"); continue; }
      if (t === "details") { tag(node, "accordion"); continue; }
      if (CAROUSEL_RE.test(cls) || CAROUSEL_RE.test(t)) { tag(node, "carousel"); continue; }
      if (STICKY_RE.test(cls)) { tag(node, "sticky"); continue; }

      if (node.attributes?.["aria-expanded"] && node.attributes?.["aria-controls"]) {
        tag(node, "accordion");
      }
    }

    return widgets;
  }
}
