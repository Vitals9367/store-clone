import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { AppModule } from "@api/app.module";
import { type Env } from "@api/config/env.validation";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService<Env, true>);

  app.enableCors();

  const port = config.get("PORT", { infer: true });
  await app.listen(port);
  console.log(`API on http://localhost:${port}`);
}

bootstrap();
