import { Injectable } from "@nestjs/common";
import { CaptureService } from "@api/scraper/capture/capture.service";
import { ExtractionService } from "@api/scraper/extractors/extraction.service";
import type { StoreExtract } from "@api/scraper/models/store-extract.model";

@Injectable()
export class ScraperService {
  constructor(
    private readonly capture: CaptureService,
    private readonly extraction: ExtractionService
  ) {}

  async scrape(url: string): Promise<StoreExtract> {
    const nodeTree = await this.capture.capture(url);
    return this.extraction.extract(url, nodeTree);
  }
}
