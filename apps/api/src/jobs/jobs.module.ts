import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ClonerModule } from "@api/cloner/cloner.module";
import { CapturesModule } from "@api/captures/captures.module";
import { JobsController } from "@api/jobs/jobs.controller";
import { JobsService } from "@api/jobs/jobs.service";
import { CaptureProcessor } from "@api/jobs/capture.processor";
import { CAPTURE_QUEUE } from "@api/jobs/queue.constants";

@Module({
  imports: [BullModule.registerQueue({ name: CAPTURE_QUEUE }), ClonerModule, CapturesModule],
  controllers: [JobsController],
  providers: [JobsService, CaptureProcessor],
})
export class JobsModule {}
