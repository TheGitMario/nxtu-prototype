import { useLayoutEffect, type RefObject } from 'react'
import { initialBarScroll, nextBarScroll } from '../services/mobileBarScroll'

type ElementRef = RefObject<HTMLElement | null>
const overlays = '[role="dialog"], [role="menu"], .date-popover, .mention-portal, .thanks-moment, .inline-banner-editor'
const editing = 'input, textarea, select, [contenteditable="true"]'

/** Owns only chrome visibility. Sheets remain in the app's untransformed overlay boundary. */
export function useMobileBars({ shell, scroller, header, bottom, space, pageKey }: {
  shell: ElementRef; scroller: ElementRef; header: ElementRef; bottom: ElementRef
  space: ElementRef; pageKey: string
}) {
  useLayoutEffect(() => {
    const root = shell.current, content = scroller.current, frame = root?.closest('.app-viewport')
    if (!root || !content || !frame) return
    let state = initialBarScroll(content.scrollTop), mobile = frame.clientWidth < 1024
    let heights = { top: 0, bottom: 0 }
    let pinned = false, intentUntil = 0, focusFrame = 0
    const position = () => Math.max(0, Math.min(content.scrollTop, content.scrollHeight - content.clientHeight))
    const publish = () => {
      const top = mobile ? state.top : 0, bottomOffset = mobile ? state.bottom : 0
      root.style.setProperty('--mobile-header-offset', `${top}px`)
      root.style.setProperty('--mobile-bottom-offset', `${bottomOffset}px`)
      root.dataset.mobileBars = !top && !bottomOffset ? 'shown' :
        top >= heights.top && bottomOffset >= heights.bottom ? 'hidden' : 'partial'
      for (const [element, offset, height] of [
        [header.current?.querySelector<HTMLElement>('.topbar-inner'), top, heights.top],
        [bottom.current?.querySelector<HTMLElement>('nav'), bottomOffset, heights.bottom],
      ] as const) {
        if (!element) continue
        const hidden = mobile && height > 0 && offset >= height
        element.inert = hidden
        if (hidden) element.setAttribute('aria-hidden', 'true')
        else element.removeAttribute('aria-hidden')
      }
    }
    const show = () => { state = initialBarScroll(position()); publish() }
    const locks = () => {
      const focus = document.activeElement
      return [...root.querySelectorAll<HTMLElement>(overlays)].some(el => el.getClientRects().length > 0) ||
        (focus instanceof HTMLElement && root.contains(focus) &&
          (focus.matches(editing) || !!header.current?.contains(focus) || !!bottom.current?.contains(focus)))
    }
    const sync = () => {
      const next = locks()
      if (next) show()
      else if (pinned) { state = initialBarScroll(position()); intentUntil = 0 }
      pinned = next
    }
    const measure = () => {
      const wasMobile = mobile
      mobile = frame.clientWidth < 1024
      for (const [name, element] of [['header', header.current], ['bottom', bottom.current], ['space', space.current]] as const) {
        root.style.setProperty(`--mobile-${name}-height`, `${element?.getBoundingClientRect().height ?? 0}px`)
      }
      heights = { top: header.current?.getBoundingClientRect().height ?? 0, bottom: bottom.current?.getBoundingClientRect().height ?? 0 }
      state = { ...state, top: Math.min(state.top, heights.top), bottom: Math.min(state.bottom, heights.bottom) }
      publish()
      if (wasMobile !== mobile || !mobile) show()
      sync()
    }
    const scroll = () => {
      const y = position()
      if (!mobile || pinned || y === 0) { show(); return }
      // Focus, navigation, anchors and scrollIntoView must not masquerade as a user swipe.
      if (performance.now() > intentUntil) { state = { ...state, y }; return }
      state = nextBarScroll(state, y, heights)
      publish()
    }
    const intent = () => {
      const previous = state, wasPinned = pinned
      const active = document.activeElement
      if(active instanceof HTMLElement && !active.matches(editing) &&
        (header.current?.contains(active) || bottom.current?.contains(active))) active.blur()
      sync()
      // Passive wheel listeners can run after the compositor has already moved the page.
      // Preserve the old y when this gesture releases a focused chrome control.
      if(wasPinned && !pinned) state = initialBarScroll(previous.y)
      intentUntil = performance.now() + 1200
    }
    const drag = (e: PointerEvent) => { if (e.buttons) intent() }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Tab' || e.key === 'Escape') { show(); return }
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key) &&
        !(e.target instanceof HTMLElement && e.target.matches(editing)) && root.contains(e.target as Node)) intent()
    }
    const focus = () => { cancelAnimationFrame(focusFrame); focusFrame = requestAnimationFrame(sync) }
    const observer = new ResizeObserver(measure)
    for (const node of [frame, header.current, bottom.current, space.current]) if (node) observer.observe(node)
    const mutations = new MutationObserver(() => { measure() })
    mutations.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] })
    content.addEventListener('scroll', scroll, { passive: true })
    content.addEventListener('wheel', intent, { passive: true })
    content.addEventListener('touchmove', intent, { passive: true })
    content.addEventListener('pointermove', drag, { passive: true })
    document.addEventListener('keydown', key, true)
    root.addEventListener('focusin', focus)
    root.addEventListener('focusout', focus)
    show(); measure()
    return () => {
      observer.disconnect(); mutations.disconnect(); cancelAnimationFrame(focusFrame)
      content.removeEventListener('scroll', scroll); content.removeEventListener('wheel', intent)
      content.removeEventListener('touchmove', intent); content.removeEventListener('pointermove', drag)
      document.removeEventListener('keydown', key, true); root.removeEventListener('focusin', focus); root.removeEventListener('focusout', focus)
      state = initialBarScroll(position()); publish()
    }
  }, [shell, scroller, header, bottom, space, pageKey])
}
