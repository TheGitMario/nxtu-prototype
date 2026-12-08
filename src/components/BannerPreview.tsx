import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import type { Banner, BannerFocalPoint, CalendarEvent, Post } from '../types'
import { publicAssetUrl } from '../services/publicAssetUrl'
import { bannerFocal, bannerImage, type BannerFocalField } from '../services/visualAssets'
import { BannerContent } from './Banner'

const clamp = (percent: number) => Math.min(100, Math.max(0, percent))

/** The safe zone represents the portion of the source image visible with object-fit: cover. */
export default function BannerPreview({ banner, otherBanners, events, posts, onFocal }: {
  banner: Banner
  otherBanners: Banner[]
  events: readonly CalendarEvent[]
  posts: readonly Post[]
  onFocal(field: BannerFocalField, focal: BannerFocalPoint): void
}) {
  const [mobile, setMobile] = useState(true)
  const [card, setCard] = useState({ width: 358, height: 160, scale: 1 })
  const [artwork, setArtwork] = useState<{ src: string; ratio: number }>()
  const surface = useRef<HTMLDivElement>(null)
  const source = useRef<HTMLImageElement>(null)
  const sizer = useRef<HTMLDivElement>(null)
  const previewCard = useRef<HTMLElement>(null)
  const drag = useRef<{ pointerId: number; x: number; y: number; fx: number; fy: number } | null>(null)
  const src = publicAssetUrl(bannerImage(banner.image))
  const field = mobile ? 'mobileFocal' : 'desktopFocal'
  const sizeLabel = mobile ? 'Mobile' : 'Desktop'
  const focal = bannerFocal(banner, field)
  const updateFocal = (point: BannerFocalPoint) => onFocal(field, point)

  function selectSize(nextMobile: boolean) {
    drag.current = null
    setMobile(nextMobile)
  }

  useLayoutEffect(() => {
    const frame = previewCard.current
    const wrap = sizer.current
    if (!frame || !wrap) return
    const update = () => {
      const width = frame.clientWidth
      if (!width) return
      const height = frame.clientHeight
      const scale = Math.min(1, wrap.clientWidth / width)
      setCard(previous => previous.width === width && previous.height === height && previous.scale === scale
        ? previous : { width, height, scale })
    }
    const observer = new ResizeObserver(update)
    observer.observe(wrap)
    observer.observe(frame)
    update()
    return () => observer.disconnect()
  }, [mobile])

  useLayoutEffect(() => {
    const image = source.current
    if (image?.naturalWidth && image.naturalHeight) {
      setArtwork({ src, ratio: image.naturalWidth / image.naturalHeight })
    }
  }, [src])

  const imageRatio = artwork?.src === src ? artwork.ratio : null
  const cardRatio = card.width / card.height
  const width = imageRatio ? Math.min(1, cardRatio / imageRatio) : 1
  const height = imageRatio ? Math.min(1, imageRatio / cardRatio) : 1

  function moveCrop(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    const rect = surface.current?.getBoundingClientRect()
    if (!start || start.pointerId !== event.pointerId || !rect?.width || !rect.height) return
    updateFocal({
      x: width < 1 ? clamp(start.fx + (event.clientX - start.x) / rect.width / (1 - width) * 100) : focal.x,
      y: height < 1 ? clamp(start.fy + (event.clientY - start.y) / rect.height / (1 - height) * 100) : focal.y,
    })
  }

  return <section aria-label="Live banner preview" className="banner-editor-preview">
    <div className="preview-heading">
      <strong>Live preview</strong>
      <div role="group" aria-label="Banner preview size">
        <button type="button" aria-pressed={mobile} onClick={() => selectSize(true)}>Mobile</button>
        <button type="button" aria-pressed={!mobile} onClick={() => selectSize(false)}>Desktop</button>
      </div>
    </div>
    <div ref={sizer} className="banner-preview-sizer" style={{ height: card.height * card.scale }}>
      <div className={`banner-preview-frame ${mobile ? 'mobile-preview' : 'desktop-preview'}`}
        style={{ transform: `scale(${card.scale})` }}>
        <article ref={previewCard} className={`hero-banner relative overflow-hidden banner-tone-${banner.tone}`}>
          <BannerContent banner={banner} events={events} posts={posts} />
        </article>
        {/* Feed slides stretch to the tallest slide, so the crop uses that same height. */}
        {otherBanners.map(other => <article key={other.id} className="hero-banner invisible" aria-hidden="true" inert>
          <BannerContent banner={other} events={events} posts={posts} hideArtwork />
        </article>)}
      </div>
    </div>
    <p className="focal-instructions">{sizeLabel} crop · drag the box or use arrow keys. Text stays inside the card.</p>
    <div ref={surface} className="focal-surface">
      <img key={src} ref={source} src={src} alt="Full banner artwork" draggable={false}
        onLoad={({ currentTarget: image }) => setArtwork({ src, ratio: image.naturalWidth / image.naturalHeight })} />
      {imageRatio && <div role="group" tabIndex={0}
        aria-label={`${sizeLabel} crop focal point: ${Math.round(focal.x)}% horizontal, ${Math.round(focal.y)}% vertical. Use arrow keys to move.`}
        className="focal-box"
        style={{ width: `${width * 100}%`, height: `${height * 100}%`, left: `${(1 - width) * focal.x}%`, top: `${(1 - height) * focal.y}%` }}
        onPointerDown={event => {
          if (drag.current || event.button !== 0) return
          event.preventDefault()
          drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, fx: focal.x, fy: focal.y }
          event.currentTarget.setPointerCapture(event.pointerId)
          event.currentTarget.focus({ preventScroll: true })
        }}
        onPointerMove={moveCrop}
        onPointerUp={event => {
          moveCrop(event)
          if (drag.current?.pointerId === event.pointerId) drag.current = null
        }}
        onLostPointerCapture={event => { if (drag.current?.pointerId === event.pointerId) drag.current = null }}
        onKeyDown={event => {
          const step = event.shiftKey ? 10 : 1
          const x = event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0
          const y = event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0
          if (!x && !y) return
          event.preventDefault()
          updateFocal({ x: clamp(focal.x + x), y: clamp(focal.y + y) })
        }}>
        <span>{sizeLabel} safe zone</span><b>✥</b>
      </div>}
    </div>
    <div className="focal-values">
      <span>Focal point: {Math.round(focal.x)}% / {Math.round(focal.y)}%</span>
      <label>X% <input aria-label="Focal point X%" type="number" min="0" max="100" value={Math.round(focal.x)}
        onChange={event => updateFocal({ ...focal, x: clamp(Number(event.target.value)) })} /></label>
      <label>Y% <input aria-label="Focal point Y%" type="number" min="0" max="100" value={Math.round(focal.y)}
        onChange={event => updateFocal({ ...focal, y: clamp(Number(event.target.value)) })} /></label>
      <button type="button" onClick={() => updateFocal({ x: 50, y: 50 })}>Center crop</button>
    </div>
  </section>
}
