"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";

const links = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Sample report", href: "/#report-showcase" },
  { label: "White-label", href: "/#white-label" },
  { label: "Pricing", href: "/pricing" },
];

const ctaClass =
  "inline-flex items-center justify-center rounded-sm bg-accent font-semibold text-accent-ink transition-colors duration-150 ease-out hover:bg-accent-deep hover:text-accent-deep-ink";

// signedIn swaps "Log in" and the sign-up button for a link to the dashboard.
// Pages are prerendered signed out; see SessionSiteHeader for the signed-in check.
export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  // Full-screen menu: lock scroll, close on Escape, return focus on close.
  useEffect(() => {
    if (!open) return;
    const button = openButton.current;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      button?.focus();
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-[60px] max-w-[1200px] items-center justify-between gap-6 px-5 md:h-[72px] md:px-6">
        <Link href="/" aria-label="WebAuth home" className="rounded-sm">
          <Logo height={26} priority />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-sm text-14 text-muted transition-colors duration-150 ease-out hover:text-ink"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-6 md:flex">
          {signedIn ? (
            <Link href="/dashboard" className={`${ctaClass} h-11 px-4 text-14`}>
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/signin"
                className="rounded-sm text-14 font-semibold text-ink transition-colors duration-150 ease-out hover:text-accent-deep"
              >
                Log in
              </Link>
              <Link href="/signup" className={`${ctaClass} h-11 px-4 text-14`}>
                Audit a site free
              </Link>
            </>
          )}
        </div>

        <button
          ref={openButton}
          type="button"
          aria-label="Open navigation menu"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(true)}
          className="inline-flex size-11 items-center justify-center rounded-sm text-ink hover:bg-wash md:hidden"
        >
          <Menu className="size-6" aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-paper px-5 pb-5 md:hidden"
        >
          <div>
            <div className="-mx-5 mb-6 flex h-[60px] items-center justify-between border-b border-line px-5">
              <Logo height={26} />
              <button
                ref={closeButton}
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setOpen(false)}
                className="inline-flex size-11 items-center justify-center rounded-sm text-ink hover:bg-wash"
              >
                <X className="size-6" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile" className="flex flex-col">
              {(signedIn ? links : [...links, { label: "Log in", href: "/signin" }]).map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center border-b border-line text-20 text-ink last:border-b-0"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
          <Link
            href={signedIn ? "/dashboard" : "/signup"}
            onClick={() => setOpen(false)}
            className={`${ctaClass} min-h-12 w-full text-16`}
          >
            {signedIn ? "Go to dashboard" : "Audit a site free"}
          </Link>
        </div>
      )}
    </header>
  );
}
