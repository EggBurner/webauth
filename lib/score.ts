// Score helpers shared by the landing page and (later) the report.

export type Band = {
  text: string;
  fill: string;
  word: string;
  hex: string;
};

// Hex values mirror the --color-good / warn / bad tokens in globals.css.
export const BAND_HEX = {
  good: "#426900",
  warn: "#8c4f00",
  bad: "#ba1a1a",
} as const;

// Lighthouse bands: 0-49 / 50-89 / 90-100.
export function bandOf(score: number): Band {
  if (score >= 90)
    return { text: "text-good", fill: "bg-good", word: "Good", hex: BAND_HEX.good };
  if (score >= 50)
    return {
      text: "text-warn",
      fill: "bg-warn",
      word: "Could be better",
      hex: BAND_HEX.warn,
    };
  return { text: "text-bad", fill: "bg-bad", word: "Needs work", hex: BAND_HEX.bad };
}

export type Category = { name: string; weight: number; score: number };

// Weighted the same way the finalizer does it (architecture doc).
export function weightedScore(categories: Category[]): number {
  const total = categories.reduce((sum, c) => sum + c.weight, 0);
  return Math.round(
    categories.reduce((sum, c) => sum + c.score * c.weight, 0) / total,
  );
}

const costPhrase: Record<string, string> = {
  Speed: "Slow mobile load time is costing you the most.",
  Performance: "Slow mobile load time is costing you the most.",
  SEO: "Gaps in your search setup are costing you the most.",
  Accessibility: "Hard-to-read and unlabelled parts are costing you the most.",
  Security: "Missing security settings are costing you the most.",
};

// One-sentence verdict: band opener + the category losing the most points.
export function verdictFor(categories: Category[]): string {
  const overall = weightedScore(categories);
  const worst = [...categories].sort(
    (a, b) => (100 - b.score) * b.weight - (100 - a.score) * a.weight,
  )[0];
  if (overall === 100 || !worst || worst.score === 100)
    return "Nothing major to fix. Keep an eye on it after each release.";
  const opener =
    overall >= 90 ? "Strong site." : overall >= 50 ? "Good foundation." : "Needs work.";
  return `${opener} ${costPhrase[worst.name] ?? ""}`.trim();
}

/* Colour used while the intro animation runs: a smooth blend through the bands,
   passing an orange-red around 30 so the dip reads as "bad", not just "red". */
const stops: [number, [number, number, number]][] = [
  [0, [186, 26, 26]],
  [30, [201, 68, 18]],
  [72, [140, 79, 0]],
  [90, [66, 105, 0]],
  [100, [66, 105, 0]],
];

export function blendedScoreColor(value: number): string {
  const v = Math.min(100, Math.max(0, value));
  for (let i = 1; i < stops.length; i++) {
    const [v1, c1] = stops[i];
    if (v <= v1) {
      const [v0, c0] = stops[i - 1];
      const t = (v - v0) / (v1 - v0 || 1);
      const c = c0.map((x, k) => Math.round(x + (c1[k] - x) * t));
      return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
    }
  }
  return BAND_HEX.good;
}
