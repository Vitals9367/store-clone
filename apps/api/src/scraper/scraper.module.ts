import { Module } from "@nestjs/common";
import { BrowserSession } from "@api/scraper/capture/browser.session";
import { DomWalker } from "@api/scraper/capture/dom.walker";
import { StylesheetService } from "@api/scraper/capture/stylesheet.service";
import { CaptureService } from "@api/scraper/capture/capture.service";
import { ProductExtractor } from "@api/scraper/extractors/product.extractor";
import { ColorExtractor } from "@api/scraper/extractors/color.extractor";
import { TypographyExtractor } from "@api/scraper/extractors/typography.extractor";
import { MetaExtractor } from "@api/scraper/extractors/meta.extractor";
import { ExtractionService } from "@api/scraper/extractors/extraction.service";
import { ScraperService } from "@api/scraper/scraper.service";

const PROVIDERS = [
  BrowserSession,
  DomWalker,
  StylesheetService,
  CaptureService,
  ProductExtractor,
  ColorExtractor,
  TypographyExtractor,
  MetaExtractor,
  ExtractionService,
  ScraperService,
];

@Module({
  providers: PROVIDERS,
  exports: PROVIDERS,
})
export class ScraperModule {}
