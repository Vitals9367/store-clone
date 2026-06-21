import { Module } from "@nestjs/common";
import { ClonerPaths } from "./cloner-paths.service";
import { BrowserSession } from "./services/BrowserSession";
import { DomWalker } from "./services/DomWalker";
import { StylesheetService } from "./services/StylesheetService";
import { AssetService } from "./services/AssetService";
import { WidgetDetector } from "./services/WidgetDetector";
import { ProductBinder } from "./services/ProductBinder";
import { CaptureService } from "./services/CaptureService";
import { HtmlRenderer } from "./services/HtmlRenderer";
import { LiquidConverter } from "./services/LiquidConverter";
import { VerifyService } from "./services/VerifyService";

const SERVICES = [
  ClonerPaths,
  BrowserSession,
  DomWalker,
  StylesheetService,
  AssetService,
  WidgetDetector,
  ProductBinder,
  CaptureService,
  HtmlRenderer,
  LiquidConverter,
  VerifyService,
];

/** Page-cloning pipeline as injectable providers (DOM capture -> PageDocument -> HTML / Liquid). */
@Module({
  providers: SERVICES,
  exports: SERVICES,
})
export class ClonerModule {}
