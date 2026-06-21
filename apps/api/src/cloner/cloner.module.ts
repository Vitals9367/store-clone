import { Module } from "@nestjs/common";
import { ClonerPaths } from "./cloner-paths.service";
import { BrowserSession } from "./services/BrowserSession";
import { DomWalker } from "./services/DomWalker";
import { StylesheetService } from "./services/StylesheetService";
import { AssetService } from "./services/AssetService";
import { WidgetDetector } from "./services/WidgetDetector";
import { ProductBinder } from "./services/ProductBinder";
import { CaptureService } from "./services/CaptureService";
import { LiquidConverter } from "./services/LiquidConverter";
import { LiquidRenderer } from "./services/LiquidRenderer";
import { CaptureFacade } from "./capture/capture.facade";
import { ProductExtractor } from "./extraction/product.extractor";
import { ExtractionFacade } from "./extraction/extraction.facade";
import { ClonerService } from "./cloner.service";

const SERVICES = [
  ClonerPaths,
  BrowserSession,
  DomWalker,
  StylesheetService,
  AssetService,
  WidgetDetector,
  ProductBinder,
  CaptureService,
  LiquidConverter,
  LiquidRenderer,
  CaptureFacade,
  ProductExtractor,
  ExtractionFacade,
  ClonerService,
];

/** Page-cloning pipeline as injectable providers (DOM capture -> PageDocument -> HTML / Liquid). */
@Module({
  providers: SERVICES,
  exports: SERVICES,
})
export class ClonerModule {}
