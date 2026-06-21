import { Module } from "@nestjs/common";
import { BrowserSession } from "@api/scraper/capture/browser.session";
import { DomWalker } from "@api/scraper/capture/dom.walker";
import { StylesheetService } from "@api/scraper/capture/stylesheet.service";
import { ProductExtractor } from "@api/scraper/extractors/product.extractor";
import { ColorExtractor } from "@api/scraper/extractors/color.extractor";
import { TypographyExtractor } from "@api/scraper/extractors/typography.extractor";
import { MetaExtractor } from "@api/scraper/extractors/meta.extractor";
import { ScraperService } from "@api/scraper/scraper.service";

const PROVIDERS = [
  BrowserSession,
  DomWalker,
  StylesheetService,
  ProductExtractor,
  ColorExtractor,
  TypographyExtractor,
  MetaExtractor,
  ScraperService,
];

@Module({
  providers: PROVIDERS,
  exports: PROVIDERS,
})
export class ScraperModule {}
