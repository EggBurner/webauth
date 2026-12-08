"use client";

import { useEffect, useRef, useState } from "react";
import { bandOf, blendedScoreColor } from "@/lib/score";

/* Intro: the score dips to 30 (orange-red), springs up and eases into 100
   (green), holds, then settles back on the real score. Times in ms. */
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

const START_DELAY = 300;

// Ring geometry, in viewBox units.
const R = 42;
const CIRC = 2 * Math.PI * R;

export function ScoreRing({
  score,
  animate = false,
  className = "",
}: {
  score: number;
  animate?: boolean;
  className?: string;
}) {
  const [intro, setIntro] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  // Intro animation, played once when the ring is mostly on screen (on phones
  // it sits below the fold). Skipped entirely for reduced motion.
  useEffect(() => {
    const el = ref.current;
    if (!animate || !el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const keys = introKeys(score);
    const end = keys[keys.length - 1].at;
    let start: number | null = null;
    let raf: number | null = null;
    let timer: number | undefined;

    const play = () => {
      timer = window.setTimeout(() => {
        const tick = (now: number) => {
          start ??= now;
          const ms = now - start;
          if (ms >= end) {
            setIntro(null);
            return;
          }
          setIntro(valueAt(keys, ms));
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }, START_DELAY);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        play();
      },
      { threshold: 0.75 },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [animate, score]);

  const band = bandOf(score);
  const shown = intro ?? score;
  const color = intro !== null ? blendedScoreColor(intro) : band.hex;

  return (
    <div
      ref={ref}
      className={`relative flex shrink-0 items-center justify-center ${className}`}
      style={{ color }}
    >
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={R} fill="none" stroke="var(--color-line)" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeDasharray={CIRC}
          strokeDashoffset={CIRC * (1 - shown / 100)}
        />
      </svg>
      <span className="absolute font-mono text-20 font-semibold tabular-nums sm:text-28">
        <span aria-hidden="true">{Math.round(shown)}</span>
        <span className="sr-only">Overall score {score} out of 100</span>
      </span>
    </div>
  );
}
