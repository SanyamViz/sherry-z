export function DietDot({ veg }: { veg: boolean }) {
  return (
    <span
      className={`inline-block size-2.5 shrink-0 rounded-full ${veg ? 'bg-[var(--ok)]' : 'bg-[var(--danger)]'}`}
      aria-hidden
    />
  )
}
