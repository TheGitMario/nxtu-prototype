import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { COLLECTIONS, featureFocal, featureTarget, VAULT_ART, type VaultFeature, type VaultFocal, type VaultState } from '../services/vault'
import { VaultHero, VaultImg } from './VaultParts'

const clamp = (n: number) => Math.min(100, Math.max(0, n))
const MAX_FILE = 5 * 1024 * 1024
const photos = (vault: VaultState) => [...new Set([...VAULT_ART, ...vault.products.flatMap(p => p.styles.flatMap(s => s.photos.map(ph => ph.src)))])]
const day = (iso?: string | null) => iso ? iso.slice(0, 10) : ''

/** The Vault's banner editor, the same shape as the Feed's: picture with Replace, a live Mobile/Desktop preview
 * with a draggable crop for each size, the words, the button, and optional dates. Used on the banner and in Manage. */
export default function VaultBannerEditor({ vault, start, create, storefront, onChange, onSave, onCancel, onRemove, onPreviewSize }: {
  vault: VaultState; start: VaultFeature; create: boolean; storefront: string
  onChange?(feature: VaultFeature): void; onSave(feature: VaultFeature): string; onCancel(): void; onRemove?(): void
  /** Tells the page which crop is being edited, so the live banner can show that size. */
  onPreviewSize?(phone: boolean): void
}) {
  const [f, setF] = useState(start), [error, setError] = useState(''), [busy, setBusy] = useState(false), [picking, setPicking] = useState<'image' | 'mobileImage' | null>(null)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const set = (patch: Partial<VaultFeature>) => { const next = { ...f, ...patch }; setF(next); setError(''); onChange?.(next) }
  const art = useMemo(() => photos(vault), [vault])
  const target = featureTarget(f)
  const read = (file: File | undefined, field: 'image' | 'mobileImage') => {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) || file.size > MAX_FILE) { setError('Choose a PNG, JPG, WebP or GIF up to 5MB.'); return }
    setBusy(true)
    const reader = new FileReader()
    reader.onload = () => { setBusy(false); set({ [field]: String(reader.result), ...(field === 'image' ? { desktopFocal: { x: 50, y: 50 } } : { mobileFocal: { x: 50, y: 50 } }) }) }
    reader.onerror = () => { setBusy(false); setError('That picture could not be read. Try another one.') }
    reader.readAsDataURL(file)
  }
  const picker = (field: 'image' | 'mobileImage') => <div className="vault-photo-pick" role="group" aria-label="Vault photos">{art.map(src => <button key={src} type="button" aria-pressed={(f[field] || (field === 'mobileImage' ? f.image : '')) === src}
    onClick={() => { set({ [field]: src }); setPicking(null) }}><VaultImg src={src} /></button>)}</div>
  return <form className="space-y-4 vault-banner-editor" onSubmit={e => { e.preventDefault(); setError(onSave({ ...f, title: f.title.trim(), line: f.line.trim(), eyebrow: f.eyebrow.trim(), buttonText: f.buttonText?.trim() })) }}>
    <fieldset className="space-y-3"><legend className="mb-2 text-sm font-semibold">Banner picture</legend>
      <div className="banner-replace"><VaultImg src={f.image} alt="Banner picture" style={{ objectPosition: `${featureFocal(f, false).x}% ${featureFocal(f, false).y}%` }} />
        <label className="replace-action">Replace<input aria-label="Replace banner picture" className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e => { read(e.target.files?.[0], 'image'); e.target.value = '' }} /></label>
        <button type="button" className="replace-action" aria-expanded={picking === 'image'} onClick={() => setPicking(picking === 'image' ? null : 'image')}>Vault photos</button><span>Wide, 3:1 or wider</span></div>
      {picking === 'image' && picker('image')}
      <div className="vault-phone-pick"><span className="text-sm font-semibold">On phones</span>
        <div role="group" aria-label="Phone picture" className="vault-seg">
          <button type="button" aria-pressed={!f.mobileImage} onClick={() => { set({ mobileImage: undefined }); setPicking(null) }}>Same picture</button>
          <button type="button" aria-pressed={!!f.mobileImage} onClick={() => { if (!f.mobileImage) set({ mobileImage: f.image }); setPicking('mobileImage') }}>Its own picture</button></div>
        {f.mobileImage && <div className="banner-replace"><VaultImg src={f.mobileImage} alt="Phone picture" className="tall" style={{ objectPosition: `${featureFocal(f, true).x}% ${featureFocal(f, true).y}%` }} />
          <label className="replace-action">Replace<input aria-label="Replace phone picture" className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e => { read(e.target.files?.[0], 'mobileImage'); e.target.value = '' }} /></label>
          <button type="button" className="replace-action" aria-expanded={picking === 'mobileImage'} onClick={() => setPicking(picking === 'mobileImage' ? null : 'mobileImage')}>Vault photos</button><span>Tall, 3:4 or taller</span></div>}
        {picking === 'mobileImage' && picker('mobileImage')}
      </div>
      {busy && <p role="status" className="text-xs">Preparing preview…</p>}
    </fieldset>
    <CropPreview feature={f} onSize={onPreviewSize} onFocal={(phone, focal) => set(phone ? { mobileFocal: focal } : { desktopFocal: focal })} />
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="space-field">Small line above<input maxLength={30} value={f.eyebrow} onChange={e => set({ eyebrow: e.target.value })} /></label>
      <label className="space-field">Title<input required maxLength={40} value={f.title} onChange={e => set({ title: e.target.value })} /></label>
    </div>
    <label className="space-field">One line<input maxLength={90} value={f.line} onChange={e => set({ line: e.target.value })} /></label>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="space-field">Button opens<select value={target === 'collection' ? `c:${f.collection}` : target} onChange={e => { const v = e.target.value; set(v.startsWith('c:') ? { target: 'collection', collection: v.slice(2), buttonText: f.buttonText || 'Explore the collection' } : v === 'starter' ? { target: 'starter', collection: '', buttonText: f.buttonText || 'See pre-orders' } : { target: 'none', collection: '' }) }}>
        {[...COLLECTIONS, 'Sale'].map(c => <option key={c} value={`c:${c}`}>{c === 'Sale' ? 'Sale items' : `The ${c} collection`}</option>)}
        <option value="starter">X-Starter pre-orders</option><option value="none">No button</option></select></label>
      {target !== 'none' && <label className="space-field">Button text<input required maxLength={30} value={f.buttonText ?? ''} onChange={e => set({ buttonText: e.target.value })} /></label>}
    </div>
    {target !== 'none' && <fieldset className="banner-colours"><legend>Button colour</legend>{(['white', 'black', 'purple'] as const).map(v => <button type="button" key={v} aria-label={`${v} button`} aria-pressed={(f.buttonColor ?? 'white') === v} style={{ background: v === 'purple' ? '#6D24E5' : v === 'black' ? '#0B0B0C' : '#FFFFFF' }} onClick={() => set({ buttonColor: v })} />)}</fieldset>}
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="space-field">From (optional)<input type="date" value={day(f.startsAt)} onChange={e => set({ startsAt: e.target.value ? `${e.target.value}T00:00:00Z` : null })} /></label>
      <label className="space-field">Until (optional)<input type="date" value={day(f.endsAt)} onChange={e => set({ endsAt: e.target.value ? `${e.target.value}T23:59:00Z` : null })} /></label>
    </div>
    <p className="text-xs text-muted">Shows in the {storefront} storefront. Banners take turns at the top of Shop, 5 seconds each.</p>
    {error && <p role="alert" className="vault-error">{error}</p>}
    {confirmRemove && onRemove ? <div className="scheduled-actions vault-confirm" role="group" aria-label="Confirm removing this banner"><span className="text-xs">Remove “{start.title}” from the carousel?</span><button type="button" className="sched-btn sched-danger" onClick={onRemove}>Remove</button><button type="button" className="sched-btn sched-secondary" onClick={() => setConfirmRemove(false)}>Keep it</button></div>
      : <div className="banner-save-actions"><button type="button" onClick={onCancel}>Cancel</button>{!create && onRemove && <button type="button" className="vault-remove-banner" onClick={() => setConfirmRemove(true)}>Remove</button>}<button className="primary-button" disabled={busy}>{create ? 'Add banner' : 'Save banner'}</button></div>}
  </form>
}

