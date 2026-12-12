import { isAdministrator } from '../services/permissions'
import ReleaseImage from './ReleaseImage'
import { useEffect, useRef, useState } from 'react'
import type { DemoData } from '../mock/mockData'
import type { Person, SpaceSubmission } from '../types'
import { canSubmitSpace, returnedSubmissions, submissionsFor, type SocialState } from '../services/socialState'
import SpaceSubmissions from './SpaceSubmissions'
import { coverArt, spaceSubtitle } from './spacePresentation'
import { FAVORITE_SPACES_MAX, sortFavoritesFirst, spaceLabel } from '../services/favoriteSpaces'
import ExternalQuickLink from './ExternalQuickLink'
import { PersonIcon, PeopleIcon as GroupIcon, TrophyIcon, HandshakeIcon } from './icons'


export default function Hub({ active, data, viewer, state, onSpace, onPeople, onGroups, onAchievements, onRefer, onNotice, onSubmit, favoriteIds = [], onToggleFavorite, focusFavorite = 0 }: {
  favoriteIds?: string[]; onToggleFavorite?(spaceId: string): void
  /** Bumped by the Feed's ★ Favorites chip: scroll to the first starred Space and focus it. */
  focusFavorite?: number
  active: boolean; data: DemoData; viewer: Person; state: SocialState; onSpace(id: string, opener: HTMLElement): void; onPeople(): void; onGroups(): void; onAchievements(): void; onRefer(): void; onNotice(text: string): void
  onSubmit(input: Omit<SpaceSubmission, 'id' | 'uid' | 'status'>, key: string, revisionId?: string): string | null
}) {
  const [all, setAll] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!focusFavorite) return
    let frame = 0, timer = 0
    // Two frames: let the route change and its scroll restore finish first.
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => {
      const wrap = root.current?.querySelector<HTMLElement>('.space-card-wrap[data-favorite]')
      const target = wrap ?? root.current?.querySelector<HTMLElement>('#spaces-title')
      if (!target) return
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      target.scrollIntoView({ block: wrap ? 'center' : 'start', behavior: reduced ? 'auto' : 'smooth' })
      if (wrap) {
        wrap.querySelector<HTMLElement>('.space-card')?.focus({ preventScroll: true })
        wrap.classList.add('is-arrived')
        timer = window.setTimeout(() => wrap.classList.remove('is-arrived'), 1600)
      }
    }) })
    return () => { cancelAnimationFrame(frame); clearTimeout(timer) }
  }, [focusFavorite])
  const pending = submissionsFor(data,state).filter(submission => !state.reviews[submission.id] && (submission.uid === viewer.uid || isAdministrator(viewer)))
  // Keep the fixture/service contracts intact; this is the requested Hub presentation order.
  const order = ['vault', 'standin-0', 'xforest', 'standin-1', 'standin-2', 'standin-3']
  const ordered = [...data.spaces].sort((a, b) => (order.indexOf(a.id) < 0 ? order.length : order.indexOf(a.id)) - (order.indexOf(b.id) < 0 ? order.length : order.indexOf(b.id)))
  // Starred Spaces (up to two) come first, so phone Hub needs no extra section for them.
  const spaces = sortFavoritesFirst(ordered, favoriteIds)
  const unreadGroups = data.groups.filter(group => group.memberUids.includes(viewer.uid) && group.hasNewFor.includes(viewer.uid)).length
  return <div ref={root} className="hub-view">
    {active && <><h1 className="screen-title hub-title">Hub.</h1><h1 className="spaces-title sr-only">Spaces</h1></>}
    <section aria-labelledby="quick-links" className="quick-links-panel"><div className="section-heading"><h2 id="quick-links">Quick links</h2><button type="button" className="text-accent text-sm font-semibold" onClick={() => onNotice(isAdministrator(viewer) ? 'Quick link editing is a later build.' : 'Admins pick Quick links. Editing is a later build.')}>Edit</button></div><div className="quick-links-grid">
      {data.quickLinks.map(link => <ExternalQuickLink key={link.label} label={link.label} target={link.target} mobile />)}
    </div></section>
    <nav aria-label="Hub destinations" className="hub-destinations">
      {['People', 'Groups', 'Achievements', 'Refer'].map((name, index) => <button key={name} type="button" onClick={[onPeople, onGroups, onAchievements, onRefer][index]} className="hub-link hub-destination border border-line bg-card text-sm font-semibold"><span className="destination-icon">{index === 0 ? <PersonIcon size={20} /> : index === 1 ? <GroupIcon size={20} /> : index === 2 ? <TrophyIcon size={20} /> : <HandshakeIcon size={20} />}</span>{index === 1 && unreadGroups > 0 && <span className="destination-count" aria-label={`${unreadGroups} groups with unread activity`}>{unreadGroups}</span>}{name}</button>)}
    </nav>
    <section aria-labelledby="spaces-title"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 id="spaces-title" className="section-label">Spaces</h2><button type="button" onClick={() => setAll(value => !value)} className="min-h-11 text-sm font-semibold text-accent">{all ? 'Show selection' : 'See all'}</button></div>
      <div className="spaces-grid">
        {spaces.slice(0, all ? undefined : 6).map(space => { const starred = favoriteIds.includes(space.id); return <div key={space.id} className="space-card-wrap" data-favorite={starred || undefined}>
          <button type="button" onClick={event => onSpace(space.id, event.currentTarget)} data-space-id={space.id} className="space-card overflow-hidden border border-line bg-card text-left">
          <div className="space-cover" aria-hidden="true">{coverArt[space.id] ? <ReleaseImage {...coverArt[space.id]} alt=""/> : <span className="font-title text-3xl">{space.name}</span>}</div>
          <div className="space-card-copy"><span className="space-card-title">{spaceLabel(space)}{['standin-1','standin-2'].includes(space.id) && <span className="space-live-dot" aria-label="Seasonal Space" />}</span><p>{spaceSubtitle(space)}</p></div>
          </button>
          {onToggleFavorite && <button type="button" className="space-star" aria-pressed={starred} aria-label={starred ? `Remove ${spaceLabel(space)} from favorites` : `Add ${spaceLabel(space)} to favorites`}
            title={starred ? 'Remove from favorites' : `Add to favorites (up to ${FAVORITE_SPACES_MAX})`} onClick={() => onToggleFavorite(space.id)}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill={starred ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>
          </button>}
        </div> })}
      </div>
      {canSubmitSpace(viewer) && <SpaceSubmissions active={active} showAdd={all} pending={pending} returned={returnedSubmissions(data,state,viewer.uid)} onSubmit={onSubmit} />}
    </section>
  </div>
}
