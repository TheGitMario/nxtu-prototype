import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type InputHTMLAttributes, type ReactNode, type Ref, type SyntheticEvent } from 'react'
import { CoinIcon } from './icons'
import Sheet from './Sheet'
import { publicAssetUrl } from '../services/publicAssetUrl'
import { artUrl, featureFocal, featureTarget, FIT_LABELS, type VaultFeature, isPreorder, preorderCount, shelf, starterFor, VAULT_REVIEWS, type Storefront, type VaultGuide, type VaultPhoto, type VaultProduct, type VaultState, type VaultUserReview } from '../services/vault'
import type { Person, Post, SpaceOrder } from '../types'

export const coins = (n: number) => n.toLocaleString('en-US')
/** Vault artwork by slug, or an uploaded picture (data: URL) from the banner editor. */
export const vaultSrc = (src: string) => src.startsWith('data:') ? src : publicAssetUrl(artUrl(src))
export const VaultImg = ({ src, alt = '', className = '', eager = false, style, imgRef, onLoad }: { src: string; alt?: string; className?: string; eager?: boolean; style?: CSSProperties; imgRef?: Ref<HTMLImageElement>; onLoad?(e: SyntheticEvent<HTMLImageElement>): void }) =>
  <img ref={imgRef} className={className} src={vaultSrc(src)} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} style={style} onLoad={onLoad} />

/** One Vault banner slide. The carousel and the banner editor's preview both draw it, so the preview is exact. */
export function VaultHero({ feature, heading = false, onButton }: { feature: VaultFeature; heading?: boolean; onButton?(): void }) {
  const Title = heading ? 'h1' : 'h2', target = featureTarget(feature)
  const d = featureFocal(feature, false), m = featureFocal(feature, true)
  return <header className="vault-hero vault-campaign">
    <VaultImg src={feature.image} className="vault-hero-image wide-only" eager={heading} style={{ objectPosition: `${d.x}% ${d.y}%` }} />
    <VaultImg src={feature.mobileImage || feature.image} className="vault-hero-image tall-only" eager={heading} style={{ objectPosition: `${m.x}% ${m.y}%` }} />
    <div className="vault-hero-copy">{feature.eyebrow && <p className="vault-eyebrow">{feature.eyebrow}</p>}<Title>{feature.title}</Title>{feature.line && <p>{feature.line}</p>}
      {target !== 'none' && feature.buttonText && <button type="button" className={`vault-orders tone-${feature.buttonColor ?? 'white'}`} onClick={onButton}>{feature.buttonText}</button>}</div>
  </header>
}

/** A price in X-Coins. With `to`, a range: an item whose styles cost different amounts shows both ends. */
export const Price = ({ amount, was, from = false, to, size = 14 }: { amount: number; was?: number | null; from?: boolean; to?: number; size?: number }) =>
  <span className="vault-price" aria-label={`${from ? 'From ' : ''}${coins(amount)}${to ? ` to ${coins(to)}` : ''} X-Coins${was ? `, was ${coins(was)}` : ''}`}>
    <CoinIcon size={size} />{from && <span className="vault-from">From</span>}<span>{coins(amount)}{to ? <><span className="vault-to"> to </span>{coins(to)}</> : null}</span>{was ? <s>{coins(was)}</s> : null}
  </span>

/** Choice chips look exactly like the feed filters. */
export function Chips<T extends string>({ label, values, value, onPick, render, disabled }: { label: string; values: readonly T[]; value: NoInfer<T> | ''; onPick(value: NoInfer<T>): void; render?(value: NoInfer<T>): ReactNode; disabled?(value: NoInfer<T>): boolean }) {
  return <div role="group" aria-label={label} className="feed-filters vault-chips no-scrollbar">
    {values.map(item => <button key={item} type="button" aria-pressed={value === item} disabled={disabled?.(item)} onClick={() => onPick(item)}
      className={`shrink-0 border-2 ${value === item ? 'border-ink bg-action text-on-action' : 'border-line bg-card text-ink hover:border-ink'}`}>{render ? render(item) : item}</button>)}
  </div>
}

