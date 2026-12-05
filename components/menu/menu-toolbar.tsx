'use client'

export function MenuToolbar({ query, onQuery }: { query: string; onQuery: (query: string) => void }) {
  return (
    <div className="px-4 pt-3">
      <label className="block">
        <span className="sr-only">Search the menu</span>
        <input
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Search the menu"
          className="h-11 w-full rounded-full border border-[#eadccb] bg-white px-4 text-sm text-[#3f2a22] outline-none placeholder:text-[#b39b8b] focus:border-[#c46a45]"
        />
      </label>
    </div>
  )
}
