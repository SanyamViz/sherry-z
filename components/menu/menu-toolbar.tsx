'use client'

export function MenuToolbar({ query, onQuery }: { query: string; onQuery: (query: string) => void }) {
  return (
    <div className="px-0 pt-3">
      <label className="block">
        <span className="sr-only">Search the menu</span>
        <div className="relative">
          <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input
            type="search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Search 156 dishes"
            className="h-[46px] w-full rounded-[14px] border border-[var(--line)] bg-[var(--card)] pl-10 pr-4 text-base text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:outline focus:outline-2 focus:outline-[var(--primary)]"
          />
        </div>
      </label>
    </div>
  )
}
