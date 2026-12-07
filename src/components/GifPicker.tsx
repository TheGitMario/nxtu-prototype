import { publicAssetUrl } from '../services/publicAssetUrl'
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { gifProvider, type GifCategory, type GifItem } from '../services/gifProvider'
import { useReducedGifMotion } from './GifAttachment'
import { CloseIcon, SmileyIcon } from './icons'
import EmojiPicker from './EmojiPicker'
import { useScrollLock } from './useScrollLock'

type Filter = 'trending' | 'recent' | 'search'

function MediaPicker({ id, opener, host, customerId, onSelect, onEmoji, onClose }: {
  id: string; opener: RefObject<HTMLButtonElement | null>; host: HTMLElement; customerId: string
  onSelect?(item: GifItem): void; onEmoji(value: string): void; onClose(): void
}) {
  useScrollLock()
  const reduced = useReducedGifMotion()
  const keyboardTab = useRef(false)
  const [tab, setTab] = useState<'emoji' | 'gif'>('emoji')
  const panel = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const [term, setTerm] = useState('')
  const [filter, setFilter] = useState<Filter>('trending')
  const [categories, setCategories] = useState<GifCategory[]>([])
  const [category, setCategory] = useState('')
  const [items, setItems] = useState<GifItem[]>([])
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [retry, setRetry] = useState(0)
  const [active, setActive] = useState(0)
  const q = category || term.trim()
  const loadedRequest = useRef('')

  useLayoutEffect(() => {
    const node = panel.current
    const button = opener.current
    if (!node || !button) return
    const place = () => {
      const frame = host.getBoundingClientRect()
      const anchor = button.getBoundingClientRect()
      const width = Math.min(360, frame.width - 32)
      const below = frame.bottom - anchor.bottom - 18
      const above = anchor.top - frame.top - 18
      const useBelow = below >= 360 || below >= above
      node.style.setProperty('--gif-left', `${Math.max(16, Math.min(anchor.left - frame.left, frame.width - width - 16))}px`)
      node.style.setProperty('--gif-offset', `${useBelow ? anchor.bottom - frame.top + 10 : frame.bottom - anchor.top + 10}px`)
      node.style.setProperty('--gif-height', `${Math.min(459, useBelow ? below : above)}px`)
      node.dataset.side = useBelow ? 'below' : 'above'
      const viewport = window.visualViewport
      const bottom = viewport ? viewport.offsetTop + viewport.height : frame.bottom
      node.style.setProperty('--gif-keyboard', `${Math.max(0, frame.bottom - bottom)}px`)
    }
    place()
    node.querySelector<HTMLInputElement>('input[type=search]')?.focus({ preventScroll: true })
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    host.addEventListener('animationend', place, true)
    window.visualViewport?.addEventListener('resize', place)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
      host.removeEventListener('animationend', place, true)
      window.visualViewport?.removeEventListener('resize', place)
      if (button.isConnected) button.focus({ preventScroll: true })
    }
  }, [host, opener])

  useLayoutEffect(() => {
    // Keyboard tab changes keep focus on the tab; pointer changes focus its search.
    if (document.activeElement?.closest('.media-tabs') && keyboardTab.current) { keyboardTab.current = false; return }
    const input = tab === 'gif' ? search.current : panel.current?.querySelector<HTMLInputElement>('.media-emoji-panel input[type=search]')
    input?.focus({ preventScroll: true })
  }, [tab])

  useEffect(() => {
    if (tab !== 'gif') return
    const controller = new AbortController()
    void gifProvider.categories({ customerId, signal: controller.signal }).then(value => {
      if (!controller.signal.aborted) setCategories(value)
    }).catch(() => { /* Trending and search are still available. */ })
    return () => controller.abort()
  }, [customerId, tab])

  useEffect(() => {
    if (tab !== 'gif') return
    const controller = new AbortController()
    const request = JSON.stringify([customerId, filter, q, page, retry])
    if (loadedRequest.current === request) return
    const options = { customerId, page, signal: controller.signal }
    const timer = window.setTimeout(async () => {
      try {
        const result = filter === 'recent' ? await gifProvider.recent(options)
          : filter === 'search' && q ? await gifProvider.search(q, options)
          : await gifProvider.trending(options)
        if (controller.signal.aborted) return
        loadedRequest.current = request
        setItems(previous => page === 1 ? result.items : [...previous, ...result.items])
        setHasNext(result.hasNext)
        setStatus('ready')
      } catch {
        if (!controller.signal.aborted) setStatus('error')
      }
    }, filter === 'search' && !category && page === 1 ? 240 : 0)
    return () => { controller.abort(); window.clearTimeout(timer) }
  }, [category, customerId, filter, page, q, retry, tab])

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !opener.current?.contains(event.target)) onClose()
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [onClose, opener])

  const changeFilter = (next: Filter, nextCategory = '', nextTerm = '') => {
    if (next === filter && nextCategory === category && nextTerm.trim() === term.trim() && page === 1) {
      setTerm(nextTerm)
      return
    }
    loadedRequest.current = ''
    setItems([])
    setActive(0)
    setPage(1)
    setHasNext(false)
    setStatus('loading')
    setFilter(next)
    setCategory(nextCategory)
    setTerm(nextTerm)
  }

  const navigate = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); return }
    if (event.key === 'Tab') {
      const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]),input')].filter(control => control.tabIndex >= 0 && control.getClientRects().length > 0)
      const next = event.shiftKey ? controls.at(-1) : controls[0]
      if (document.activeElement === (event.shiftKey ? controls[0] : controls.at(-1))) {
        event.preventDefault()
        next?.focus()
      }
      return
    }
    const tiles = [...(results.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])]
    const index = tiles.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'Enter' && index >= 0) {
      event.preventDefault()
      onSelect?.(items[index])
      return
    }
    if (!tiles.length || (index < 0 && !(event.target === search.current && event.key === 'ArrowDown'))) return
    const columns = getComputedStyle(results.current!).gridTemplateColumns.split(' ').length
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }
    if (!(event.key in offsets)) return
    event.preventDefault()
    const next = index < 0 ? 0 : Math.min(tiles.length - 1, Math.max(0, index + offsets[event.key]))
    if (index === 0 && event.key === 'ArrowUp') { search.current?.focus(); return }
    tiles[next].focus()
  }

  return createPortal(
    <div className="gif-layer" onClick={event => event.stopPropagation()}>
      <div className="gif-scrim" aria-hidden="true" />
      <section ref={panel} id={id} role="dialog" aria-modal="true" aria-label="Choose emoji or GIF" className="gif-picker media-picker" onKeyDown={navigate}>
        <div className="media-picker-header">
          <div role="tablist" aria-label="Media type" className="media-tabs" onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
            event.preventDefault(); event.stopPropagation()
            const next = event.key === 'Home' ? 'emoji' : event.key === 'End' ? (onSelect ? 'gif' : 'emoji') : tab === 'emoji' && onSelect ? 'gif' : 'emoji'
            keyboardTab.current = next !== tab
            setTab(next)
            event.currentTarget.querySelector<HTMLButtonElement>(`[data-media-tab="${next}"]`)?.focus()
          }}>
            {(['emoji', ...(onSelect ? ['gif'] as const : [])] as const).map(value => <button key={value} type="button" role="tab" id={`${id}-${value}`} data-media-tab={value}
              aria-selected={tab === value} aria-controls={`${id}-panel-${value}`} tabIndex={tab === value ? 0 : -1}
              className="motion-chip" onClick={() => { keyboardTab.current = false; setTab(value) }}>{value === 'emoji' ? 'Emoji' : 'GIF'}</button>)}
          </div>
          <button type="button" className="gif-key tactile-white" aria-label="Close emoji and GIF picker" onClick={onClose}><CloseIcon size={16}/></button>
        </div>
        <div role="tabpanel" id={`${id}-panel-emoji`} aria-labelledby={`${id}-emoji`} hidden={tab !== 'emoji'} className="media-emoji-panel">
          <EmojiPicker actionLabel="Insert" onChoose={onEmoji}/>
        </div>
        {onSelect && <div role="tabpanel" id={`${id}-panel-gif`} aria-labelledby={`${id}-gif`} hidden={tab !== 'gif'} className="media-gif-panel">
        <div className="gif-picker-header">
          <input ref={search} type="search" aria-label="Search KLIPY" placeholder="Search KLIPY" value={term}
            onChange={event => changeFilter(event.target.value.trim() ? 'search' : 'trending', '', event.target.value)} />
        </div>
        <div className="gif-categories" aria-label="GIF categories">
          <button type="button" aria-pressed={filter === 'trending'} onClick={() => changeFilter('trending')}>Trending</button>
          <button type="button" aria-pressed={filter === 'recent'} onClick={() => changeFilter('recent')}>Recent</button>
          {categories.map((entry, index) => <button key={`${entry.query}-${index}`} type="button" aria-pressed={category === entry.query} onClick={() => changeFilter('search', entry.query)}>{entry.label}</button>)}
        </div>
        <div className="gif-results-scroll">
          <div ref={results} className="gif-results" aria-label="GIF results">
            {items.map((item, index) => <button type="button" key={`${item.id}-${index}`} tabIndex={index === active ? 0 : -1} aria-label={item.title}
              onFocus={() => setActive(index)} onClick={() => onSelect?.(item)} style={{ aspectRatio: `${item.width} / ${item.height}` }}>
              <img alt="" src={publicAssetUrl(reduced ? item.stillUrl : item.previewUrl)} width={item.width} height={item.height} loading="lazy" />
            </button>)}
          </div>
          {status === 'loading' && <p role="status">Loading GIFs…</p>}
          {status === 'ready' && items.length === 0 && <p role="status">{filter === 'recent' ? 'GIFs you send will show up here.' : 'No GIFs found.'}</p>}
          {status === 'error' && <p role="status">Couldn’t load GIFs. <button type="button" onClick={() => { setStatus('loading'); setRetry(value => value + 1) }}>Try again</button></p>}
          {hasNext && status !== 'error' && <button className="gif-more" type="button" aria-disabled={status === 'loading'} onClick={() => {
            if (status === 'loading') return
            setStatus('loading'); setPage(value => value + 1)
          }}>Load more GIFs</button>}
        </div>
        <footer>Powered by KLIPY</footer>
        </div>}
      </section>
    </div>, host,
  )
}

/** One smiley key owns both media tabs and all dismissal/focus behavior. */
export function MediaPickerTrigger({ customerId, onEmoji, onSelect, onOpen }: { customerId: string; onEmoji(value: string): void; onSelect?(item: GifItem): void; onOpen?(): void }) {
  const id = useId()
  const opener = useRef<HTMLButtonElement>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)

  return <>
    <button ref={opener} type="button" className="media-trigger composer-emoji-key gif-key tactile-white" aria-label="Add an emoji" aria-haspopup="dialog" aria-expanded={Boolean(host)}
      aria-controls={host ? id : undefined} onClick={() => {
        if (host) { setHost(null); return }
        onOpen?.()
        setHost(opener.current?.closest<HTMLElement>('.app-shell') ?? document.body)
      }}><SmileyIcon size={18}/></button>
    {host && <MediaPicker id={id} host={host} opener={opener} customerId={customerId}
      onClose={() => setHost(null)} onEmoji={value => { onEmoji(value); setHost(null) }}
      onSelect={onSelect ? item => { onSelect(item); setHost(null) } : undefined} />}
  </>
}
