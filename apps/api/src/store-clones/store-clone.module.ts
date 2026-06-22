import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ShopifyScrapingModule } from "@api/scrapers/shopify-scraping-service/shopify-scraping.module";
import { LiquidPageRendererModule } from "@api/renderers/liquid-page-renderer/liquid-page-renderer.module";
import { STORE_CLONE_QUEUE } from "@api/store-clones/queue.constants";
import { StoreCloneEntity } from "@api/store-clones/store-clone.entity";
import { ExtractionPipeline } from "@api/store-clones/extraction-pipeline";
import { StoreCloneService } from "@api/store-clones/store-clone.service";
import { StoreCloneProcessor } from "@api/store-clones/store-clone.processor";
import { StoreCloneJobService } from "@api/store-clones/store-clone-job.service";
import { StoreCloneController } from "@api/store-clones/store-clone.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([StoreCloneEntity]),
    BullModule.registerQueue({ name: STORE_CLONE_QUEUE }),
    ShopifyScrapingModule,
    LiquidPageRendererModule,
  ],
  controllers: [StoreCloneController],
  providers: [ExtractionPipeline, StoreCloneService, StoreCloneProcessor, StoreCloneJobService],
})
export class StoreCloneModule {}
