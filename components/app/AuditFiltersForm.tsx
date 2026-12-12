"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { Search } from "lucide-react";
import {
  SCORE_FILTERS,
  SORTS,
  TIME_RANGES,
  auditsHref,
  type AuditFilters,
  type ScoreFilter,
  type Sort,
  type TimeRange,
} from "@/lib/audit-filters";

// Search, filters and sort for /audits. Everything lives in the URL.
// With JS: selects apply on change and the URL leaves out defaults.
// Without JS: it's a plain GET form with an Apply button.
// Any change goes back to page 1, since the page count changes.
export function AuditFiltersForm({ filters }: { filters: AuditFilters }) {
  const router = useRouter();
  const active = Boolean(filters.query || filters.range || filters.score || filters.sort);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (name: string) => String(data.get(name) ?? "");
    router.push(
      auditsHref({
        query: get("q").trim(),
        range: get("range") as TimeRange,
        score: get("score") as ScoreFilter,
        sort: get("sort") as Sort,
      }),
    );
  }

  const submit = (event: { currentTarget: HTMLSelectElement }) => event.currentTarget.form?.requestSubmit();

  return (
    // key: pages stay alive in <Activity>, so after back/forward the fields
    // must be rebuilt from the URL rather than keep what was last typed.
    <form
      key={auditsHref(filters)}
      role="search"
      action="/audits"
      onSubmit={onSubmit}
      className="flex flex-col gap-3 lg:flex-row lg:items-center"
    >
      <div className="relative w-full lg:max-w-[280px]">
        <label htmlFor="audits-q" className="sr-only">
          Search by domain
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          strokeWidth={2}
          aria-hidden="true"
        />
        <input
          id="audits-q"
          name="q"
          type="search"
          defaultValue={filters.query}
          placeholder="Search by domain"
          spellCheck={false}
          autoComplete="off"
          className={`${control} w-full pr-3 pl-9 font-mono placeholder:font-sans`}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:flex-1 lg:items-center">
        <Select label="Date" name="range" value={filters.range} options={TIME_RANGES} onChange={submit} />
        <Select label="Score" name="score" value={filters.score} options={SCORE_FILTERS} onChange={submit} />
        <Select label="Sort" name="sort" value={filters.sort} options={SORTS} onChange={submit} />

        <noscript>
          <button type="submit" className={`${control} px-4 font-semibold`}>
            Apply
          </button>
        </noscript>
        {active && (
          <Link
            href="/audits"
            className="rounded-sm text-14 font-semibold whitespace-nowrap text-accent-deep hover:underline lg:ml-auto"
          >
            Clear filters
          </Link>
        )}
      </div>
    </form>
  );
}

const control =
  "h-11 rounded-sm border border-line bg-wash text-14 text-ink transition-colors duration-150 ease-out hover:border-muted focus:bg-paper focus-visible:border-accent-deep";

function Select({
  label,
  name,
  value,
  options,
  onChange,
}: {
  label: string;
  name: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (event: { currentTarget: HTMLSelectElement }) => void;
}) {
  const id = `audits-${name}`;
  return (
    <div className="flex min-w-0 flex-col gap-1 lg:flex-row lg:items-center lg:gap-2">
      <label htmlFor={id} className="text-14 text-muted">
        {label}
      </label>
      <select
        id={id}
        name={name}
        defaultValue={value}
        onChange={onChange}
        className={`${control} w-full min-w-0 px-3 lg:w-auto ${value ? "border-accent-deep font-semibold" : ""}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
