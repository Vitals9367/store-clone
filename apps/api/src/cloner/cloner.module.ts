import { Module } from "@nestjs/common";
import { BrowserSession } from "@api/cloner/capture/browser.session";
import { DomWalker } from "@api/cloner/capture/dom.walker";
import { StylesheetService } from "@api/cloner/capture/stylesheet.service";
import { CaptureService } from "@api/cloner/capture/capture.service";
import { ProductExtractor } from "@api/cloner/extractors/product.extractor";
import { ColorExtractor } from "@api/cloner/extractors/color.extractor";
import { TypographyExtractor } from "@api/cloner/extractors/typography.extractor";
import { MetaExtractor } from "@api/cloner/extractors/meta.extractor";
import { ExtractionService } from "@api/cloner/extractors/extraction.service";
import { LiquidConverter } from "@api/cloner/preview/liquid.converter";
import { LiquidRenderer } from "@api/cloner/preview/liquid.renderer";
import { ClonerService } from "@api/cloner/cloner.service";

const SERVICES = [
  BrowserSession,
  DomWalker,
  StylesheetService,
  CaptureService,
  ProductExtractor,
  ColorExtractor,
  TypographyExtractor,
  MetaExtractor,
  ExtractionService,
  LiquidConverter,
  LiquidRenderer,
  ClonerService,
];

// Capture + extraction + Liquid conversion providers.
@Module({
  providers: SERVICES,
  exports: SERVICES,
})
export class ClonerModule {}
