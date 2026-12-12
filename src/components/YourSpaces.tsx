import type { SpaceDefinition } from '../types'
import ReleaseImage from './ReleaseImage'
import { coverArt, isLiveSpace, spaceSubtitle } from './spacePresentation'
import { FAVORITE_SPACES_MAX, spaceLabel } from '../services/favoriteSpaces'

/** Desktop Feed rail: the viewer's favorite Spaces (up to two), one click away. */
export default function YourSpaces({ spaces, onSpace, onUnstar, onSeeAll }: {
  spaces: SpaceDefinition[]; onSpace(id: string, opener: HTMLElement): void; onUnstar(id: string): void; onSeeAll(): void
}) {
  return <section aria-labelledby="your-spaces-title" className="your-spaces-card wg border border-line bg-card">
    <div className="your-spaces-head"><h2 id="your-spaces-title">Your spaces</h2><button type="button" onClick={onSeeAll}>See all</button></div>
    <p className="your-spaces-line">{spaces.length ? 'Your favorites, one click away' : `Star up to ${FAVORITE_SPACES_MAX} Spaces to keep them here.`}</p>
    {spaces.length > 0 && <ul>
      {spaces.map(space => <li key={space.id}>
        <button type="button" className="your-space-row" onClick={event => onSpace(space.id, event.currentTarget)}>
          <span className="your-space-thumb" aria-hidden="true">{coverArt[space.id] ? <ReleaseImage {...coverArt[space.id]} alt="" /> : null}</span>
          <span className="min-w-0"><strong>{spaceLabel(space)}{isLiveSpace(space.id) && <span className="your-space-live">Live</span>}</strong><span>{spaceSubtitle(space)}</span></span>
        </button>
        <button type="button" className="space-star" aria-pressed="true" aria-label={`Remove ${spaceLabel(space)} from favorites`} title="Remove from favorites" onClick={() => onUnstar(space.id)}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>
        </button>
      </li>)}
    </ul>}
    {!spaces.length && <button type="button" className="your-spaces-browse" onClick={onSeeAll}>Browse Spaces</button>}
  </section>
}
