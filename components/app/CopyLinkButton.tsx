"use client";

import { Check, Link2 } from "lucide-react";
import { useEffect, useState } from "react";

// Copies the public report URL. `label` shows text beside the icon (phone cards).
export function CopyLinkButton({ path, label = false }: { path: string; label?: boolean }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).toString());
      setCopied(true);
    } catch {
      // Clipboard blocked (permissions, insecure origin): open the link instead.
      window.open(path, "_blank", "noopener");
    }
  }

  const Icon = copied ? Check : Link2;
  const text = copied ? "Link copied" : "Copy share link";

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label ? undefined : text}
      title={label ? undefined : text}
      className={
        label
          ? "inline-flex min-h-9 items-center gap-1.5 rounded-sm text-14 text-muted transition-colors duration-150 ease-out hover:text-ink"
          : "inline-flex size-8 items-center justify-center rounded-sm border border-line bg-paper text-muted transition-colors duration-150 ease-out hover:bg-wash hover:text-ink"
      }
    >
      <Icon className={`size-4 ${copied ? "text-good" : ""}`} strokeWidth={2} aria-hidden="true" />
      {label && text}
      <span className="sr-only" aria-live="polite">
        {copied && !label ? "Link copied" : ""}
      </span>
    </button>
  );
}
