import { Module } from "@nestjs/common";
import { BrowserSession } from "@api/cloner/capture/browser.session";
import { DomWalker } from "@api/cloner/capture/dom.walker";
import { StylesheetService } from "@api/cloner/capture/stylesheet.service";
import { CaptureFacade } from "@api/cloner/capture/capture.facade";
import { ProductExtractor } from "@api/cloner/extraction/product.extractor";
import { ColorExtractor } from "@api/cloner/extraction/color.extractor";
import { TypographyExtractor } from "@api/cloner/extraction/typography.extractor";
import { MetaExtractor } from "@api/cloner/extraction/meta.extractor";
import { ExtractionFacade } from "@api/cloner/extraction/extraction.facade";
import { LiquidConverter } from "@api/cloner/preview/liquid.converter";
import { LiquidRenderer } from "@api/cloner/preview/liquid.renderer";
import { ClonerService } from "@api/cloner/cloner.service";

const SERVICES = [
  BrowserSession,
  DomWalker,
  StylesheetService,
  CaptureFacade,
  ProductExtractor,
  ColorExtractor,
  TypographyExtractor,
  MetaExtractor,
  ExtractionFacade,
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
