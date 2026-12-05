'use client'

import { useEffect, useRef } from 'react'

export function BottomSheet({
  title,
  onClose,
  children,
  footer,
  zIndex = 40,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  zIndex?: number
}) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  return (
    <div
      className="fixed inset-0 flex items-end justify-center bg-[rgba(27,36,51,0.45)]"
      style={{ zIndex }}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="sheet-up relative flex max-h-[min(92dvh,760px)] w-full max-w-lg flex-col rounded-t-3xl bg-[var(--card)] shadow-[0_-12px_40px_rgba(27,36,51,0.18)] outline-none"
      >
        <div className="flex justify-center px-4 pt-3">
          <div className="h-1.5 w-10 rounded-full bg-[var(--line)]" aria-hidden />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-full px-2 py-1 text-sm text-[var(--muted)]"
        >
          Close
        </button>
        <h2 className="px-4 pr-16 pb-3 text-lg font-semibold text-[var(--ink)]">{title}</h2>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          {children}
        </div>
        {footer ? (
          <div className="border-t border-[var(--line)] bg-[var(--card)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}
