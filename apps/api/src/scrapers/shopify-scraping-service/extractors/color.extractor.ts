import { Injectable } from "@nestjs/common";
import type { ColorToken } from "@api/scrapers/dto/color-token.dto";
import type { CaptureContext } from "@api/scrapers/capture-context";
import type { Extractor } from "@api/scrapers/extractor.interface";
import { collectRootVars } from "@api/scrapers/shopify-scraping-service/utils/css-vars.util";

@Injectable()
export class ColorExtractorService implements Extractor<ColorToken[]> {
  extract(ctx: CaptureContext): Promise<ColorToken[]> {
    const colorTokens = new Map<string, ColorToken>();
    const rootVars = collectRootVars(ctx.nodeTree.cssBundle);

    for (const [rawName, value] of rootVars) {
      const hex = this.rgbToHex(value);
      if (!hex) continue;

      const name = rawName.replace(/^--root-/, "--");
      const role = this.roleFromName(name);
      const key = `${hex}|${role}`;

      if (!colorTokens.has(key)) colorTokens.set(key, { hex, role, name });
    }

    return Promise.resolve(Array.from(colorTokens.values()));
  }

  private roleFromName(name: string): string {
    return name
      .replace(/^--/, "")
      .replace(/-color$/, "")
      .replace(/-/g, "_");
  }

  private rgbToHex(value: string): string | null {
    const channels = value.split(",").map(channel => Number(channel.trim()));

    const isRgbTriple =
      channels.length === 3 && channels.every(channel => !Number.isNaN(channel) && channel >= 0 && channel <= 255);
    if (!isRgbTriple) {
      return null;
    }

    const hex = channels.map(channel => Math.round(channel).toString(16).padStart(2, "0")).join("");
    return `#${hex}`;
  }
}
