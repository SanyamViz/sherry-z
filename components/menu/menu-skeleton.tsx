export function MenuSkeleton() {
  return (
    <div className="px-4 py-3" aria-hidden>
      <div className="skeleton h-[46px] rounded-[14px]" />
      <div className="mt-3 flex gap-2">
        <div className="skeleton h-9 w-16 rounded-full" />
        <div className="skeleton h-9 w-20 rounded-full" />
        <div className="skeleton h-9 w-24 rounded-full" />
      </div>
      <div className="mt-4 flex gap-2">
        <div className="skeleton h-8 w-24 rounded-full" />
        <div className="skeleton h-8 w-20 rounded-full" />
        <div className="skeleton h-8 w-16 rounded-full" />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-2"
          >
            <div className="skeleton aspect-square w-full rounded-[14px]" />
            <div className="skeleton mt-2 h-4 w-3/4 rounded px-1" />
            <div className="skeleton mt-2 mb-1 h-4 w-1/3 rounded px-1" />
          </div>
        ))}
      </div>
      <p className="sr-only">Loading menu</p>
    </div>
  )
}