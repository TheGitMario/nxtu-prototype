import { publicAssetUrl } from '../services/publicAssetUrl'
import { useState, useSyncExternalStore } from 'react'
import type { GifItem } from '../services/gifProvider'
import { CloseIcon } from './icons'

const query = '(prefers-reduced-motion: reduce)'
function subscribe(onChange: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}
export const useReducedGifMotion = () => useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => true)

export default function GifAttachment({ item, preview = false }: { item: GifItem; preview?: boolean }) {
  const reduced = useReducedGifMotion()
  const [playing, setPlaying] = useState(false)
  const source = reduced && !playing ? item.stillUrl : preview ? item.previewUrl : item.url
  const image = <img src={publicAssetUrl(source)} width={item.width} height={item.height} alt={reduced ? '' : item.title} loading={preview ? 'eager' : 'lazy'} />
  const style = { aspectRatio: `${item.width} / ${item.height}`, width: `min(100%, ${Math.min(preview ? 112 : 320, (preview ? 68 : 260) * item.width / item.height)}px)` }

  return reduced ? <button type="button" className="gif-attachment gif-playback" style={style}
    aria-label={`${playing ? 'Pause' : 'Play'} GIF: ${item.title}`} onClick={() => setPlaying(value => !value)}>
    {image}<span aria-hidden="true">GIF</span>
  </button> : <div className="gif-attachment" style={style}>{image}</div>
}

export function GifPreview({ item, onRemove }: { item: GifItem; onRemove(): void }) {
  return <div className="gif-preview" aria-label="Attached GIF">
    <GifAttachment key={item.id} item={item} preview />
    <button className="gif-key tactile-white" type="button" aria-label="Remove GIF" onClick={event => {
      const editor = event.currentTarget.closest('.composer-writing,.reply-writing,.participation-editor,.inline-quick-reply')
      onRemove()
      editor?.querySelector<HTMLButtonElement>('.media-trigger')?.focus({ preventScroll: true })
    }}><CloseIcon size={14}/></button>
  </div>
}
