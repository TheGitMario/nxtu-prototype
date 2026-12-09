import ReleaseImage from './ReleaseImage'
import { useRef, useState } from 'react'
import { MAX_BANNER_FILE } from '../services/visualAssets'
import { PhotoIcon } from './icons'

export default function EventImagePicker({ value, onChange, onBusy }: { value: string; onChange(value: string): void; onBusy(value: boolean): void }) {
  const input = useRef<HTMLInputElement>(null), request = useRef(0)
  const [error, setError] = useState('')
  const read = async (file?: File) => {
    if (!file) return
    const id = ++request.current
    setError(''); onBusy(false)
    if (!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type) || !file.size || file.size > MAX_BANNER_FILE) { setError('Choose a PNG, JPG, WebP or GIF up to 5MB.'); return }
    onBusy(true)
    try {
      const url = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file) })
      await new Promise<void>((resolve, reject) => { const image = new Image(); image.onload = () => image.naturalWidth * image.naturalHeight <= 20000000 ? resolve() : reject(); image.onerror = reject; image.src = url })
      if (id === request.current) onChange(url)
    } catch { if (id === request.current) setError('Choose a valid image under 20 megapixels.') }
    finally { if (id === request.current) onBusy(false) }
  }
  return <div className="event-image-picker">{value ? <ReleaseImage name={value} alt="Event image preview"/> : <span className="event-image-placeholder"><PhotoIcon size={24}/></span>}<button type="button" onClick={() => input.current?.click()}>{value ? 'Replace image' : 'Add image'}</button>{value && <button type="button" onClick={() => { request.current++; onBusy(false); onChange(''); setError('') }}>Remove</button>}<input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="Event image" className="sr-only" onChange={e => { void read(e.target.files?.[0]); e.target.value = '' }} />{error && <p role="alert">{error}</p>}</div>
}
