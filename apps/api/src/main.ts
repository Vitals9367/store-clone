import "reflect-metadata";
import { join } from "path";

import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";

import { AppModule } from "@api/app.module";

async function bootstrap(): Promise<void> {
  const logger = new Logger("Bootstrap");
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger });

  app.enableCors();
  app.useStaticAssets(join(process.cwd(), "data", "assets"), { prefix: "/assets" });

  const config = app.get(ConfigService);
  const port = config.get<number>("PORT") ?? 3001;
  await app.listen(port);
  logger.log(`API on http://localhost:${port}`);
}

bootstrap();
