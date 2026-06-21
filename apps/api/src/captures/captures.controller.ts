import { Controller, Get, Header, NotFoundException, Param } from "@nestjs/common";
import { CaptureRepository } from "@api/captures/capture.repository";
import { LiquidConverter } from "@api/cloner/services/LiquidConverter";
import type { PageDocument } from "@api/cloner/models/PageDocument";

@Controller("captures")
export class CapturesController {
  constructor(
    private readonly captures: CaptureRepository,
    private readonly liquidConverter: LiquidConverter
  ) {}

  @Get()
  list() {
    return this.captures.list();
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.captures.findJson(id);
  }

  @Get(":id/preview")
  @Header("Content-Type", "text/html")
  async preview(@Param("id") id: string): Promise<string> {
    const html = await this.captures.findPreviewHtml(id);
    if (!html) throw new NotFoundException(`preview not found for capture ${id}`);
    return html;
  }

  @Get(":id/liquid")
  async liquid(@Param("id") id: string): Promise<{ liquid: string; css: string; template: string }> {
    const extract = await this.captures.findJson(id);
    // StoreExtract.nodeTree is PageDocument (alias)
    const doc = extract.nodeTree as PageDocument;
    return this.liquidConverter.convert(doc);
  }
}
