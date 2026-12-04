export function DietDot({ veg }: { veg: boolean }) {
  return (
    <span
      className={`inline-block size-2.5 shrink-0 rounded-full ${veg ? 'bg-[#1f7a45]' : 'bg-[#d6453d]'}`}
      aria-hidden
    />
  )
}
