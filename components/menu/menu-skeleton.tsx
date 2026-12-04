export function MenuSkeleton() {
  return (
    <div className="animate-pulse px-4 py-3" aria-hidden>
      <div className="h-11 rounded-full bg-[#eadccb]" />
      <div className="mt-3 flex gap-2">
        <div className="h-9 w-16 rounded-full bg-[#eadccb]" />
        <div className="h-9 w-20 rounded-full bg-[#eadccb]" />
        <div className="h-9 w-24 rounded-full bg-[#eadccb]" />
      </div>
      <div className="mt-4 flex gap-2">
        <div className="h-8 w-24 rounded-full bg-[#eadccb]" />
        <div className="h-8 w-20 rounded-full bg-[#eadccb]" />
        <div className="h-8 w-16 rounded-full bg-[#eadccb]" />
      </div>
      <div className="mt-5 space-y-3">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex gap-3 rounded-2xl border border-[#eadccb] bg-[#fffdfb] p-3"
          >
            <div className="size-24 rounded-2xl bg-[#eadccb]" />
            <div className="flex flex-1 flex-col gap-2 py-1">
              <div className="h-4 w-2/3 rounded bg-[#eadccb]" />
              <div className="h-3 w-1/2 rounded bg-[#f0e4d6]" />
              <div className="mt-auto h-8 w-16 rounded-full bg-[#eadccb]" />
            </div>
          </div>
        ))}
      </div>
      <p className="sr-only">Loading menu</p>
    </div>
  )
}
