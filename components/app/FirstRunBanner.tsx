"use client";

import { X } from "lucide-react";
import { useState } from "react";

// Shown until the first audit exists; closing it only hides it for this visit.
export function FirstRunBanner({ audits }: { audits: number }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;

  return (
    <div className="flex items-center justify-between gap-4 rounded-sm border border-line bg-accent-soft py-2 pr-2 pl-4 text-accent-soft-ink">
      <p className="text-14 font-semibold">
        You have {audits} {audits === 1 ? "audit" : "audits"}. Run your first one to see a full report.
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => setOpen(false)}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm transition-colors duration-150 ease-out hover:bg-paper/60"
      >
        <X className="size-4" strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
