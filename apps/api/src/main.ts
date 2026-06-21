import "reflect-metadata";
import { mkdirSync } from "fs";
import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "@api/app.module";
import { type Env } from "@api/config/env.validation";
import { ClonerPaths } from "@api/cloner/cloner-paths.service";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService<Env, true>);

  // Data root comes from ClonerPaths (config-driven). Serve artifacts from it.
  const dataDir = app.get(ClonerPaths, { strict: false }).root;
  mkdirSync(dataDir, { recursive: true });

  app.enableCors();
  app.useStaticAssets(dataDir, { prefix: "/files/" });

  const port = config.get("PORT", { infer: true });
  await app.listen(port);
  console.log(`API on http://localhost:${port}  (data: ${dataDir})`);
}

bootstrap();
