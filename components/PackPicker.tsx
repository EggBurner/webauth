"use client";

import Link from "next/link";
import { useState } from "react";
import { PACKS, formatPrice, perAudit } from "@/lib/pricing";

/* Bundle card: segmented control for the pack size, price and buy button. */
export function PackPicker() {
  const [selected, setSelected] = useState(PACKS[0].id);
  const pack = PACKS.find((p) => p.id === selected) ?? PACKS[0];

  return (
    <>
      <div
        role="group"
        aria-label="Credit pack size"
        className="grid grid-cols-2 gap-1 rounded-sm border border-line bg-wash p-1"
      >
        {PACKS.map((p) => {
          const active = p.id === selected;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(p.id)}
              className={`h-10 rounded-sm text-14 transition-colors duration-150 ease-out ${
                active
                  ? "border border-line bg-paper font-semibold text-ink"
                  : "text-muted hover:text-ink"
              }`}
            >
              {p.audits} audits
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-1" aria-live="polite">
        <p className="font-mono text-44 font-semibold tabular-nums">
          {formatPrice(pack.priceCents)}
        </p>
        <p className="text-14 text-muted">
          one-time,{" "}
          <span className="font-mono tabular-nums">{perAudit(pack)}</span> per
          audit
        </p>
      </div>

      <p className="text-16 text-muted">For occasional audits. No subscription.</p>

      <Link
        href={`/signin?plan=${pack.id}`}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-sm border border-ink text-16 font-semibold text-ink transition-colors duration-150 ease-out hover:bg-ink hover:text-paper"
      >
        Buy {pack.audits} credits
      </Link>
    </>
  );
}
