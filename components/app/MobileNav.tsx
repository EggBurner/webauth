"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { signOutAction } from "@/app/(app)/actions";
import { Logo } from "@/components/Logo";
import { APP_NAV, isActive } from "@/components/app/AppNav";
import { UserIdentity } from "@/components/app/UserIdentity";

// Full-screen menu for phones and tablets, the same pattern as SiteHeader.
export function MobileNav({
  pro = false,
  user,
}: {
  pro?: boolean;
  user?: { name: string | null; email: string };
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  // Lock scroll, close on Escape, return focus on close.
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

  const row = "flex min-h-12 items-center justify-between border-b border-line text-20";

  return (
    <>
      <button
        ref={openButton}
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={open}
        aria-controls="app-menu"
        onClick={() => setOpen(true)}
        className="inline-flex size-11 items-center justify-center rounded-sm text-ink hover:bg-wash lg:hidden"
      >
        <Menu className="size-6" aria-hidden="true" />
      </button>

      {open && (
        <div
          id="app-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-paper px-5 pb-5 lg:hidden"
        >
          <div>
            <div className="-mx-5 mb-6 flex h-14 items-center justify-between border-b border-line px-5">
              <Logo height={24} />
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
            <nav aria-label="App" className="flex flex-col">
              {[...APP_NAV, { label: "Settings", href: "/settings" }].map((item) => {
                const active = isActive(pathname, item.href);
                const locked = "proOnly" in item && item.proOnly && !pro;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`${row} ${active ? "font-semibold text-ink" : "text-muted"}`}
                  >
                    {item.label}
                    {locked && <Lock className="size-4" strokeWidth={2} aria-label="Pro feature" />}
                  </Link>
                );
              })}
              <form action={signOutAction}>
                <button type="submit" className={`${row} w-full border-b-0 text-muted`}>
                  Sign out
                </button>
              </form>
            </nav>
          </div>
          {user && (
            <div className="border-t border-line pt-4">
              <UserIdentity name={user.name} email={user.email} />
            </div>
          )}
        </div>
      )}
    </>
  );
}