/** A text field that says how much room is left, and says so when it stops taking letters. */
export function LimitField({ label, value, max, onChange, className = '', ...input }: { label: string; value: string; max: number; onChange(value: string): void; className?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'maxLength'>) {
  const id = useId(), full = value.length >= max
  return <div className={`vault-limit ${className}`}>
    <label className="space-field">{label}<input {...input} maxLength={max} value={value} aria-describedby={id} onChange={e => onChange(e.target.value)} /></label>
    <p id={id} className={`vault-limit-note ${full ? 'full' : ''}`}><span role="status">{full ? `That’s the limit: ${max} characters.` : ''}</span><span aria-label={`${value.length} of ${max} characters used`}>{value.length}/{max}</span></p>
  </div>
}

/** Shown inside a sheet when someone closes it with changes in the form. */
export function DiscardBar({ guard }: { guard: { asking: boolean; keep(): void; discard(): void } }) {
  if (!guard.asking) return null
  return <div className="vault-discard scheduled-actions" role="alertdialog" aria-label="Discard your changes?"><strong>Discard your changes?</strong>
    <button type="button" className="sched-btn sched-danger" onClick={guard.discard}>Discard</button>
    <button type="button" className="sched-btn sched-secondary" ref={focusOnce} onClick={guard.keep}>Keep editing</button></div>
}
const focusOnce = (node: HTMLButtonElement | null) => node?.focus({ preventScroll: true })

/** New for three weeks after it lands in the Vault (demo clock: Dec 15). */
export const isNew = (product: VaultProduct) => product.addedAt >= '2026-11-24'
export function lowestPrice(product: VaultProduct) { return Math.min(...product.styles.map(style => style.price)) }
export function highestPrice(product: VaultProduct) { return Math.max(...product.styles.map(style => style.price)) }
export function stockLine(product: VaultProduct) {
  const stocks = product.styles.map(style => style.stock)
  if (stocks.every(stock => stock === 0)) return 'Sold out'
  const known = stocks.filter((stock): stock is number => stock !== null && stock > 0)
  return known.length === stocks.length && Math.max(...known) <= 5 ? `${Math.max(...known)} left` : ''
}

export function Tile({ product, vault, orders, onOpen, onQuick }: { product: VaultProduct; vault: VaultState; orders: readonly SpaceOrder[]; onOpen(opener: HTMLElement): void; onQuick?(opener: HTMLElement): void }) {
  const style = product.styles[0], campaign = starterFor(vault, product.id), stock = stockLine(product)
  const many = product.styles.length > 1 && new Set(product.styles.map(s => s.price)).size > 1
  return <article className="vault-tile">
    <button type="button" className="vault-tile-link" onClick={e => onOpen(e.currentTarget)} aria-label={`${product.name}, ${coins(lowestPrice(product))}${many ? ` to ${coins(highestPrice(product))}` : ''} X-Coins`}>
      <span className="vault-photo"><VaultImg src={style.photos[0]?.src ?? 'xlbl'} />
        <span className="vault-badges">{isNew(product) && <span className="vault-badge new">New</span>}{campaign && <span className="vault-badge starter">X-Starter</span>}{product.styles.some(s => s.was) && <span className="vault-badge sale">Sale</span>}{stock && <span className={`vault-badge ${stock === 'Sold out' ? 'out' : ''}`}>{stock}</span>}</span>
      </span>
      <span className="vault-tile-copy"><strong>{product.name}</strong><Price amount={lowestPrice(product)} was={product.styles.length === 1 ? style.was : null} to={many ? highestPrice(product) : undefined} />
        {campaign && campaign.status === 'open' && <span className="vault-tile-goal">{preorderCount(vault, orders, product.id)} / {campaign.goal} pre-orders</span>}
      </span>
    </button>
    {onQuick && <button type="button" className="vault-quick-button" onClick={e => onQuick(e.currentTarget)} aria-label={`Quick view: ${product.name}`}>Quick view</button>}
  </article>
}

export function StarterProgress({ vault, orders, productId, compact = false }: { vault: VaultState; orders: readonly SpaceOrder[]; productId: string; compact?: boolean }) {
  const campaign = vault.starter[productId]
  if (!campaign) return null
  const count = preorderCount(vault, orders, productId), reached = count >= campaign.goal
  const ends = campaign.endsAt ? new Date(campaign.endsAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : ''
  const line = campaign.status === 'made' ? 'Made it. In production now.' : campaign.status === 'cancelled' ? 'Called off. Everyone got their X-Coins back.'
    : reached ? 'Goal reached. It gets made when pre-orders close.' : `${campaign.goal - count} more to reach the goal${ends ? ` by ${ends}` : ''}.`
  return <section className={`vault-goal ${compact ? 'compact' : ''}`} aria-label="X-Starter goal">
    <div className="vault-goal-head"><strong>{count} / {campaign.goal} pre-orders</strong><span>{Math.min(100, Math.round(count / campaign.goal * 100))}%</span></div>
    <progress max={campaign.goal} value={Math.min(count, campaign.goal)} aria-label="Pre-orders toward the goal" />
    <p>{line}</p>
  </section>
}

/** When someone is short: the exact amount, and the fewest open challenges that cover it.
 * When the open challenges can't cover it, say so and point at the cart instead. The cart stays as it is. */
export function Shortfall({ need, challenges, onPost, canLower = false }: { need: number; challenges: Post[]; onPost(postId: string, opener: HTMLElement): void; canLower?: boolean }) {
  if (need <= 0) return null
  const paying = [...challenges].filter(post => (post.reward?.amountEach ?? 0) > 0).sort((a, b) => (b.reward?.amountEach ?? 0) - (a.reward?.amountEach ?? 0))
  const all = paying.reduce((sum, post) => sum + (post.reward?.amountEach ?? 0), 0)
  const pick: Post[] = []
  for (let sum = 0; sum < need && pick.length < paying.length;) { const next = paying[pick.length]; pick.push(next); sum += next.reward?.amountEach ?? 0 }
  const covers = all >= need, shown = (covers ? pick : paying).slice(0, 4), more = (covers ? pick : paying).length - shown.length
  const fallback = canLower ? 'Lower a quantity or remove an item to check out now.' : 'Pick a smaller item, or check back when new challenges go up.'
  return <div className="vault-shortfall" role="status"><strong>You’re {coins(need)} X-Coins short.</strong>
    {!paying.length ? <p>No challenges pay X-Coins right now. {fallback}</p> : <>
      <p>{covers ? (pick.length === 1 ? 'This challenge covers it. Your cart stays here.' : `These ${pick.length} challenges cover it. Your cart stays here.`)
        : `Open challenges pay ${coins(all)} X-Coins in all, so they won’t cover it yet. ${fallback}`}</p>
      <ul>{shown.map(post => <li key={post.id}><button type="button" onClick={e => onPost(post.id, e.currentTarget)}><span>{post.body.split('\n')[0]}</span><span className="vault-earn"><CoinIcon size={13} />+{post.reward?.amountEach}</span></button></li>)}</ul>
      {more > 0 && <p className="text-xs text-muted">And {more} more in the Feed.</p>}</>}
  </div>
}

export function Gallery({ photos, name }: { photos: VaultPhoto[]; name: string }) {
  const [index, setIndex] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const key = photos.map(photo => photo.src).join()
  useEffect(() => { setIndex(0); track.current?.scrollTo({ left: 0 }) }, [key])
  const go = (next: number) => { const to = Math.max(0, Math.min(photos.length - 1, next)); setIndex(to); track.current?.scrollTo({ left: to * (track.current?.clientWidth ?? 0), behavior: 'smooth' }) }
  return <section className="vault-gallery" aria-label={`${name} photos`}>
    <div className="vault-gallery-frame">
      <div ref={track} className="vault-gallery-track no-scrollbar" tabIndex={0} aria-label="Photos. Swipe or use the arrow keys."
        onScroll={e => { const el = e.currentTarget, at = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)); if (at !== index) setIndex(at) }}
        onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(index + (e.key === 'ArrowRight' ? 1 : -1)) } }}>
        {photos.map((photo, i) => <figure key={photo.src + i}><VaultImg src={photo.src} alt={`${name}, ${photo.label.toLowerCase()}`} eager={i === 0} /></figure>)}
      </div>
      {photos.length > 1 && <><button type="button" className="vault-arrow prev" aria-label="Previous photo" disabled={index === 0} onClick={() => go(index - 1)}>‹</button>
        <button type="button" className="vault-arrow next" aria-label="Next photo" disabled={index === photos.length - 1} onClick={() => go(index + 1)}>›</button>
        <span className="vault-gallery-count" aria-live="polite">{photos[index]?.label} · {index + 1} / {photos.length}</span></>}
    </div>
    {photos.length > 1 && <div className="vault-thumbs">{photos.map((photo, i) => <button type="button" key={photo.src + i} aria-label={photo.label} aria-current={i === index} onClick={() => go(i)}><VaultImg src={photo.src} /></button>)}</div>}
  </section>
}

