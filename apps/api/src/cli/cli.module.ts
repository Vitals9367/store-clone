import { Module } from "@nestjs/common";
import { ShopifyScrapingModule } from "@api/scrapers/shopify-scraping-service/shopify-scraping.module";
import { CloneCommand } from "./clone.command";

@Module({
  imports: [ShopifyScrapingModule],
  providers: [CloneCommand],
})
export class CliModule {}
