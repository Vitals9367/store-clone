import { Injectable } from "@nestjs/common";
import type { DomCapture } from "@api/scraper/dto/dom-capture.dto";
import type { IStylesheet } from "@api/scraper/interfaces/stylesheet.interface";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

/**
 * Assembles one CSS bundle in document order. Same-origin/inline rules come
 * from the in-browser capture; cross-origin sheets are refetched server-side
 * and spliced into their original position so the cascade holds.
 */
@Injectable()
export class StylesheetService implements IStylesheet {
  async assemble(raw: DomCapture): Promise<string> {
    const slots = [...raw.inlineCss];

    await Promise.all(
      raw.crossOriginHrefs.map(async ({ index, href }) => {
        try {
          const res = await fetch(href, { headers: { "User-Agent": UA } });
          if (!res.ok) return;
          slots[index] = resolveRelativeUrls(await res.text(), href);
        } catch {
          // Skip unreachable sheet.
        }
      })
    );

    return slots.filter(Boolean).join("\n");
  }
}

/** Rewrite relative url(...) in a stylesheet to absolute, based on its href. */
function resolveRelativeUrls(css: string, sheetHref: string): string {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, ref) => {
    if (/^(data:|https?:|\/\/)/.test(ref)) return m;
    try {
      return `url(${q}${new URL(ref, sheetHref).href}${q})`;
    } catch {
      return m;
    }
  });
}
