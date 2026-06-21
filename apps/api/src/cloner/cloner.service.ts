import { Injectable } from "@nestjs/common";
import { CaptureService } from "@api/cloner/capture/capture.service";
import { ExtractionService } from "@api/cloner/extractors/extraction.service";
import type { StoreExtract } from "@api/cloner/models/store-extract.model";

@Injectable()
export class ClonerService {
  constructor(
    private readonly capture: CaptureService,
    private readonly extraction: ExtractionService
  ) {}

  async extractStore(url: string): Promise<StoreExtract> {
    const nodeTree = await this.capture.capture(url);
    return this.extraction.extract(url, nodeTree);
  }
}
