import { Injectable } from "@nestjs/common";
import type { PageMeta } from "@api/scraper/models/store-extract.model";

/**
 * Extracts page metadata from raw `<head>` HTML captured alongside the body NodeTree.
 *
 * Parses (without a DOM library):
 *   - <title>
 *   - <meta name="description">
 *   - Open Graph tags (<meta property="og:*">)
 *   - Twitter Card tags (<meta name="twitter:*">)
 *   - <link rel="canonical">
 *   - <link rel="icon"> / <link rel="shortcut icon">
 *   - <script type="application/ld+json"> blocks
 *
 * All parsing is regex-based — no browser, no DOM, deterministic.
 * Missing fields are `null`; missing collections are `[]`.
 */
@Injectable()
export class MetaExtractor {
  extract(headHtml: string): PageMeta {
    return extractMeta(headHtml);
  }
}

/** Exported for unit testing without DI. */
export function extractMeta(headHtml: string): PageMeta {
  return {
    title: parseTitle(headHtml),
    description: parseMetaName(headHtml, "description"),
    og: parseOgTags(headHtml),
    twitter: parseTwitterTags(headHtml),
    canonical: parseCanonical(headHtml),
    favicon: parseFavicon(headHtml),
    jsonLd: parseJsonLd(headHtml),
  };
}

// ---------------------------------------------------------------------------
// Parsers
// ---------------------------------------------------------------------------

function parseTitle(html: string): string | null {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return m ? decode(m[1]!.trim()) : null;
}

function parseMetaName(html: string, name: string): string | null {
  // <meta name="description" content="..."> or reversed attribute order
  const re = new RegExp(
    `<meta[^>]+name=["']${name}["'][^>]+content=["']([^"']*)["'][^>]*>|<meta[^>]+content=["']([^"']*)["'][^>]+name=["']${name}["'][^>]*>`,
    "i"
  );
  const m = re.exec(html);
  if (!m) return null;
  return decode((m[1] ?? m[2] ?? "").trim()) || null;
}

function parseOgTags(html: string): Record<string, string> {
  const result: Record<string, string> = {};
  // <meta property="og:title" content="...">
  const re = /<meta[^>]+property=["'](og:[^"']+)["'][^>]+content=["']([^"']*)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const key = m[1]!.trim();
    const val = decode(m[2]!.trim());
    if (val) result[key] = val;
  }
  // Handle reversed attribute order
  const re2 = /<meta[^>]+content=["']([^"']*)["'][^>]+property=["'](og:[^"']+)["'][^>]*>/gi;
  while ((m = re2.exec(html)) !== null) {
    const val = decode(m[1]!.trim());
    const key = m[2]!.trim();
    if (val && !result[key]) result[key] = val;
  }
  return result;
}

function parseTwitterTags(html: string): Record<string, string> {
  const result: Record<string, string> = {};
  // <meta name="twitter:card" content="...">
  const re = /<meta[^>]+name=["'](twitter:[^"']+)["'][^>]+content=["']([^"']*)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const key = m[1]!.trim();
    const val = decode(m[2]!.trim());
    if (val) result[key] = val;
  }
  const re2 = /<meta[^>]+content=["']([^"']*)["'][^>]+name=["'](twitter:[^"']+)["'][^>]*>/gi;
  while ((m = re2.exec(html)) !== null) {
    const val = decode(m[1]!.trim());
    const key = m[2]!.trim();
    if (val && !result[key]) result[key] = val;
  }
  return result;
}

function parseCanonical(html: string): string | null {
  const re = /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["'][^>]*>/i;
  const re2 = /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["'][^>]*>/i;
  const m = re.exec(html) ?? re2.exec(html);
  return m ? m[1]!.trim() : null;
}

function parseFavicon(html: string): string | null {
  // <link rel="icon"> or <link rel="shortcut icon">
  const re = /<link[^>]+rel=["'](?:shortcut icon|icon)["'][^>]+href=["']([^"']+)["'][^>]*>/i;
  const re2 = /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'](?:shortcut icon|icon)["'][^>]*>/i;
  const m = re.exec(html) ?? re2.exec(html);
  return m ? m[1]!.trim() : null;
}

function parseJsonLd(html: string): unknown[] {
  const result: unknown[] = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    try {
      result.push(JSON.parse(m[1]!.trim()));
    } catch {
      // malformed JSON-LD — skip
    }
  }
  return result;
}

/** Very minimal HTML entity decoder for the most common entities. */
function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}
