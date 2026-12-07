import { useContext, type ReactNode } from 'react'
import { ProfileNavigation } from './profileNavigation'
/** A real button keeps profile navigation keyboard accessible and stops post-card click-through. */
export default function PersonLink({ uid, children, className = '', label }: { uid: string; children: ReactNode; className?: string; label?: string }) {
  const open = useContext(ProfileNavigation)
  if (uid === 'nxtu') return <span className={className}>{children}</span>
  return <button type="button" aria-label={label} onClick={event => { event.stopPropagation(); open(uid, event.currentTarget) }} className={`text-left hover:underline ${className}`}>{children}</button>
}
