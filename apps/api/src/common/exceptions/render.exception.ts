export class RenderException extends Error {
  constructor(cause?: unknown) {
    super("Failed to render page");
    this.name = "RenderException";
    this.cause = cause;
  }
}