export function SizeGuideSheet({ title, guide, unit, onUnit, opener, onClose }: { title: string; guide: VaultGuide; unit: 'in' | 'cm'; onUnit(unit: 'in' | 'cm'): void; opener: HTMLElement | null; onClose(): void }) {
  const format = (n: number) => unit === 'cm' ? (n * 2.54).toFixed(1) : String(n)
  const show = (value: number | [number, number]) => Array.isArray(value) ? value.map(format).join('–') : format(value)
  return <Sheet title={`${title} size guide`} returnFocus={opener} onClose={onClose} className="vault-size-sheet">
    <p className="text-sm"><strong>{guide.fit}.</strong> {guide.instruction}</p>
    <div className="mt-3"><Chips label="Units" values={['in', 'cm'] as const} value={unit} onPick={onUnit} /></div>
    <table className="vault-size-table"><thead><tr>{guide.columns.map((label, i) => <th scope="col" key={label}>{label}{i ? ` (${unit})` : ''}</th>)}</tr></thead>
      <tbody>{guide.sizes.map((size, i) => <tr key={size}><th scope="row">{size}</th>{guide.measurements[i].map((value, j) => <td key={j}>{show(value)}</td>)}</tr>)}</tbody></table>
    <p className="mt-3 text-xs text-muted">Sample measurements for this demo.</p>
  </Sheet>
}

