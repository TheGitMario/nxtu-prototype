import { useLayoutEffect, useRef } from 'react'

/** Keep notices inside the app frame and above both its navigation and the visual keyboard. */
export default function Toast({ message, action }: { message: string; action?: { label: string; onClick(): void } }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    const node = ref.current, frame = node?.closest<HTMLElement>('.app-shell')
    if (!node || !frame) return
    const place = () => {
      const r = frame.getBoundingClientRect(), viewport = window.visualViewport
      const keyboard = viewport ? Math.max(0, r.bottom - viewport.offsetTop - viewport.height) : 0
      const bar = frame.querySelector<HTMLElement>('.mobile-bottom-nav')
      const barTop = bar?.getClientRects().length ? Math.max(0, r.bottom - bar.getBoundingClientRect().top) : 0
      node.style.bottom = `${Math.max(keyboard, barTop, (()=>{const key=frame.querySelector<HTMLElement>('.mobile-compose-float');return key?.getClientRects().length?r.bottom-key.getBoundingClientRect().top:0})(), (()=>{const buy=frame.querySelector<HTMLElement>('.vault-buybar');return buy?.getClientRects().length&&getComputedStyle(buy).display!=='none'?r.bottom-buy.getBoundingClientRect().top:0})()) + 16}px`
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(frame)
    const tracking=new MutationObserver(place)
    tracking.observe(frame,{attributes:true,attributeFilter:['style']})
    const content=new MutationObserver(place)
    content.observe(frame,{childList:true,subtree:true})
    window.addEventListener('resize', place)
    window.visualViewport?.addEventListener('resize', place)
    window.visualViewport?.addEventListener('scroll', place)
    return () => { observer.disconnect(); tracking.disconnect(); content.disconnect(); window.removeEventListener('resize', place); window.visualViewport?.removeEventListener('resize', place); window.visualViewport?.removeEventListener('scroll', place) }
  }, [])
  if (action) return <p ref={ref} role="status" className="app-toast has-action"><span>{message}</span><button type="button" onClick={action.onClick}>{action.label}</button></p>
  return <p ref={ref} role="status" className="app-toast">{message}</p>
}
