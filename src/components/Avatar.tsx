import ReleaseImage from './ReleaseImage'
import { useState, type CSSProperties } from 'react'
import { avatarAssetFor } from '../services/avatarAssets'
import { initials } from '../services/feedLogic'
import { PeopleIcon } from './icons'

/** Fictional identities use bundled portraits. Initials are reserved for empty or failed images. */
export default function Avatar({ uid, name, size = 40, alt = '', className = '', title }: {
  uid: string; name: string; size?: number; alt?: string; className?: string; title?: string
}) {
  const src = avatarAssetFor(uid)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  return <span className={`person-avatar ${className}`} data-avatar-uid={uid} title={title}
    aria-hidden={alt === '' || undefined} style={{ '--avatar-size': `${size}px` } as CSSProperties}>
    {src && src !== failedSrc
      ? <ReleaseImage name={src} alt={alt} width={size} height={size} priority
          objectPosition={src.startsWith('persona-') ? '50% 30%' : undefined} onError={() => setFailedSrc(src)}/>
      : <span role={alt ? 'img' : undefined} aria-label={alt || undefined}>{name ? initials(name) : <PeopleIcon size={14} />}</span>}
  </span>
}
