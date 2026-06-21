import { Injectable } from "@nestjs/common";
import type { PageMeta } from "@api/scraper/dto/store-extract.dto";

@Injectable()
export class MetaExtractor {
  extract(headHtml: string): PageMeta {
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
}

function parseTitle(html: string): string | null {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return m ? decode(m[1]!.trim()) : null;
}

function parseMetaName(html: string, name: string): string | null {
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
  const re = /<meta[^>]+property=["'](og:[^"']+)["'][^>]+content=["']([^"']*)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const val = decode(m[2]!.trim());
    if (val) result[m[1]!.trim()] = val;
  }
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
  const re = /<meta[^>]+name=["'](twitter:[^"']+)["'][^>]+content=["']([^"']*)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const val = decode(m[2]!.trim());
    if (val) result[m[1]!.trim()] = val;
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
  return (re.exec(html) ?? re2.exec(html))?.[1]?.trim() ?? null;
}

function parseFavicon(html: string): string | null {
  const re = /<link[^>]+rel=["'](?:shortcut icon|icon)["'][^>]+href=["']([^"']+)["'][^>]*>/i;
  const re2 = /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'](?:shortcut icon|icon)["'][^>]*>/i;
  return (re.exec(html) ?? re2.exec(html))?.[1]?.trim() ?? null;
}

function parseJsonLd(html: string): unknown[] {
  const result: unknown[] = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    try { result.push(JSON.parse(m[1]!.trim())); } catch { /* skip malformed */ }
  }
  return result;
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}
