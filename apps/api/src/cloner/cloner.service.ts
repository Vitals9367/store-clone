import { Injectable } from "@nestjs/common";
import { CaptureFacade } from "@api/cloner/capture/capture.facade";
import { ExtractionFacade } from "@api/cloner/extractors/extraction.facade";
import type { StoreExtract } from "@api/cloner/models/store-extract.model";

@Injectable()
export class ClonerService {
  constructor(
    private readonly capture: CaptureFacade,
    private readonly extraction: ExtractionFacade
  ) {}

  async extractStore(url: string): Promise<StoreExtract> {
    const nodeTree = await this.capture.capture(url);
    return this.extraction.extract(url, nodeTree);
  }
}
