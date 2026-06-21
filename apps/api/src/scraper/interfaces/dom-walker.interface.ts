import type { Page } from "playwright";
import type { DomCapture } from "@api/scraper/capture/dom-capture.model";

export interface IDomWalker {
  walk(page: Page): Promise<DomCapture>;
}
