import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useScrollLock } from './useScrollLock'
import { CloseIcon } from './icons.tsx'

const FOCUSABLE = 'button:not([disabled]), textarea, input, select, [href], [tabindex]:not([tabindex="-1"])'

/** A small sheet over the current screen: bottom sheet on phone, centred on wider screens. Closing returns focus to what opened it. */
export default function Sheet({ title, onClose, returnFocus, children, wide, action, active = true, stickyHeader = false, footer, floating = false, className = '', titleAccessory, accessoryAboveTitle = false, hideHeader = false }: { accessoryAboveTitle?: boolean; hideHeader?: boolean; titleAccessory?: ReactNode; className?:string; floating?:boolean; title: string; onClose(): void; returnFocus: HTMLElement | null; children: ReactNode; active?: boolean; stickyHeader?: boolean; wide?: boolean; action?: ReactNode; footer?: ReactNode }) {
  useScrollLock(active)
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const [closing, setClosing] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closingRef = useRef(false)
  const animated = className.split(' ').some(name => ['composer-sheet','challenge-sheet','thanks-sheet'].includes(name))
  const close = () => {
    if (!animated || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onClose(); return }
    if (closingRef.current) return
    closingRef.current = true; setClosing(true)
    closeTimer.current = setTimeout(onClose, 200)
  }
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current) }, [])
  const lastFocus = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!active) return
    const node = panel.current
    const topDialog = () => [...document.querySelectorAll<HTMLElement>('[role=dialog]')].filter(el=>el.getClientRects().length).at(-1)
    if (node && topDialog() === node) (lastFocus.current?.isConnected ? lastFocus.current : node?.querySelector<HTMLElement>('[data-initial-focus], textarea, input') ?? node)?.focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => {
      if (topDialog() !== node) return
      if (event.key === 'Escape') { event.stopImmediatePropagation(); close(); return }
      if (event.key !== 'Tab' || !node) return
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(item => item.tabIndex >= 0 && item.getClientRects().length > 0)
      if (items.length === 0) { event.preventDefault(); node.focus(); return }
      const first = items[0], last = items[items.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === node)) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { if (node?.contains(document.activeElement)) lastFocus.current = document.activeElement as HTMLElement; document.removeEventListener('keydown', onKey); if (returnFocus?.isConnected && returnFocus.getClientRects().length) returnFocus.focus({ preventScroll: true }) }
  // Hidden detail sheets keep their content and scroll, but release keyboard control.
  // eslint-disable-next-line
  }, [active, floating])
  const layer = <div hidden={!active} inert={!active} className={`sheet-layer fixed inset-0 z-50 ${animated?'animated-sheet':''} ${closing?'sheet-closing':''}`}>
    <button type="button" tabIndex={-1} aria-label="Close" onClick={close} className="absolute inset-0 cursor-default sheet-backdrop bg-scrim/45" />
    <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={hideHeader ? undefined : titleId} aria-label={hideHeader ? title : undefined} tabIndex={-1}
      className={`${className} ${floating?'reward-modal':''} sheet-panel absolute inset-x-0 bottom-0 max-h-[90dvh] flex flex-col overflow-hidden border-t-2 border-ink bg-card p-4 outline-none sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto ${wide ? 'sm:w-[580px]' : 'sm:w-[440px]'} sm:-translate-x-1/2 sm:-translate-y-1/2 sm:border-2 sm:shadow-[6px_6px_0_var(--color-shadow)]`}>
      {!floating && <div aria-hidden="true" className="sheet-handle"/>}
      {!hideHeader && (action
        // With an action (the composer's Post), the close key moves left and the action stays top right, in view while the sheet scrolls.
        ? <div className="sheet-header flex shrink-0 items-center gap-3 bg-card">
          <button type="button" aria-label="Close" onClick={close} className="key close-button !size-9 !min-w-0"><CloseIcon size={16} /></button>
          <h2 id={titleId} className="text-2xl">{accessoryAboveTitle && titleAccessory}{title.endsWith('.')?<>{title.slice(0,-1)}<span className="sheet-title-stop">.</span></>:title}{!accessoryAboveTitle && titleAccessory}</h2>
          <div className="ml-auto">{action}</div>
        </div>
        : <div className={`sheet-header shrink-0 flex items-center justify-between gap-3 bg-card ${stickyHeader ? 'sticky top-0' : ''}`}>
          <h2 id={titleId} className="text-2xl">{accessoryAboveTitle && titleAccessory}{title.endsWith('.')?<>{title.slice(0,-1)}<span className="sheet-title-stop">.</span></>:title}{!accessoryAboveTitle && titleAccessory}</h2>
          <button type="button" aria-label="Close" onClick={close} className="key close-button !size-9 !min-w-0"><CloseIcon size={16} /></button>
        </div>)}
      {footer ? <><div className="sheet-body min-h-0 flex-1 overflow-y-auto">{children}</div><div className="sheet-footer relative z-20 -mx-4 -mb-4 shrink-0 border-t border-line bg-card px-4 py-3">{footer}</div></> : <div className="sheet-body min-h-0 overflow-y-auto">{children}</div>}
    </div>
  </div>
  // A transformed full page otherwise becomes the containing block for its own fixed sheets.
  const shell = className.split(' ').includes('release-sheet') && returnFocus?.closest('.app-shell')
  return shell ? createPortal(layer,shell) : layer
}
