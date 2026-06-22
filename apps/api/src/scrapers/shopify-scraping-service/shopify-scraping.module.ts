import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { BrowserSession } from "@api/scrapers/browser/browser.session";
import { HTTP_USER_AGENT } from "@api/common/http.constants";
import { ShopifyScrapingService } from "@api/scrapers/shopify-scraping-service/shopify-scraping.service";
import { ColorExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/color.extractor";
import { TypographyExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/typography.extractor";
import { MetaExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/meta.extractor";
import { ProductExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/product.extractor";
import { SectionsExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/sections.extractor";

const EXTRACTORS = [
  ColorExtractorService,
  TypographyExtractorService,
  MetaExtractorService,
  ProductExtractorService,
  SectionsExtractorService,
];

@Module({
  imports: [HttpModule.register({ headers: { "User-Agent": HTTP_USER_AGENT } })],
  providers: [BrowserSession, ShopifyScrapingService, ...EXTRACTORS],
  exports: [ShopifyScrapingService],
})
export class ShopifyScrapingModule {}
