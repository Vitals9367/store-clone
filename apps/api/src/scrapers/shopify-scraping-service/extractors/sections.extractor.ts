import { Injectable } from "@nestjs/common";
import type { PageSection, SectionKind } from "@api/scrapers/dto/page-section.dto";
import type { CaptureContext } from "@api/scrapers/capture-context";
import type { Extractor } from "@api/scrapers/extractor.interface";

const HEADER_HANDLES = new Set(["header", "announcement-bar", "navigation"]);
const FOOTER_HANDLES = new Set(["footer"]);
const NAV_HANDLES = new Set(["navigation", "nav", "menu", "breadcrumb"]);
const SYSTEM_HANDLES = new Set(["mini-cart", "cart", "search", "predictive-search", "popup", "modal"]);

@Injectable()
export class SectionsExtractorService implements Extractor<PageSection[]> {
  extract(ctx: CaptureContext): Promise<PageSection[]> {
    const sections = ctx.sectionIds.map(id => ({
      id,
      handle: this.handleFrom(id),
      kind: this.kindFrom(id),
    }));
    return Promise.resolve(sections);
  }

  private handleFrom(id: string): string {
    const withoutPrefix = id.replace(/^shopify-section-/, "");
    const afterDoubleUnderscore = withoutPrefix.split("__")[1];
    if (afterDoubleUnderscore) {
      return afterDoubleUnderscore.replace(/_[A-Za-z0-9]{6,}$/, "").replace(/_/g, "-");
    }
    return withoutPrefix;
  }

  private kindFrom(id: string): SectionKind {
    const handle = this.handleFrom(id);
    switch (true) {
      case HEADER_HANDLES.has(handle):
        return "header";
      case FOOTER_HANDLES.has(handle):
        return "footer";
      case NAV_HANDLES.has(handle):
        return "navigation";
      case SYSTEM_HANDLES.has(handle):
        return "system";
      default:
        return "content";
    }
  }
}
