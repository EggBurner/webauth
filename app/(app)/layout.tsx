import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LogOut, Settings } from "lucide-react";
import { signOutAction } from "@/app/(app)/actions";
import { Logo } from "@/components/Logo";
import { AppNav } from "@/components/app/AppNav";
import { MobileNav } from "@/components/app/MobileNav";
import { UserIdentity } from "@/components/app/UserIdentity";
import { getAccount } from "@/lib/dashboard";
import { PRO } from "@/lib/pricing";

// Shell for signed-in pages: fixed sidebar on desktop, a top bar with the
// audit balance, and a full-screen menu on smaller screens. The frame is
// static; the parts that read the account stream in behind Suspense.

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col justify-between border-r border-line bg-wash p-4 lg:flex">
        <div className="flex flex-col gap-6">
          <Link href="/dashboard" aria-label="WebAuth dashboard" className="self-start rounded-sm px-2 pt-2">
            <Logo height={24} priority />
          </Link>
          <Suspense fallback={<AppNav />}>
            <SidebarNav />
          </Suspense>
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <div className="min-h-11 px-2 py-1">
            <Suspense fallback={null}>
              <SidebarUser />
            </Suspense>
          </div>
          <div className="flex items-center gap-1">
            <Link href="/settings" className={footerLink}>
              <Settings className="size-4" strokeWidth={2} aria-hidden="true" />
              Settings
            </Link>
            <form action={signOutAction} className="flex-1">
              <button type="submit" className={`${footerLink} w-full`}>
                <LogOut className="size-4" strokeWidth={2} aria-hidden="true" />
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:ml-60">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-paper px-5 lg:h-16 lg:justify-end lg:px-8">
          <Link href="/dashboard" aria-label="WebAuth dashboard" className="rounded-sm lg:hidden">
            <Logo height={22} priority />
          </Link>
          <div className="flex items-center gap-2 lg:gap-3">
            <Suspense fallback={<MobileNav />}>
              <AccountStatus />
            </Suspense>
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}

const footerLink =
  "inline-flex h-9 flex-1 items-center gap-1.5 rounded-sm px-2 text-14 text-muted transition-colors duration-150 ease-out hover:bg-paper/60 hover:text-ink";

async function SidebarNav() {
  const account = await getAccount();
  return <AppNav pro={account.pro} />;
}

async function SidebarUser() {
  const account = await getAccount();
  return <UserIdentity name={account.name} email={account.email} />;
}

// Top bar: what the user has left, the way to get more, and the phone menu.
async function AccountStatus() {
  const account = await getAccount();

  return (
    <>
      {account.pro ? (
        <span className="flex items-center gap-2 text-14 text-muted">
          <span className="rounded-sm bg-accent px-2 py-0.5 font-semibold text-accent-ink">Pro</span>
          <span className="hidden tabular-nums sm:inline">
            {account.auditsThisMonth} of {PRO.fairUseCap} audits this month
          </span>
        </span>
      ) : (
        <>
          <span
            className={`rounded-sm border border-line bg-wash px-2.5 py-1 font-mono text-14 font-semibold tabular-nums ${
              account.balance > 0 ? "text-ink" : "text-bad"
            }`}
          >
            {account.balance} {account.balance === 1 ? "audit" : "audits"}
            <span className="sr-only"> left</span>
          </span>
          {/* TODO (Stripe step): point at /billing once checkout exists. */}
          <Link
            href="/pricing"
            className="hidden h-10 items-center justify-center rounded-sm bg-accent px-4 text-14 font-semibold text-accent-ink transition-colors duration-150 ease-out hover:bg-accent-deep hover:text-accent-deep-ink sm:inline-flex"
          >
            Buy audits
          </Link>
        </>
      )}
      <MobileNav pro={account.pro} user={{ name: account.name, email: account.email }} />
    </>
  );
}
