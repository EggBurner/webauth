import { AlertCircle } from "lucide-react";

// Styles and small pieces shared by SignInForm and SignUpForm.

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const field =
  "h-12 w-full rounded-sm border border-line bg-paper px-4 text-16 text-ink placeholder:text-muted transition-colors duration-150 ease-out-soft hover:border-muted focus-visible:border-accent-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 aria-[invalid=true]:border-2 aria-[invalid=true]:border-bad disabled:bg-wash disabled:text-muted";

export const label = "text-14 font-semibold text-ink";

export const primaryButton =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-accent text-16 font-semibold text-accent-ink transition-colors duration-150 ease-out hover:bg-accent-deep hover:text-accent-deep-ink disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:bg-accent disabled:hover:text-accent-ink";

export const secondaryButton =
  "inline-flex h-12 w-full items-center justify-center gap-3 rounded-sm border border-line bg-paper px-4 text-16 font-semibold text-ink transition-colors duration-150 ease-out hover:bg-wash disabled:cursor-not-allowed disabled:text-muted";

export const textLink = "rounded-sm font-semibold text-accent-deep hover:underline";

export function GoogleIcon() {
  return (
    <svg className="size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
    </svg>
  );
}

export function Spinner() {
  return (
    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
    </svg>
  );
}

export function Divider() {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <div className="flex-1 border-t border-line" />
      <span className="text-14 text-muted">or</span>
      <div className="flex-1 border-t border-line" />
    </div>
  );
}

export function FormAlert({ children }: { children: string }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-sm border border-bad bg-wash p-3 text-14 font-semibold text-bad"
    >
      <AlertCircle className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
