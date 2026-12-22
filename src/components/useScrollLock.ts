import { useLayoutEffect } from 'react'

const locks = new WeakMap<HTMLElement, { count: number; overflow: string; padding: string; anchor: string }>()
const pendingAnchors = new WeakMap<HTMLElement, string>()

/** Preserve ownership when a sheet hands off to another sheet or a full page. */
export const originalScrollAnchor = (scroller: HTMLElement) => locks.get(scroller)?.anchor ?? pendingAnchors.get(scroller) ?? scroller.style.overflowAnchor

/** Nested sheets share a lock. Preserve the scroller and its geometry instead of remounting it. */
export function useScrollLock(active = true) {
  useLayoutEffect(() => {
    if (!active) return
    const scroller = document.querySelector<HTMLElement>('.app-scroll')
    if (!scroller) return
    let lock = locks.get(scroller)
    if (!lock) {
      lock = { count: 0, overflow: scroller.style.overflowY, padding: scroller.style.paddingRight, anchor: originalScrollAnchor(scroller) }
      // A scroller that already reserves its scrollbar gutter keeps the same width when it stops scrolling, so it needs no padding.
      const reserved = getComputedStyle(scroller).scrollbarGutter.includes('stable')
      const gutter = reserved ? 0 : scroller.offsetWidth - scroller.clientWidth
      if (gutter > 0) scroller.style.paddingRight = `${parseFloat(getComputedStyle(scroller).paddingRight) + gutter}px`
      scroller.style.overflowAnchor = 'none'
      scroller.style.overflowY = 'hidden'
      locks.set(scroller, lock)
    }
    lock.count++
    return () => {
      if (--lock.count === 0) {
        scroller.style.overflowY = lock.overflow
        scroller.style.paddingRight = lock.padding
        pendingAnchors.set(scroller, lock.anchor)
        locks.delete(scroller)
        requestAnimationFrame(() => {
          if (locks.has(scroller)) return
          // A full page owns anchoring after a sheet-to-page handoff.
          const fullPage = [...scroller.querySelectorAll<HTMLElement>('.full-page')].some(page => page.getClientRects().length)
          if (!fullPage) {
            // Settle the desktop panel's width reflow while anchoring is still off.
            void scroller.scrollHeight
            scroller.style.overflowAnchor = lock.anchor
          }
          pendingAnchors.delete(scroller)
        })
      }
    }
  }, [active])
}
