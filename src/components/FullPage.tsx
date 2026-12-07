import { originalScrollAnchor } from './useScrollLock'
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'

interface ScrollOwner {
  page: HTMLElement
  anchor: string
  sourceTop: number
  previous?: ScrollOwner
}
const scrollOwners = new WeakMap<HTMLElement, ScrollOwner>()

export default function FullPage({ children, onBack, opener, sourceScroll, className = '' }: { sourceScroll?: number; children: ReactNode; onBack(): void; opener: HTMLElement | null; className?: string }) {
  const page = useRef<HTMLDivElement>(null)
  const back = useRef(onBack)
  useEffect(() => { back.current = onBack }, [onBack])

  useLayoutEffect(() => {
    const node = page.current
    const scroller = node?.closest<HTMLElement>('.app-scroll')
    if (!node || !scroller) return

    const current = scrollOwners.get(scroller)
    const samePage = current?.page === node
    const owner = {
      page: node,
      anchor: current?.anchor ?? originalScrollAnchor(scroller),
      sourceTop: sourceScroll ?? (samePage ? current.sourceTop : scroller.scrollTop),
      previous: samePage ? current.previous : current,
    }
    const screen = scroller.dataset.scrollScreen
    scrollOwners.set(scroller, owner)
    scroller.style.overflowAnchor = 'none'
    scroller.scrollTo({ top: 0, behavior: 'instant' })
    node.focus({ preventScroll: true })

    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && node.getClientRects().length &&
        ![...document.querySelectorAll('[role=dialog]')].some(dialog => dialog.getClientRects().length)) {
        event.stopImmediatePropagation()
        back.current()
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('keydown', key)
      // A replacement detail or Strict Mode re-setup owns the scroll position from its first frame.
      const ownsScroll = () => scrollOwners.get(scroller) === owner
      const restore = () => {
        if (scroller.dataset.scrollScreen === screen) scroller.scrollTo({ top: owner.sourceTop, behavior: 'instant' })
      }
      requestAnimationFrame(() => {
        if (!ownsScroll()) return
        restore()
        if (opener?.getClientRects().length) opener.focus({ preventScroll: true })
        requestAnimationFrame(() => {
          if (!ownsScroll()) return
          restore()
          if (owner.previous?.page.isConnected) scrollOwners.set(scroller, owner.previous)
          else {
            scrollOwners.delete(scroller)
            scroller.style.overflowAnchor = owner.anchor
          }
        })
      })
    }
  }, [opener, sourceScroll])

  return <div ref={page} tabIndex={-1} className={`full-page ${className}`}>{children}</div>
}
