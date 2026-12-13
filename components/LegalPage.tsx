import { Suspense, type ReactNode } from "react";
import { SessionSiteHeader } from "@/components/SessionSiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

// Shell and text styles for /terms and /privacy.

export function LegalPage({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <Suspense fallback={<SiteHeader />}>
        <SessionSiteHeader />
      </Suspense>
      <main className="flex-1">
        <article className="mx-auto flex max-w-[760px] flex-col gap-8 px-5 py-10 md:px-6 md:py-16">
          <header className="flex flex-col gap-3 border-b border-line pb-6">
            <h1 className="text-28 font-bold tracking-[-0.01em] md:text-44 md:tracking-[-0.02em] text-ink">{title}</h1>
            <p className="text-14 text-muted">Last updated {updated}</p>
            <div className="text-16 text-ink [&>p+p]:mt-3">{intro}</div>
          </header>
          {children}
        </article>
      </main>
      <SiteFooter className="pb-6 md:pb-0" />
    </>
  );
}

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-3 text-16 text-ink [&_a]:font-semibold [&_a]:text-accent-deep [&_a:hover]:underline [&_li]:pl-1 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5"
    >
      <h2 id={id} className="text-20 font-bold text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}
