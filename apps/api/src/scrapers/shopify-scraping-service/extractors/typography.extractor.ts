import { Injectable } from "@nestjs/common";
import type { Typography } from "@api/scrapers/dto/typography.dto";
import type { CaptureContext } from "@api/scrapers/capture-context";
import type { Extractor } from "@api/scrapers/extractor.interface";
import { collectRootVars } from "@api/scrapers/shopify-scraping-service/utils/css-vars.util";

@Injectable()
export class TypographyExtractorService implements Extractor<Typography> {
  extract(ctx: CaptureContext): Promise<Typography> {
    const vars = collectRootVars(ctx.nodeTree.cssBundle);

    const headingStack = this.parseFontStack(vars.get("--heading-font-family") ?? null);
    const bodyStack = this.parseFontStack(vars.get("--text-font-family") ?? null);

    const weights = [
      vars.get("--heading-font-weight"),
      vars.get("--text-font-weight"),
      vars.get("--text-font-bold-weight"),
    ].filter((w): w is string => w !== undefined);

    return Promise.resolve({
      headingFamily: headingStack[0] ?? null,
      bodyFamily: bodyStack[0] ?? null,
      baseSize: vars.get("--base-font-size") ?? null,
      headingStack,
      bodyStack,
      webFontRefs: this.cleanFontFamilies(ctx.fontFamilies),
      weights: Array.from(new Set(weights)),
    });
  }

  private parseFontStack(value: string | null): string[] {
    if (!value) return [];
    
    return value
      .split(",")
      .map(f => f.trim().replace(/^['"]|['"]$/g, "").trim())
      .filter(Boolean);
  }

  private cleanFontFamilies(families: string[]): string[] {
    const names = families
      .map(family => family.replace(/^['"]|['"]$/g, "").trim())
      .filter(Boolean);
    return Array.from(new Set(names));
  }
}
