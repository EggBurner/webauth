"use client";

import { useEffect, useState } from "react";

/* Mobile only: a bottom bar that appears once the hero scrolls away. */
export function StickyCta({ targetId }: { targetId: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(!entry.isIntersecting),
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper p-3 md:hidden">
      <a
        href={`#${targetId}`}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-sm bg-accent text-16 font-semibold text-accent-ink transition-colors duration-150 ease-out hover:bg-accent-deep hover:text-accent-deep-ink"
      >
        Run a free audit
      </a>
    </div>
  );
}
