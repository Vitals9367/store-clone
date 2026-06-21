import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { extractColors } from "./color.extractor";
import type { NodeTree } from "../models/node-tree.model";

const FIXTURE = join(__dirname, "../../../test/fixtures/bleame-crystal-hair-eraser.json");

let nodeTree: NodeTree;
beforeAll(() => {
  nodeTree = JSON.parse(readFileSync(FIXTURE, "utf8"));
});

describe("ColorExtractor — fixture (bleame)", () => {
  it("returns a non-empty palette", () => {
    const tokens = extractColors(nodeTree.cssBundle);
    expect(tokens.length).toBeGreaterThan(0);
  });

  it("collapses root_* duplicates — no two tokens share hex+role", () => {
    const tokens = extractColors(nodeTree.cssBundle);
    const seen = new Set<string>();
    for (const t of tokens) {
      const key = `${t.hex}|${t.role}`;
      expect(seen.has(key), `Duplicate token: ${key}`).toBe(false);
      seen.add(key);
    }
  });

  it("does not produce tokens with --root- names (prefix must be stripped)", () => {
    const tokens = extractColors(nodeTree.cssBundle);
    for (const t of tokens) {
      expect(t.name, `Token name should not start with --root-: ${t.name}`).not.toMatch(/^--root-/);
    }
  });

  it("produces valid hex strings for all tokens", () => {
    const tokens = extractColors(nodeTree.cssBundle);
    for (const t of tokens) {
      expect(t.hex, `Invalid hex: ${t.hex}`).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("infers 'heading' role from --heading-color", () => {
    const tokens = extractColors(nodeTree.cssBundle);
    const heading = tokens.find((t) => t.name === "--heading-color");
    expect(heading).toBeDefined();
    expect(heading!.role).toBe("heading");
    // 46, 42, 57 → #2e2a39
    expect(heading!.hex).toBe("#2e2a39");
  });

  it("infers 'background' role from --background", () => {
    const tokens = extractColors(nodeTree.cssBundle);
    const bg = tokens.find((t) => t.name === "--background");
    expect(bg).toBeDefined();
    expect(bg!.role).toBe("background");
    expect(bg!.hex).toBe("#ffffff");
  });

  it("infers 'primary_button_background' role from --primary-button-background", () => {
    const tokens = extractColors(nodeTree.cssBundle);
    const btn = tokens.find((t) => t.name === "--primary-button-background");
    expect(btn).toBeDefined();
    expect(btn!.role).toBe("primary_button_background");
    // 112, 105, 188 → #7069bc
    expect(btn!.hex).toBe("#7069bc");
  });

  it("the heading token appears only once (root_ duplicate collapsed)", () => {
    const tokens = extractColors(nodeTree.cssBundle);
    const headingTokens = tokens.filter(
      (t) => t.hex === "#2e2a39" && t.role === "heading"
    );
    expect(headingTokens.length).toBe(1);
  });
});

describe("ColorExtractor — pure function", () => {
  it("returns empty array for empty CSS", () => {
    expect(extractColors("")).toEqual([]);
  });

  it("extracts a single colour from a minimal :root block", () => {
    const css = `:root { --brand-color: 255, 0, 128; }`;
    const tokens = extractColors(css);
    expect(tokens).toHaveLength(1);
    expect(tokens[0]!.hex).toBe("#ff0080");
    expect(tokens[0]!.role).toBe("brand");
    expect(tokens[0]!.name).toBe("--brand-color");
  });

  it("strips --root- prefix and deduplicates identical tokens", () => {
    const css = `:root {
      --accent: 100, 100, 100;
      --root-accent: 100, 100, 100;
    }`;
    const tokens = extractColors(css);
    // Both map to the same hex+role → should deduplicate to 1
    const accent = tokens.filter((t) => t.hex === "#646464");
    expect(accent.length).toBe(1);
  });

  it("ignores non-RGB values (e.g. keyword colours, px values)", () => {
    const css = `:root {
      --spacing: 16px;
      --font: Poppins;
      --color: 255, 255, 255;
    }`;
    const tokens = extractColors(css);
    expect(tokens).toHaveLength(1);
    expect(tokens[0]!.hex).toBe("#ffffff");
  });

  it("handles multiple distinct root blocks", () => {
    const css = `
      :root { --primary: 10, 20, 30; }
      :root { --secondary: 40, 50, 60; }
    `;
    const tokens = extractColors(css);
    expect(tokens.length).toBe(2);
  });
});
