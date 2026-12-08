import Link from "next/link";
import { Logo } from "@/components/Logo";

const footerColumns = [
  {
    title: "Product",
    links: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "Sample report", href: "/#report-showcase" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];

export function SiteFooter({ className = "pb-24 md:pb-0" }: { className?: string }) {
  return (
    <footer className={`border-t border-line pt-10 md:pt-12 ${className}`}>
      <div className="mx-auto max-w-[1200px] px-5 md:px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 border-b border-line pb-8 md:grid-cols-12 md:gap-12 md:pb-12">
          <div className="col-span-2 flex flex-col gap-3 md:col-span-5">
            <Link
              href="/"
              aria-label="WebAuth home"
              className="self-start rounded-sm"
            >
              <Logo height={24} />
            </Link>
            <p className="max-w-[36ch] text-14 text-muted">
              Website audits and plain-English client reports in under a
              minute.
            </p>
          </div>
          {footerColumns.map((col) => (
            <nav
              key={col.title}
              aria-label={col.title}
              className="flex flex-col md:col-span-2 md:last:col-span-3"
            >
              <h2 className="text-14 font-semibold">{col.title}</h2>
              <ul className="mt-1">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="inline-flex min-h-9 items-center rounded-sm text-14 text-muted transition-colors duration-150 ease-out hover:text-ink"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="py-6 text-14 text-muted">
          © 2026 WebAuth. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
