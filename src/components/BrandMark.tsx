import { publicAssetUrl } from '../services/publicAssetUrl'
export function BrandGlyph({ white = false, className }: { white?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 131.06 131.06" className={className} aria-hidden="true">
      <image href={publicAssetUrl(white ? '/art/x-team-white-original.svg' : '/art/x-team-black-original.svg')}
        width="374.28" height="131.06" />
    </svg>
  )
}

export default function BrandMark() {
  return <span className="brand-mark" aria-hidden="true">
    <BrandGlyph white className="brand-mark-dark" /><BrandGlyph className="brand-mark-light" />
  </span>
}
