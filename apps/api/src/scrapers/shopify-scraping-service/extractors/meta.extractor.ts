import { Injectable } from "@nestjs/common";
import type { PageMeta } from "@api/scrapers/dto/page-meta.dto";
import type { CapturedHead } from "@api/scrapers/dto/captured-head.dto";
import type { CaptureContext } from "@api/scrapers/capture-context";
import type { Extractor } from "@api/scrapers/extractor.interface";
import { parseJsonLd } from "@api/scrapers/shopify-scraping-service/utils/json-ld.util";

const FAVICON_RELS = ["shortcut icon", "icon"];

@Injectable()
export class MetaExtractorService implements Extractor<PageMeta> {
  extract(ctx: CaptureContext): Promise<PageMeta> {
    const head = ctx.head;
    return Promise.resolve({
      title: head.title,
      description: this.metatagValue(head, "description"),
      og: this.metatagGroup(head, "og:"),
      twitter: this.metatagGroup(head, "twitter:"),
      canonical: this.linkHref(head, "canonical"),
      favicon: this.firstLinkHref(head, FAVICON_RELS),
      jsonLd: parseJsonLd(head.jsonLdRaw),
    });
  }

  private metatagValue(head: CapturedHead, key: string): string | null {
    return head.metaTags.find(tag => tag.key === key)?.content ?? null;
  }

  private metatagGroup(head: CapturedHead, prefix: string): Record<string, string> {
    const group = new Map<string, string>();

    for (const { key, content } of head.metaTags) {
      if (key.startsWith(prefix) && !group.has(key)) group.set(key, content);
    }
    return Object.fromEntries(group);
  }

  private linkHref(head: CapturedHead, rel: string): string | null {
    return head.links.find(link => link.rel === rel)?.href ?? null;
  }

  private firstLinkHref(head: CapturedHead, rels: string[]): string | null {
    for (const rel of rels) {
      const href = this.linkHref(head, rel);
      if (href) return href;
    }
    return null;
  }
}
