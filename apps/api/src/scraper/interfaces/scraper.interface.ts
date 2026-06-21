import type { StoreExtract } from "@api/scraper/dto/store-extract.dto";

export interface IScraper {
  scrape(url: string): Promise<StoreExtract>;
}
