import { Injectable } from "@nestjs/common";
import { createHash } from "crypto";
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import type { Asset, ElementOrTextNode, FontFace } from "@api/cloner/models/node-tree.model";
import { ClonerPaths } from "@api/cloner/cloner-paths.service";
import { UA } from "@api/cloner/services/http";

const FONT_EXT = /\.(woff2?|ttf|otf|eot)(\?|$)/i;
const IMG_EXT = /\.(png|jpe?g|gif|webp|avif|svg|ico)(\?|$)/i;
const URL_REF = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;

export interface AssetResult {
  assets: Record<string, Asset>;
  cssBundle: string;
  fonts: FontFace[];
}

/**
 * Downloads every referenced asset, saves it hashed under out/<slug>/assets/,
 * and rewrites all references (CSS url(), node src/srcset/poster/style) to local
 * paths. Refs that can't be downloaded are normalized to https:// so they still
 * resolve under file://.
 */
@Injectable()
export class AssetService {
  constructor(private paths: ClonerPaths) {}

  async collect(
    slug: string,
    cssBundle: string,
    nodes: Record<string, ElementOrTextNode>,
    networkAssets: Set<string>
  ): Promise<AssetResult> {
    const assetsDir = this.paths.assetsDir(slug);
    mkdirSync(assetsDir, { recursive: true });

    const urls = this.gatherUrls(cssBundle, nodes, networkAssets);
    const { assets, urlToLocal } = await this.download(slug, assetsDir, urls);

    const rewrittenCss = cssBundle.replace(URL_REF, (m, q, ref) => {
      if (ref.startsWith("data:")) return m;
      return `url(${q}${urlToLocal.get(normalize(ref)) ?? normalize(ref)}${q})`;
    });

    this.rewriteNodes(nodes, urlToLocal);

    return { assets, cssBundle: rewrittenCss, fonts: extractFontFaces(rewrittenCss) };
  }

  private gatherUrls(
    cssBundle: string,
    nodes: Record<string, ElementOrTextNode>,
    networkAssets: Set<string>
  ): Set<string> {
    const urls = new Set<string>();
    for (const u of networkAssets) if (FONT_EXT.test(u) || IMG_EXT.test(u)) urls.add(u);
    for (const m of cssBundle.matchAll(URL_REF)) {
      if (!m[2]!.startsWith("data:")) urls.add(normalize(m[2]!));
    }
    for (const node of Object.values(nodes)) {
      const a = node.attributes;
      if (!a) continue;
      for (const key of ["src", "poster"]) {
        const v = a[key];
        if (v && !v.startsWith("data:")) urls.add(normalize(v));
      }
      if (a["srcset"]) {
        for (const part of a["srcset"].split(",")) {
          const u = part.trim().split(/\s+/)[0];
          if (u && !u.startsWith("data:")) urls.add(normalize(u));
        }
      }
      if (a["style"]) {
        for (const m of a["style"].matchAll(URL_REF)) {
          if (!m[2]!.startsWith("data:")) urls.add(normalize(m[2]!));
        }
      }
    }
    return urls;
  }

  private async download(slug: string, assetsDir: string, urls: Set<string>) {
    const assets: Record<string, Asset> = {};
    const urlToLocal = new Map<string, string>();

    await Promise.all(
      [...urls].map(async (url) => {
        try {
          const res = await fetch(url, { headers: { "User-Agent": UA } });
          if (!res.ok) return;
          const buf = Buffer.from(await res.arrayBuffer());
          const hash = createHash("sha1").update(url).digest("hex").slice(0, 12);
          const fileName = `${hash}.${extFor(url, res.headers.get("content-type"))}`;
          writeFileSync(join(assetsDir, fileName), buf);
          const localPath = this.paths.assetRelPath(slug, fileName);
          assets[hash] = { hash, originalUrl: url, localPath, kind: FONT_EXT.test(url) ? "font" : "image" };
          urlToLocal.set(url, localPath);
        } catch {
          // Skip 403/unreachable.
        }
      })
    );

    return { assets, urlToLocal };
  }

  private rewriteNodes(nodes: Record<string, ElementOrTextNode>, urlToLocal: Map<string, string>): void {
    const toLocal = (u: string) => urlToLocal.get(normalize(u)) ?? normalize(u);
    for (const node of Object.values(nodes)) {
      const a = node.attributes;
      if (!a) continue;
      for (const key of ["src", "poster"]) {
        const v = a[key];
        if (v && !v.startsWith("data:")) a[key] = toLocal(v);
      }
      if (a["srcset"]) {
        a["srcset"] = a["srcset"]
          .split(",")
          .map((part) => {
            const [u, ...rest] = part.trim().split(/\s+/);
            return [u ? toLocal(u) : u, ...rest].join(" ");
          })
          .join(", ");
      }
      if (a["style"]) {
        a["style"] = a["style"].replace(URL_REF, (m, q, ref) =>
          ref.startsWith("data:") ? m : `url(${q}${toLocal(ref)}${q})`
        );
      }
    }
  }
}

function normalize(ref: string): string {
  return ref.startsWith("//") ? `https:${ref}` : ref;
}

function extFor(url: string, contentType: string | null): string {
  const m = url.match(/\.([a-z0-9]+)(\?|$)/i);
  if (m) return m[1]!.toLowerCase();
  if (contentType?.includes("woff2")) return "woff2";
  if (contentType?.includes("png")) return "png";
  if (contentType?.includes("jpeg")) return "jpg";
  if (contentType?.includes("webp")) return "webp";
  if (contentType?.includes("svg")) return "svg";
  return "bin";
}

function extractFontFaces(css: string): FontFace[] {
  const fonts: FontFace[] = [];
  for (const m of css.matchAll(/@font-face\s*\{[^}]*\}/gi)) {
    const block = m[0];
    fonts.push({
      family: grab(block, "font-family")?.replace(/['"]/g, "") ?? "",
      weight: grab(block, "font-weight") ?? "normal",
      style: grab(block, "font-style") ?? "normal",
      unicodeRange: grab(block, "unicode-range"),
      cssText: block,
    });
  }
  return fonts;
}

function grab(block: string, prop: string): string | undefined {
  return block.match(new RegExp(`${prop}\\s*:\\s*([^;}]+)`, "i"))?.[1]?.trim();
}