const Stars = ({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'lg' }) =>
  <span className={`vault-stars ${size}`} role="img" aria-label={`${rating} out of 5 stars`}>{[1, 2, 3, 4, 5].map(n => <span key={n} aria-hidden="true" className={n <= Math.round(rating) ? 'on' : ''}>★</span>)}</span>

export interface ReviewInput { rating: number; fit?: -1 | 0 | 1; size?: string; quote: string }
/** Write a review: stars, how it fits for sized items, and an optional comment. */
export function ReviewForm({ sized, sizes, reward, onSubmit, onCancel }: { sized: boolean; sizes: string[]; reward: number; onSubmit(input: ReviewInput): string | null; onCancel(): void }) {
  const [rating, setRating] = useState(0), [fit, setFit] = useState<string>(''), [size, setSize] = useState(''), [quote, setQuote] = useState(''), [error, setError] = useState('')
  const submit = () => {
    if (!rating) { setError('Pick 1 to 5 stars.'); return }
    const fitValue = fit ? (FIT_LABELS.indexOf(fit as typeof FIT_LABELS[number]) - 1) as -1 | 0 | 1 : undefined
    setError(onSubmit({ rating, fit: fitValue, size: size || undefined, quote }) ?? '')
  }
  return <form className="vault-review-form" onSubmit={e => { e.preventDefault(); submit() }} aria-label="Write a review">
    <fieldset className="vault-star-pick"><legend>Your rating</legend>
      {[1, 2, 3, 4, 5].map(n => <label key={n} className={n <= rating ? 'on' : ''}><input type="radio" name="rating" value={n} checked={rating === n} onChange={() => { setRating(n); setError('') }} /><span aria-hidden="true">★</span><span className="sr-only">{n} {n === 1 ? 'star' : 'stars'}</span></label>)}
    </fieldset>
    {sized && <div className="vault-choice"><h3>How did it fit? (Optional)</h3><Chips label="How it fits" values={FIT_LABELS} value={fit as typeof FIT_LABELS[number] | ''} onPick={value => setFit(value === fit ? '' : value)} /></div>}
    {sized && sizes.length > 1 && <div className="vault-choice"><h3>Size you got (Optional)</h3><Chips label="Size you got" values={sizes} value={size} onPick={value => setSize(value === size ? '' : value)} /></div>}
    <label className="space-field">Comment (Optional)<textarea rows={3} maxLength={600} value={quote} onChange={e => setQuote(e.target.value)} placeholder="What should the next person know?" /></label>
    {error && <p role="alert" className="vault-error">{error}</p>}
    <div className="vault-actions"><button type="submit" className="vault-btn primary">{reward > 0 ? <>Publish review · <CoinIcon size={14} /> +{reward}</> : 'Publish review'}</button><button type="button" className="vault-btn secondary" onClick={onCancel}>Cancel</button></div>
  </form>
}

