import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CaptureEntity } from "./capture.entity";
import { CaptureRepository } from "./capture.repository";
import { CapturesController } from "./captures.controller";

@Module({
  imports: [TypeOrmModule.forFeature([CaptureEntity])],
  controllers: [CapturesController],
  providers: [CaptureRepository],
  exports: [CaptureRepository],
})
export class CapturesModule {}
