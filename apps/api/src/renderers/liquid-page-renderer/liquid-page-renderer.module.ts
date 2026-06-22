import { Module } from "@nestjs/common";
import { LiquidRenderer } from "@api/renderers/liquid-page-renderer/liquid.renderer";
import { PageTemplates } from "@api/renderers/liquid-page-renderer/page-templates";

@Module({
  providers: [LiquidRenderer, PageTemplates],
  exports: [LiquidRenderer],
})
export class LiquidPageRendererModule {}