export function Reviews({ guideKey, productId, people, sizes, mine = [], write }: { guideKey?: string; productId: string; people: readonly Person[]; sizes: boolean; mine?: VaultUserReview[]; write?: ReactNode }) {
  const seeded = VAULT_REVIEWS[guideKey ?? ''] ?? VAULT_REVIEWS[productId] ?? []
  const reviews: { uid: string; size?: string; fit?: -1 | 0 | 1; quote: string; rating?: number; at?: string }[] = [...[...mine].reverse(), ...seeded]
  const name = (uid: string) => people.find(person => person.uid === uid)?.displayName ?? 'An X-Teamer'
  const ratings = reviews.filter(review => review.rating).map(review => review.rating!)
  const average = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0
  const counts = [0, 0, 0]; reviews.forEach(review => { if (review.fit !== undefined) counts[review.fit + 1]++ })
  const rated = counts.reduce((a, b) => a + b, 0)
  const majority = counts.findIndex(count => count > rated / 2)
  const position = rated ? ((counts[2] - counts[0]) / rated) * 50 + 50 : 50
  return <section id="vault-reviews" className="vault-reviews" tabIndex={-1}>
    {sizes && rated > 0 && <div className="vault-fit"><h2>How it fits</h2><p className="text-sm"><strong>{['Leans small', 'Most say true to size', 'Leans big'][majority] ?? 'Mixed'}</strong> · from {rated} review{rated === 1 ? '' : 's'}</p>
      <div className="vault-fit-line" role="img" aria-label={counts.map((n, i) => `${n} say ${FIT_LABELS[i].toLowerCase()}`).join(', ')}><span style={{ left: `${position}%` }} /></div>
      <div className="vault-fit-labels" aria-hidden="true">{FIT_LABELS.map((label, i) => <span key={label}>{label} · {counts[i]}</span>)}</div></div>}
    <div className="vault-reviews-head"><h2>X-Teamer reviews · {reviews.length}</h2>{ratings.length > 0 && <span className="vault-rating"><Stars rating={average} /><span>{average.toFixed(1)} · {ratings.length} {ratings.length === 1 ? 'rating' : 'ratings'}</span></span>}</div>
    {write}
    {reviews.length ? <ul>{reviews.map((review, i) => <li key={review.uid + review.quote + i}><strong>{name(review.uid)}</strong>
      {review.rating && <Stars rating={review.rating} />}
      {((review.size && review.size !== 'One size') || review.fit !== undefined) && <span className="text-xs text-muted">{[review.size && review.size !== 'One size' && `Size ${review.size}`, review.fit !== undefined && FIT_LABELS[review.fit + 1]].filter(Boolean).join(' · ')}</span>}
      {review.quote && <p>“{review.quote}”</p>}</li>)}</ul> : <p className="text-sm text-muted">No reviews yet.</p>}
  </section>
}

export const shelfCount = (vault: VaultState, storefront: Storefront) => shelf(vault, storefront).length
export const preorderNow = isPreorder

