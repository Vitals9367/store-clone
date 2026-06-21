import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Module } from "@nestjs/common";
import { readFileSync } from "fs";
import { ScraperModule } from "@api/scraper/scraper.module";
import { RendererModule } from "@api/renderer/renderer.module";
import { ScraperService } from "@api/scraper/scraper.service";
import { LiquidRenderer } from "@api/renderer/liquid.renderer";
import type { StoreExtract } from "@api/scraper/dto/store-extract.dto";

@Module({ imports: [ScraperModule, RendererModule] })
class CliModule {}

const USAGE = `
Usage:
  cli clone <url>         Scrape URL, output StoreExtract JSON to stdout
  cli render <json-file>  Render StoreExtract JSON to HTML on stdout
`.trim();

async function main() {
  const [cmd, arg] = process.argv.slice(2);

  if (!cmd || !arg) {
    console.error(USAGE);
    process.exit(1);
  }

  const app = await NestFactory.createApplicationContext(CliModule, { logger: ["error", "warn"] });

  try {
    if (cmd === "clone") {
      const scraper = app.get(ScraperService);
      const result = await scraper.scrape(arg);
      process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    } else if (cmd === "render") {
      const raw = readFileSync(arg, "utf8");
      const extract = JSON.parse(raw) as StoreExtract;
      const renderer = app.get(LiquidRenderer);
      const html = await renderer.render(extract.nodeTree, extract.product);
      process.stdout.write(html + "\n");
    } else {
      console.error(`Unknown command: ${cmd}\n\n${USAGE}`);
      process.exit(1);
    }
  } finally {
    await app.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
