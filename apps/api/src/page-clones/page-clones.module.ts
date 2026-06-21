import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ScraperModule } from "@api/scraper/scraper.module";
import { RendererModule } from "@api/renderer/renderer.module";
import { PAGE_CLONE_QUEUE } from "@api/page-clones/queue.constants";
import { PageCloneEntity } from "@api/page-clones/page-clone.entity";
import { PageCloneRepository } from "@api/page-clones/page-clone.repository";
import { PageCloneProcessor } from "@api/page-clones/page-clone.processor";
import { PageCloneService } from "@api/page-clones/page-clone.service";
import { PageClonesController } from "@api/page-clones/page-clones.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([PageCloneEntity]),
    BullModule.registerQueue({ name: PAGE_CLONE_QUEUE }),
    ScraperModule,
    RendererModule,
  ],
  controllers: [PageClonesController],
  providers: [PageCloneRepository, PageCloneProcessor, PageCloneService],
  exports: [PageCloneRepository],
})
export class PageClonesModule {}
