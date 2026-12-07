"use client";

import { useEffect, useRef, useState } from "react";
import {
  bandOf,
  blendedScoreColor,
  verdictFor,
  weightedScore,
  type Category,
} from "@/lib/score";

/* Intro: 72 dips to 30 (orange-red), springs up and eases into 100 (green),
   holds, then settles back on the real score. Times in ms from start. */
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5);
const hold = () => 1;

type Key = { at: number; value: number; ease: (t: number) => number };

function introKeys(target: number): Key[] {
  return [
    { at: 0, value: target, ease: hold },
    { at: 650, value: 30, ease: easeInOut },
    { at: 1900, value: 100, ease: easeOutQuint },
    { at: 2350, value: 100, ease: hold },
    { at: 3250, value: target, ease: easeInOut },
  ];
}

function valueAt(keys: Key[], ms: number): number {
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (ms <= k.at) {
      const prev = keys[i - 1];
      const t = (ms - prev.at) / (k.at - prev.at);
      return prev.value + (k.value - prev.value) * k.ease(t);
    }
  }
  return keys[keys.length - 1].value;
}

const START_DELAY = 400;

// Ring geometry, in viewBox units.
const R = 44;
const CIRC = 2 * Math.PI * R;

export function HeroReport({
  domain,
  date,
  initial,
}: {
  domain: string;
  date: string;
  initial: Category[];
}) {
  const overall = weightedScore(initial);
  const [intro, setIntro] = useState<number | null>(null);
  const raf = useRef<number | null>(null);

  // Page-load animation. Skipped entirely for reduced motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const keys = introKeys(weightedScore(initial));
    const end = keys[keys.length - 1].at;
    let start: number | null = null;
    const timer = window.setTimeout(() => {
      const tick = (now: number) => {
        start ??= now;
        const ms = now - start;
        if (ms >= end) {
          setIntro(null);
          raf.current = null;
          return;
        }
        setIntro(valueAt(keys, ms));
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    }, START_DELAY);
    return () => {
      window.clearTimeout(timer);
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [initial]);

  const animating = intro !== null;
  const shown = animating ? intro : overall;
  const band = bandOf(overall);
  const color = animating ? blendedScoreColor(intro) : band.hex;

  return (
    <div className="relative mt-20 rounded-sm border border-line bg-paper px-4 pt-21 pb-6 sm:px-6">
      {/* Score ring, breaking out of the card's top edge */}
      <div
        className="absolute -top-[66px] left-4 size-33 rounded-full bg-paper sm:left-6"
        style={{ color }}
      >
        <svg
          viewBox="0 0 100 100"
          className="size-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke="var(--color-line)"
            strokeWidth="5"
          />
          <circle
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - shown / 100)}
          />
        </svg>
        <p className="absolute inset-0 flex items-center justify-center font-mono text-[54px] font-semibold tracking-[-0.03em] tabular-nums">
          <span aria-hidden="true">{Math.round(shown)}</span>
          <span className="sr-only">Overall score {overall} out of 100</span>
        </p>
      </div>

      <p className="absolute top-4 right-6 hidden text-right font-mono text-14 text-muted sm:block">
        {domain}
        <br />
        {date}
      </p>
      <p className="mb-4 font-mono text-14 text-muted sm:hidden">
        {domain} · {date}
      </p>

      <p className={`text-14 font-semibold ${band.text}`}>
        {band.word} · out of 100
      </p>
      <p className="mt-1 max-w-[40ch] text-20 italic">{verdictFor(initial)}</p>

      <table className="mt-6 w-full border-t border-line text-14">
<caption className="sr-only">Category scores</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Weight</th>
            <th scope="col">Bar</th>
            <th scope="col">Score</th>
          </tr>
        </thead>
        <tbody>
          {initial.map((c) => {
            const b = bandOf(c.score);
            return (
              <tr key={c.name} className="border-b border-line">
                <th
                  scope="row"
                  className="py-2.5 pr-3 text-left font-normal whitespace-nowrap"
                >
                  {c.name}
                </th>
                <td className="hidden py-2.5 pr-10 font-mono whitespace-nowrap text-muted sm:table-cell">
                  {c.weight}%
                </td>
                <td className="w-full py-2.5 pr-4">
                  <div className="h-1.5 bg-wash" aria-hidden="true">
                    <div
                      className={`h-full ${b.fill}`}
                      style={{ width: `${c.score}%` }}
                    />
                  </div>
                </td>
                <td
                  className={`py-2.5 text-right font-mono font-semibold tabular-nums ${b.text}`}
                >
                  {c.score}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
