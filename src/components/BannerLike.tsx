import { useContext } from 'react'
import { BannerLikes } from './bannerLikesContext'
import { HeartIcon } from './icons'
import ReactionBurst from './ReactionBurst'
import { useReactionBurst } from './useReactionBurst'

export default function BannerLike({ id, title }: { id: string; title: string }) {
  const context = useContext(BannerLikes)
  if (!context) return null
  const people = context.likes[id] ?? []
  return <LikeButton key={context.uid} title={title} active={people.includes(context.uid)}
    count={people.length} onToggle={() => context.toggle(id)} />
}

function LikeButton({ title, active, count, onToggle }: {
  title: string; active: boolean; count: number; onToggle(): void
}) {
  const { pulse, play, cancel } = useReactionBurst(425)
  return (
    <button type="button" className="banner-like" aria-pressed={active}
      aria-label={`Like ${title}, ${count} ${count === 1 ? 'like' : 'likes'}`}
      onClick={() => { if (active) cancel(); else play(); onToggle() }}>
      <span className="banner-like-icon"><HeartIcon size={15} aria-hidden="true" /></span>
      <span aria-hidden="true">Like</span><span className="banner-like-count" aria-hidden="true">{count}</span>
      {active && !!pulse && <ReactionBurst key={pulse} large />}
    </button>
  )
}
