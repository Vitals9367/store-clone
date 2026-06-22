// HTML
export const HTML_TITLE_STRIP_REGEX = /<title[\s\S]*?<\/title>/gi;
export const HTML_SCRIPT_SRC_REGEX = /<script[^>]+src="([^"]+)"/gi;
export const HTML_SCRIPT_ALL_REGEX = /<script[\s\S]*?<\/script>/gi;
export const HTML_META_CHARSET_REGEX = /<meta\s+charset[^>]*>/gi;
export const HTML_META_VIEWPORT_REGEX = /<meta\s+name="viewport"[^>]*>/gi;
export const HTML_HEAD_OPEN_REGEX = /^\s*<head[^>]*>/i;
export const HTML_HEAD_CLOSE_REGEX = /<\/head>\s*$/i;
export const HTML_LINK_STYLESHEET_REGEX = /<link[^>]+rel="stylesheet"[^>]*>/gi;
export const HTML_LINK_AS_SCRIPT_REGEX = /<link[^>]+as="script"[^>]*>/gi;
export const HTML_LINK_PRELOAD_SCRIPT_REGEX = /<link[^>]+rel="preload"[^>]+as="script"[^>]*>/gi;
export const HTML_LINK_MODULEPRELOAD_REGEX = /<link[^>]+rel="modulepreload"[^>]*>/gi;

// CSS
export const CSS_ROOT_BLOCK_REGEX = /:root\s*\{([^}]*)\}/g;
export const CSS_CUSTOM_PROP_REGEX = /(--[\w-]+)\s*:\s*([^;]+);/g;
export const CSS_URL_REGEX = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;

// URL
export const URL_ABSOLUTE_PREFIX_REGEX = /^(data:|https?:|\/\/)/;
export const URL_HTTPS_REGEX = /^https?:\/\//;
export const URL_SHOPIFY_PRODUCT_JSON_REGEX = /\/products\/[^/?#]+\.json/;
export const URL_FONT_EXTENSION_REGEX = /\.(woff2?|ttf|otf|eot)(\?|$)/i;
export const URL_ESM_FILENAME_REGEX = /\.esm\b/;

// Liquid
export const LIQUID_SCHEMA_BLOCK_REGEX = /\{%-?\s*schema\s*-?%\}[\s\S]*?\{%-?\s*endschema\s*-?%\}/g;
export const LIQUID_STYLESHEET_TAG_REGEX = /\{\{\s*'[^']*\.css'\s*\|[^}]*stylesheet_tag[^}]*\}\}/g;
export const LIQUID_EXPR_OPEN_REGEX = /\{\{/g;
export const LIQUID_EXPR_CLOSE_REGEX = /\}\}/g;
export const LIQUID_TAG_OPEN_REGEX = /\{%/g;
export const LIQUID_TAG_CLOSE_REGEX = /%\}/g;
