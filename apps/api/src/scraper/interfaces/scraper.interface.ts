import type { StoreExtract } from "@api/scraper/models/store-extract.model";

export interface IScraper {
  scrape(url: string): Promise<StoreExtract>;
}
