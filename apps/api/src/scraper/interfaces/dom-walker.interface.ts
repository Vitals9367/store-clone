import type { Page } from "playwright";
import type { DomCapture } from "@api/scraper/dto/dom-capture.dto";

export interface IDomWalker {
  walk(page: Page): Promise<DomCapture>;
}
