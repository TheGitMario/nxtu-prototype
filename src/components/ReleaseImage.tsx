import type { CSSProperties, ImgHTMLAttributes, Ref } from 'react'
import releaseManifest from '../../public/full-release/manifest.json'
import landingManifest from '../../public/landing/manifest.json'
import { publicAssetUrl } from '../services/publicAssetUrl'

const byStem = (file: string) => file.slice(0, file.lastIndexOf('.'))
const releaseAssets = new Map(releaseManifest.images.map(asset => [byStem(asset.file), asset]))
const landingAssets = new Map(landingManifest.map(asset => [byStem(asset.file), asset]))

type ImageProps = Pick<ImgHTMLAttributes<HTMLImageElement>, 'onLoad' | 'onError' | 'draggable' | 'width' | 'height' | 'style'> & {
  name: string; alt?: string; className?: string; imgClassName?: string; landing?: boolean; priority?: boolean
  imageRef?: Ref<HTMLImageElement>; animatedSrc?: string; objectPosition?: string
}

/** Manifest artwork and the existing local or uploaded artwork used by the preview. */
export default function ReleaseImage({ name, alt, className, imgClassName, landing = false, priority = false, imageRef,
  animatedSrc, objectPosition, style, width, height, ...props }: ImageProps) {
  const asset = (landing ? landingAssets : releaseAssets).get(name)
  if (!asset && !name.startsWith('/art/') && !name.startsWith('data:image/')) return null
  const url = (file: string) => `${import.meta.env.BASE_URL}${landing ? 'landing' : 'full-release'}/${file}`
  const candidates = (ext: string) => asset?.web_files.filter(file => file.endsWith(ext)).map((file, index) => `${url(file)} ${index + 1}x`).join(', ')
  const webp = asset?.web_files.find(file => file.endsWith('.webp')) ?? asset?.web_files[0]
  const avif = candidates('.avif')
  const desktop = asset && ('focal' in asset ? asset.focal : asset.focal_desktop)
  const phone = asset && 'focal_phone' in asset ? asset.focal_phone : desktop
  const description = alt ?? (asset?.alt === '(decorative)' ? '' : asset?.alt) ?? ''
  const position = objectPosition ?? (desktop ? 'var(--release-image-focal, ' + desktop + ')' : undefined)
  const image = <img {...props} ref={imageRef} className={asset ? imgClassName : [className,imgClassName].filter(Boolean).join(' ')}
    src={animatedSrc ? publicAssetUrl(animatedSrc) : webp ? url(webp) : publicAssetUrl(name)}
    srcSet={animatedSrc ? undefined : candidates('.webp')} alt={description}
    width={width ?? asset?.w} height={height ?? asset?.h} style={{ objectPosition:position, ...style }}
    loading={priority ? 'eager' : 'lazy'} decoding="async"/>
  if (!asset) return image
  return <picture className={className} style={{ '--release-image-desktop': desktop, '--release-image-phone': phone } as CSSProperties}>
    {avif && <source type="image/avif" srcSet={avif} media={animatedSrc ? '(prefers-reduced-motion: reduce)' : undefined}/>}
    {animatedSrc && webp && <source type="image/webp" srcSet={candidates('.webp')} media="(prefers-reduced-motion: reduce)"/>}
    {image}
  </picture>
}
