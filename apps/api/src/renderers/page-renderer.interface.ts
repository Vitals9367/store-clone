import type { PageData } from "@api/scrapers/dto/page-data.dto";

export interface IPageRenderer {
  render(pageData: PageData, assetMap?: Record<string, string>): Promise<string>;
}
