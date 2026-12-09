import ReleaseImage from './ReleaseImage'

const tiles: Record<string, { color: string; glyph: string }> = {
  cane: { color:'#D7263D', glyph:'m16 8 2.3 5.7L24 16l-5.7 2.3L16 24l-2.3-5.7L8 16l5.7-2.3Z' },
  arena: { color:'#E7AA00', glyph:'m16 8 2.3 5.7L24 16l-5.7 2.3L16 24l-2.3-5.7L8 16l5.7-2.3Z' },
  key: { color:'#158C82', glyph:'M18 8a5 5 0 0 0-4 8l-6 6v3h3v-3h3v-3l2-2a5 5 0 1 0 2-9Zm2 4h.1' },
  ticket: { color:'#C74280', glyph:'M7 10h18v4a2 2 0 0 0 0 4v4H7v-4a2 2 0 0 0 0-4Zm12 1v2m0 3v1m0 3v1' },
  star: { color:'#3569C8', glyph:'m16 7 2.7 5.7 6.3.9-4.5 4.4 1.1 6.1-5.6-2.9-5.6 2.9 1.1-6.1L7 13.6l6.3-.9Z' },
  shard: { color:'#743DC5', glyph:'m16 6 6 7 1 5-7 8-7-8 1-5Zm0 0v20m-6-13 6 4 6-4' },
  stamp: { color:'#B8601F', glyph:'M7 8h18v16H7Zm4 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0Zm8 0h6' },
  sticker: { color:'#247C5E', glyph:'M8 8h16v10l-6 6H8Zm10 16v-6h6' },
}

/** Icons are paired with text labels. Fictional external image URLs remain metadata. */
export default function ItemIcon({ icon = 'preset:badge', size = 20, still = true }: { icon?: string; size?: number; still?: boolean }) {
  if (icon === 'preset:coin') return <ReleaseImage name="item-x-coin" className="xcoin-art" alt="" priority width={size} height={size}
    animatedSrc={still ? undefined : '/art/xcoin-original.gif'}/>
  const tile = icon.startsWith('preset:') ? tiles[icon.slice(7)] : undefined
  if (tile) return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" className="item-badge">
    <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill={tile.color} stroke="#0B0B0C" strokeWidth="2.5"/>
    <path d={tile.glyph} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
  const image = icon.startsWith('image:') ? icon.slice(6) : ''
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(image)) return <ReleaseImage name={image} landing={image === 'row-welcome-kit'} alt="" width={size} height={size} className="item-image"/>
  return <span aria-hidden="true" className="inline-flex shrink-0 items-center justify-center font-semibold"
    style={{ minWidth:size, height:size, fontSize:icon.startsWith('badge:') ? 11 : size*.85 }}>
    {icon.startsWith('emoji:') ? icon.slice(6) : icon.startsWith('badge:') ? icon.slice(6) : image ? '▧' : '◇'}
  </span>
}
