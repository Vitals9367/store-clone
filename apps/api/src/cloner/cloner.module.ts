import { Module } from "@nestjs/common";
import { ClonerPaths } from "@api/cloner/cloner-paths.service";
import { BrowserSession } from "@api/cloner/services/BrowserSession";
import { DomWalker } from "@api/cloner/services/DomWalker";
import { StylesheetService } from "@api/cloner/services/StylesheetService";
import { AssetService } from "@api/cloner/services/AssetService";
import { WidgetDetector } from "@api/cloner/services/WidgetDetector";
import { ProductBinder } from "@api/cloner/services/ProductBinder";
import { LiquidConverter } from "@api/cloner/services/LiquidConverter";
import { LiquidRenderer } from "@api/cloner/services/LiquidRenderer";
import { CaptureFacade } from "@api/cloner/capture/capture.facade";
import { ProductExtractor } from "@api/cloner/extraction/product.extractor";
import { ColorExtractor } from "@api/cloner/extraction/color.extractor";
import { TypographyExtractor } from "@api/cloner/extraction/typography.extractor";
import { MetaExtractor } from "@api/cloner/extraction/meta.extractor";
import { ExtractionFacade } from "@api/cloner/extraction/extraction.facade";
import { ClonerService } from "@api/cloner/cloner.service";

const SERVICES = [
  ClonerPaths,
  BrowserSession,
  DomWalker,
  StylesheetService,
  AssetService,
  WidgetDetector,
  ProductBinder,
  LiquidConverter,
  LiquidRenderer,
  CaptureFacade,
  ProductExtractor,
  ColorExtractor,
  TypographyExtractor,
  MetaExtractor,
  ExtractionFacade,
  ClonerService,
];

/** Page-cloning pipeline as injectable providers (DOM capture -> PageDocument -> HTML / Liquid). */
@Module({
  providers: SERVICES,
  exports: SERVICES,
})
export class ClonerModule {}
