import { escapeHtml } from "@api/common/utils/html.util";
import { URL_ESM_FILENAME_REGEX } from "@api/common/regex";

export function buildScriptTags(scriptUrls: string[], inlineScripts: string[]): string {
  const external = scriptUrls.map(toExternalScriptTag).join("\n");
  const inline = inlineScripts.map(script => `<script>${script}</script>`).join("\n");

  return [external, inline].filter(Boolean).join("\n");
}

function toExternalScriptTag(url: string): string {
  const moduleType = URL_ESM_FILENAME_REGEX.test(url) ? ' type="module"' : "";
  return `<script${moduleType} src="${escapeHtml(url)}"></script>`;
}