/** A small pick-one menu: drops down under its button on desktop, rises as a bottom sheet on phones. */
export function Dropdown({ label, value, placeholder, options, onPick, className = '' }: { label: string; value: string; placeholder?: string; options: { value: string; label: string; count?: number; hint?: string }[]; onPick(value: string): void; className?: string }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); button.current?.focus({ preventScroll: true }) } }
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', key)
    // Without preventScroll the browser scrolls the app frame to reach the sheet while it is still below the screen, and the page stays shifted.
    wrap.current?.querySelector<HTMLElement>('[aria-checked=true], [role=menuitemradio]')?.focus({ preventScroll: true })
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', key) }
  }, [open])
  const current = options.find(option => option.value === value)
  return <div ref={wrap} className={`vault-dropdown ${className}`}>
    <button ref={button} type="button" className={`vault-dropdown-button ${current && current.value !== options[0]?.value ? 'set' : ''}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(v => !v)}>
      <span className="vault-dropdown-label">{label}</span><span>{current?.label ?? placeholder}</span><span aria-hidden="true" className="vault-dropdown-caret">▾</span></button>
    {open && <><div className="vault-dropdown-scrim" aria-hidden="true" onClick={() => setOpen(false)} />
      <div role="menu" aria-label={label} className="vault-dropdown-menu"><p className="vault-dropdown-title">{label}</p>
        {options.map(option => <button key={option.value} type="button" role="menuitemradio" aria-checked={option.value === value}
          onClick={() => { onPick(option.value); setOpen(false); button.current?.focus({ preventScroll: true }) }}><span className="vault-dropdown-text"><span>{option.label}</span>{option.hint && <small>{option.hint}</small>}</span>{option.count !== undefined && <span className="vault-dropdown-count">{option.count}</span>}</button>)}
      </div></>}
  </div>
}

/** The Vault's banner carousel. Same rhythm as the feed's: 5 seconds a slide, the active dot fills as it runs,
 * paused while you hover, touch or focus it, and still under reduced motion. Swipe, arrows or the dots move it. */
export function VaultCarousel({ slides, extra, editing = false, onActive, showId }: { slides: { id: string; title: string; node: ReactNode }[]; extra?: ReactNode; editing?: boolean; onActive?(index: number): void; showId?: string | null }) {
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0), [progress, setProgress] = useState(0)
  const [hover, setHover] = useState(false), [touching, setTouching] = useState(false), [focused, setFocused] = useState(false)
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [hidden, setHidden] = useState(document.hidden)
  const elapsed = useRef(0), position = useRef(0)
  useEffect(() => { position.current = active }, [active])
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)'), change = () => setReduced(media.matches), visibility = () => setHidden(document.hidden)
    media.addEventListener('change', change); document.addEventListener('visibilitychange', visibility)
    return () => { media.removeEventListener('change', change); document.removeEventListener('visibilitychange', visibility) }
  }, [])
  const go = useCallback((index: number) => {
    if (!slides.length) return
    const next = (index + slides.length) % slides.length
    elapsed.current = 0; setProgress(0); setActive(next)
    track.current?.scrollTo({ left: next * (track.current?.clientWidth ?? 0), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }, [slides.length])
  const paused = editing || hover || touching || focused || reduced || hidden
  useEffect(() => { onActive?.(active) }, [active, onActive])
  useEffect(() => { const at = slides.findIndex(slide => slide.id === showId); if (showId && at >= 0 && at !== position.current) go(at) }, [showId, slides, go])
  useEffect(() => {
    if (paused || slides.length < 2) return
    let last = performance.now(), frame = 0
    const tick = (now: number) => {
      const delta = now - last; last = now
      if (track.current?.getClientRects().length) { elapsed.current += delta; setProgress(Math.min(1, elapsed.current / 5000)); if (elapsed.current >= 5000) { go(active + 1); return } }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active, paused, slides.length, go])
  useEffect(() => {
    const node = track.current
    if (!node) return
    const align = () => node.scrollTo({ left: position.current * node.clientWidth, behavior: 'instant' })
    const observer = new ResizeObserver(align)
    observer.observe(node); align()
    return () => observer.disconnect()
  }, [slides.length])
  if (!slides.length) return null
  return <section className="vault-carousel" aria-label="Collections" aria-roledescription="carousel"
    onPointerEnter={e => { if (e.pointerType === 'mouse') setHover(true) }} onPointerLeave={e => { if (e.pointerType === 'mouse') setHover(false) }}
    onFocusCapture={() => setFocused(true)} onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false) }}>
    <div ref={track} className="vault-carousel-track no-scrollbar" tabIndex={0} aria-label="Banner slides. Use left and right arrow keys."
      onPointerDown={e => { if (e.pointerType === 'touch') setTouching(true) }} onPointerUp={() => setTouching(false)} onPointerCancel={() => setTouching(false)}
      onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); go(active + (e.key === 'ArrowRight' ? 1 : -1)) } }}
      onScroll={e => { const el = e.currentTarget, index = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)); if (index !== active && slides[index]) { elapsed.current = 0; setProgress(0); setActive(index) } }}>
      {slides.map((slide, index) => <div key={slide.id} className="vault-carousel-slide" aria-roledescription="slide" aria-label={`${index + 1} of ${slides.length}: ${slide.title}`} inert={index !== active}>{slide.node}</div>)}
    </div>
    {extra}
    {slides.length > 1 && <div className="vault-carousel-controls">
      <button type="button" className="vault-carousel-arrow prev" aria-label="Previous banner" onClick={() => go(active - 1)}>‹</button>
      <div className="vault-carousel-dots">{slides.map((slide, index) => <button key={slide.id} type="button" aria-label={`Banner ${index + 1} of ${slides.length}: ${slide.title}`} aria-current={index === active} onClick={() => go(index)}><span className="banner-dot"><span style={{ transform: `scaleX(${index === active ? (reduced ? 1 : progress) : 0})` }} /></span></button>)}</div>
      <button type="button" className="vault-carousel-arrow next" aria-label="Next banner" onClick={() => go(active + 1)}>›</button>
    </div>}
  </section>
}
