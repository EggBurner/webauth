function initials(name: string | null, email: string) {
  const source = name?.trim() || email.split("@")[0];
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

// Initials square, name and email: bottom of the sidebar and mobile menu.
export function UserIdentity({ name, email }: { name: string | null; email: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-sm border border-line bg-accent-soft text-14 font-semibold text-accent-soft-ink"
        aria-hidden="true"
      >
        {initials(name, email)}
      </span>
      <div className="min-w-0">
        {name && <div className="truncate text-14 font-semibold text-ink">{name}</div>}
        <div className="truncate text-14 text-muted">{email}</div>
      </div>
    </div>
  );
}
