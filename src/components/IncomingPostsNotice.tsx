import type { Person, Post } from '../types'
import Avatar from './Avatar'
import { BrandGlyph } from './BrandMark'
import { ArrowUpIcon } from './icons'

export default function IncomingPostsNotice({ posts, people, onJump }: {
  posts: readonly Post[]
  people: readonly Person[]
  onJump(): void
}) {
  const authors = [...new Set(posts.map(post => post.type === 'auto' || !post.authorUid ? 'nxtu' : post.authorUid))].slice(0, 3)
  const authorNames = authors.map(uid => uid === 'nxtu' ? 'NXTU' : people.find(person => person.uid===uid)?.displayName).filter(Boolean).join(', ')
  return (
    <div className="incoming-pill">
      <button type="button" className="key incoming-posts-key" aria-label="Jump to new posts" aria-describedby="incoming-post-authors" onClick={onJump}>
        <ArrowUpIcon size={17} />
        <span className="incoming-avatars" aria-hidden="true">
          {authors.map(uid => uid === 'nxtu' ? (
            <span key={uid} className="incoming-avatar incoming-system-avatar"><BrandGlyph white /></span>
          ) : (
            <span key={uid} className="incoming-avatar">
              <Avatar uid={uid} name={people.find(person => person.uid === uid)?.displayName ?? ''}
                size={22} />
            </span>
          ))}
        </span>
      </button>
      <span id="incoming-post-authors" className="sr-only">New posts from {authorNames}.</span>
    </div>
  )
}
