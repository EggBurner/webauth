import type { CSSProperties } from "react";

// Turns an agency's accent color into the four accent tokens from
// app/globals.css, so a white-label report keeps readable contrast whatever
// color they pick. Used by the /branding preview and the report, so it has
// no server-only imports.

const PAPER = "#ece6dc";
const INK = "#1d1b15";
const LIGHT = "#f6f0e6";

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

// "#abc", "abc", "#AABBCC" => "#aabbcc"; anything else => null.
export function normalizeHex(input: string): string | null {
  const m = HEX.exec(input.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return `#${h.toLowerCase()}`;
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: [number, number, number]) {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}

// WCAG relative luminance.
function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const better = (bg: string, a: string, b: string) => (contrast(bg, a) >= contrast(bg, b) ? a : b);

// Darken toward black until it reads as text on the paper background (4.5:1).
function deepen(hex: string) {
  const start = rgb(hex);
  for (let step = 0; step <= 20; step++) {
    const k = 1 - step * 0.05;
    const c = toHex([start[0] * k, start[1] * k, start[2] * k]);
    if (contrast(c, PAPER) >= 4.5) return c;
  }
  return INK;
}

export type BrandTokens = { accent: string; accentInk: string; accentDeep: string; accentDeepInk: string };

export function brandTokens(accentColor: string): BrandTokens | null {
  const accent = normalizeHex(accentColor);
  if (!accent) return null;
  const accentDeep = deepen(accent);
  return {
    accent,
    accentInk: better(accent, INK, "#ffffff"),
    accentDeep,
    accentDeepInk: better(accentDeep, LIGHT, INK),
  };
}

// Inline style that overrides the theme's accent tokens for one subtree.
export function brandStyle(accentColor: string | undefined | null): CSSProperties | undefined {
  const t = accentColor ? brandTokens(accentColor) : null;
  if (!t) return undefined;
  return {
    "--color-accent": t.accent,
    "--color-accent-ink": t.accentInk,
    "--color-accent-deep": t.accentDeep,
    "--color-accent-deep-ink": t.accentDeepInk,
  } as CSSProperties;
}