/** Mobile/Desktop preview, drawn with the real slide, plus a safe-zone box on the full picture to set each crop. */
function CropPreview({ feature, onFocal, onSize }: { feature: VaultFeature; onFocal(phone: boolean, focal: VaultFocal): void; onSize?(phone: boolean): void }) {
  const [phone, setPhone] = useState(true)
  useEffect(() => { onSize?.(phone) }, [phone, onSize])
  const [card, setCard] = useState({ width: 358, height: 230, scale: 1 })
  const [ratio, setRatio] = useState<{ src: string; r: number } | null>(null)
  const sizer = useRef<HTMLDivElement>(null), frame = useRef<HTMLDivElement>(null), surface = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; fx: number; fy: number } | null>(null)
  const src = phone ? feature.mobileImage || feature.image : feature.image
  const focal = featureFocal(feature, phone), label = phone ? 'Mobile' : 'Desktop'
  useLayoutEffect(() => {
    const el = frame.current, wrap = sizer.current
    if (!el || !wrap) return
    const update = () => { const w = el.clientWidth, h = el.clientHeight; if (!w) return; const scale = Math.min(1, wrap.clientWidth / w); setCard(c => c.width === w && c.height === h && c.scale === scale ? c : { width: w, height: h, scale }) }
    const observer = new ResizeObserver(update); observer.observe(wrap); observer.observe(el); update()
    return () => observer.disconnect()
  }, [phone])
  const r = ratio?.src === src ? ratio.r : null
  const cardRatio = card.width / card.height
  const w = r ? Math.min(1, cardRatio / r) : 1, h = r ? Math.min(1, r / cardRatio) : 1
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const start = drag.current, rect = surface.current?.getBoundingClientRect()
    if (!start || start.id !== e.pointerId || !rect?.width) return
    onFocal(phone, { x: w < 1 ? clamp(start.fx + (e.clientX - start.x) / rect.width / (1 - w) * 100) : focal.x, y: h < 1 ? clamp(start.fy + (e.clientY - start.y) / rect.height / (1 - h) * 100) : focal.y })
  }
  return <section aria-label="Live banner preview" className="banner-editor-preview">
    <div className="preview-heading"><strong>Live preview</strong>
      <div role="group" aria-label="Banner preview size"><button type="button" aria-pressed={phone} onClick={() => { drag.current = null; setPhone(true) }}>Mobile</button><button type="button" aria-pressed={!phone} onClick={() => { drag.current = null; setPhone(false) }}>Desktop</button></div></div>
    <div ref={sizer} className="banner-preview-sizer" style={{ height: card.height * card.scale }}>
      <div ref={frame} className={`banner-preview-frame vault-preview-frame ${phone ? 'mobile-preview' : 'desktop-preview'}`} style={{ transform: `scale(${card.scale})` }} inert>
        <div className="vault-carousel"><VaultHero feature={feature} /></div>
      </div>
    </div>
    <p className="focal-instructions"><strong>{label} crop</strong> · {phone ? 'only changes the banner on phones. Wider screens use the Desktop crop.' : 'changes the banner on tablets and computers. Phones use the Mobile crop.'} Drag the box or use the arrow keys.</p>
    <div ref={surface} className="focal-surface" style={{ width: r ? `min(100%, ${Math.round(320 * r)}px)` : undefined, marginInline: 'auto' }}>
      <VaultImg key={src} src={src} alt={`Full ${label.toLowerCase()} picture`} eager onLoad={e => setRatio({ src, r: e.currentTarget.naturalWidth / e.currentTarget.naturalHeight })} />
      {r && <div role="group" tabIndex={0} className="focal-box" aria-label={`${label} crop: ${Math.round(focal.x)}% across, ${Math.round(focal.y)}% down. Use arrow keys to move.`}
        style={{ width: `${w * 100}%`, height: `${h * 100}%`, left: `${(1 - w) * focal.x}%`, top: `${(1 - h) * focal.y}%` }}
        onPointerDown={e => { if (drag.current || e.button !== 0) return; e.preventDefault(); drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, fx: focal.x, fy: focal.y }; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus({ preventScroll: true }) }}
        onPointerMove={move} onPointerUp={e => { move(e); if (drag.current?.id === e.pointerId) drag.current = null }}
        onLostPointerCapture={e => { if (drag.current?.id === e.pointerId) drag.current = null }}
        onKeyDown={e => { const step = e.shiftKey ? 10 : 1, x = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0, y = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0; if (!x && !y) return; e.preventDefault(); onFocal(phone, { x: clamp(focal.x + x), y: clamp(focal.y + y) }) }}>
        <span>{label} safe zone</span><b>✥</b></div>}
    </div>
    <div className="focal-values"><span>Focal point: {Math.round(focal.x)}% / {Math.round(focal.y)}%</span>
      <label>X% <input aria-label="Focal point X%" type="number" min="0" max="100" value={Math.round(focal.x)} onChange={e => onFocal(phone, { ...focal, x: clamp(Number(e.target.value)) })} /></label>
      <label>Y% <input aria-label="Focal point Y%" type="number" min="0" max="100" value={Math.round(focal.y)} onChange={e => onFocal(phone, { ...focal, y: clamp(Number(e.target.value)) })} /></label>
      <button type="button" onClick={() => onFocal(phone, { x: 50, y: 50 })}>Center crop</button></div>
  </section>
}
