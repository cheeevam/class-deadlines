import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  /** Optional sticky footer (e.g. Cancel / Save buttons) that stays visible above the keyboard. */
  footer?: ReactNode
}

// iOS-safe body scroll lock, reference counted so overlapping modals don't unlock early.
let lockCount = 0
let savedScrollY = 0
let savedBodyStyle: Partial<CSSStyleDeclaration> = {}

function lockBodyScroll() {
  if (lockCount === 0) {
    savedScrollY = window.scrollY
    const s = document.body.style
    savedBodyStyle = {
      position: s.position,
      top: s.top,
      left: s.left,
      right: s.right,
      width: s.width,
      overflow: s.overflow,
    }
    s.position = 'fixed'
    s.top = '-' + savedScrollY + 'px'
    s.left = '0'
    s.right = '0'
    s.width = '100%'
    s.overflow = 'hidden'
  }
  lockCount++
}

function unlockBodyScroll() {
  lockCount = Math.max(0, lockCount - 1)
  if (lockCount === 0) {
    const s = document.body.style
    s.position = savedBodyStyle.position ?? ''
    s.top = savedBodyStyle.top ?? ''
    s.left = savedBodyStyle.left ?? ''
    s.right = savedBodyStyle.right ?? ''
    s.width = savedBodyStyle.width ?? ''
    s.overflow = savedBodyStyle.overflow ?? ''
    window.scrollTo(0, savedScrollY)
  }
}

export default function Modal({ title, onClose, children, footer }: Props) {
  const overlayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    lockBodyScroll()
    return () => {
      document.removeEventListener('keydown', onKey)
      unlockBodyScroll()
    }
  }, [onClose])

  // Keep the overlay sized to the *visible* viewport so the sheet (and its footer)
  // stays above the on-screen keyboard on iOS instead of being hidden behind it.
  useEffect(() => {
    const vv = window.visualViewport
    const el = overlayRef.current
    if (!vv || !el) return
    const update = () => {
      el.style.height = vv.height + 'px'
      el.style.top = vv.offsetTop + 'px'
    }
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])

  return (
    <div
      ref={overlayRef}
      className="fixed inset-x-0 top-0 z-50 flex h-[100dvh] items-end justify-center overflow-hidden overscroll-none bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex h-full max-h-full w-full max-w-lg flex-col overflow-hidden bg-white shadow-xl sm:h-auto sm:max-h-[90dvh] sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-5 pb-4 pt-[calc(1rem+env(safe-area-inset-top))] sm:pt-4">
          <h2 className="text-lg font-bold tracking-tight">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div
          className={
            'modal-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain px-5 pt-4 ' +
            (footer ? 'pb-6' : 'pb-[calc(1.5rem+env(safe-area-inset-bottom))]')
          }
        >
          {children}
        </div>

        {footer && (
          <div className="shrink-0 border-t border-slate-100 bg-white px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
