"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, FileText, LayoutDashboard, Lock, Palette, type LucideIcon } from "lucide-react";

type Item = { label: string; href: string; icon: LucideIcon; proOnly?: boolean };

export const APP_NAV: Item[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Audits", href: "/audits", icon: FileText },
  { label: "Billing", href: "/billing", icon: CreditCard },
  { label: "Branding", href: "/branding", icon: Palette, proOnly: true },
];

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

// Sidebar navigation on desktop. `pro` hides the lock on Pro-only items;
// it is false until the account has loaded.
export function AppNav({ pro = false }: { pro?: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="App" className="flex flex-col gap-1">
      {APP_NAV.map(({ label, href, icon: Icon, proOnly }) => {
        const active = isActive(pathname, href);
        const locked = proOnly && !pro;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            title={locked ? `${label} is on Pro` : undefined}
            className={`flex h-11 items-center justify-between gap-2 rounded-sm border px-3 text-14 transition-colors duration-150 ease-out ${
              active
                ? "border-line bg-paper font-semibold text-ink"
                : "border-transparent text-muted hover:bg-paper/60 hover:text-ink"
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon
                className={`size-4 shrink-0 ${active ? "text-accent-deep" : ""}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              {label}
            </span>
            {locked && (
              <Lock className="size-3.5 shrink-0" strokeWidth={2} aria-label="Pro feature" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

