import { Module } from "@nestjs/common";
import { LiquidConverter } from "@api/renderer/liquid.converter";
import { LiquidRenderer } from "@api/renderer/liquid.renderer";
@Module({
  providers: [LiquidConverter, LiquidRenderer],
  exports: [LiquidConverter, LiquidRenderer],
})
export class RendererModule {}
