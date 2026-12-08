import type { CSSProperties } from 'react'
import manifest from '../../../public/landing/manifest.json'

const assets = new Map(manifest.map(asset => [asset.file, asset]))
const assetUrl = (file: string) => `${import.meta.env.BASE_URL}landing/${file}`

export default function LandingImage({ file, className, decorative, priority = false, desktopOnly = false }: {
  file: string
  className?: string
  decorative?: boolean
  priority?: boolean
  desktopOnly?: boolean
}) {
  const asset = assets.get(file)
  if (!asset) throw new Error(`Unknown landing asset: ${file}`)

  const webp = asset.web_files.filter(path => path.endsWith('.webp'))
  const avif = asset.web_files.filter(path => path.endsWith('.avif'))
  const candidates = (files: string[]) => files.map((path, index) => `${assetUrl(path)} ${index + 1}x`).join(', ')
  const media = desktopOnly ? '(min-width: 768px)' : undefined

  return <picture className={className} style={{
    '--focal-desktop': asset.focal_desktop,
    '--focal-phone': asset.focal_phone ?? asset.focal_desktop,
  } as CSSProperties}>
    {!!avif.length && <source type="image/avif" media={media} srcSet={candidates(avif)} />}
    {!!webp.length && <source type="image/webp" media={media} srcSet={candidates(webp)} />}
    <img
      src={desktopOnly ? undefined : assetUrl(webp[0] ?? asset.web_files[0])}
      alt={decorative ? '' : asset.alt}
      width={asset.w}
      height={asset.h}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
    />
  </picture>
}
