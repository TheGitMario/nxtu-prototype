import { publicAssetUrl } from '../services/publicAssetUrl'

/** User pictures remain fictional metadata; never fetch remote images in this demo. */
export default function ItemIcon({ icon = 'preset:badge', size = 20, still = false }: { icon?: string; size?: number; still?: boolean }) {
  if (icon === 'preset:coin') return <picture className="xcoin-art"><source media="(prefers-reduced-motion: reduce)" srcSet={publicAssetUrl('/art/xcoin-still.png')}/><img src={publicAssetUrl(still?'/art/xcoin-still.png':'/art/xcoin-original.gif')} alt="" width={size} height={size}/></picture>
  if (icon === 'preset:cane' || icon === 'preset:arena') return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" className="item-badge"><rect x="1.5" y="1.5" width="29" height="29" rx="8" fill={icon === 'preset:cane' ? '#D7263D' : '#E7AA00'} stroke="#0B0B0C" strokeWidth="2.5"/><path d="m16 8 2.3 5.7L24 16l-5.7 2.3L16 24l-2.3-5.7L8 16l5.7-2.3Z" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round"/></svg>
  return <span aria-hidden="true" className="inline-flex shrink-0 items-center justify-center font-semibold" style={{ minWidth: size, height: size, fontSize: icon.startsWith('badge:') ? 11 : size * .85 }}>{icon.startsWith('emoji:') ? icon.slice(6) : icon.startsWith('badge:') ? icon.slice(6) : icon === 'preset:star' ? '☆' : icon.startsWith('image:') ? '▧' : '◇'}</span>
}
