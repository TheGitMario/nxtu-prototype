import { isAdministrator } from '../services/permissions'
import ReleaseImage from './ReleaseImage'
import { useState } from 'react'
import type { DemoData } from '../mock/mockData'
import type { Person, SpaceSubmission } from '../types'
import { canSubmitSpace, returnedSubmissions, submissionsFor, type SocialState } from '../services/socialState'
import SpaceSubmissions from './SpaceSubmissions'
import ExternalQuickLink from './ExternalQuickLink'
import { PersonIcon, PeopleIcon as GroupIcon, TrophyIcon, HandshakeIcon } from './icons'

const coverArt: Record<string,{ name:string; landing?:boolean; imgClassName?:string; className?:string }> = {
  vault:{name:'/art/reference-vault.jpg'}, xforest:{name:'space-xforest-cover',className:'pixel-art'},
  'standin-0':{name:'space-x-academy-banner',imgClassName:'academy-cover-art'},
  'standin-1':{name:'event-secret-santa-banner'}, 'standin-2':{name:'row-arena',landing:true},
  'standin-3':{name:'row-xhq-live',landing:true},
}

export default function Hub({ active, data, viewer, state, onSpace, onPeople, onGroups, onAchievements, onRefer, onNotice, onSubmit }: {
  active: boolean; data: DemoData; viewer: Person; state: SocialState; onSpace(id: string, opener: HTMLElement): void; onPeople(): void; onGroups(): void; onAchievements(): void; onRefer(): void; onNotice(text: string): void
  onSubmit(input: Omit<SpaceSubmission, 'id' | 'uid' | 'status'>, key: string, revisionId?: string): string | null
}) {
  const [all, setAll] = useState(false)
  const pending = submissionsFor(data,state).filter(submission => !state.reviews[submission.id] && (submission.uid === viewer.uid || isAdministrator(viewer)))
  // Keep the fixture/service contracts intact; this is the requested Hub presentation order.
  const order = ['vault', 'standin-0', 'xforest', 'standin-1', 'standin-2', 'standin-3']
  const spaces = [...data.spaces].sort((a, b) => (order.indexOf(a.id) < 0 ? order.length : order.indexOf(a.id)) - (order.indexOf(b.id) < 0 ? order.length : order.indexOf(b.id)))
  const subtitles: Record<string, string> = { vault: 'Spend your X-Coins', 'standin-0': 'Courses and practice', xforest: 'Plant real trees', 'standin-1': 'Sign-ups close Dec 10', 'standin-2': 'Live Dec 1 to 20', 'standin-3': 'Next show Thu 20:00' }
  const unreadGroups = data.groups.filter(group => group.memberUids.includes(viewer.uid) && group.hasNewFor.includes(viewer.uid)).length
  return <div className="hub-view">
    {active && <><h1 className="screen-title hub-title">Hub.</h1><h1 className="spaces-title sr-only">Spaces</h1></>}
    <section aria-labelledby="quick-links" className="quick-links-panel"><div className="section-heading"><h2 id="quick-links">Quick links</h2><button type="button" className="text-accent text-sm font-semibold" onClick={() => onNotice(isAdministrator(viewer) ? 'Quick link editing is a later build.' : 'Admins pick Quick links. Editing is a later build.')}>Edit</button></div><div className="quick-links-grid">
      {data.quickLinks.map(link => <ExternalQuickLink key={link.label} label={link.label} target={link.target} mobile />)}
    </div></section>
    <nav aria-label="Hub destinations" className="hub-destinations">
      {['People', 'Groups', 'Achievements', 'Refer'].map((name, index) => <button key={name} type="button" onClick={[onPeople, onGroups, onAchievements, onRefer][index]} className="hub-link hub-destination border border-line bg-card text-sm font-semibold"><span className="destination-icon">{index === 0 ? <PersonIcon size={20} /> : index === 1 ? <GroupIcon size={20} /> : index === 2 ? <TrophyIcon size={20} /> : <HandshakeIcon size={20} />}</span>{index === 1 && unreadGroups > 0 && <span className="destination-count" aria-label={`${unreadGroups} groups with unread activity`}>{unreadGroups}</span>}{name}</button>)}
    </nav>
    <section aria-labelledby="spaces-title"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 id="spaces-title" className="section-label">Spaces</h2><button type="button" onClick={() => setAll(value => !value)} className="min-h-11 text-sm font-semibold text-accent">{all ? 'Show selection' : 'See all'}</button></div>
      <div className="spaces-grid">
        {spaces.slice(0, all ? undefined : 6).map(space => <button type="button" key={space.id} onClick={event => onSpace(space.id, event.currentTarget)} data-space-id={space.id} className="space-card overflow-hidden border border-line bg-card text-left">
          <div className="space-cover" aria-hidden="true">{coverArt[space.id] ? <ReleaseImage {...coverArt[space.id]} alt=""/> : <span className="font-title text-3xl">{space.name}</span>}</div>
          <div className="space-card-copy"><span className="space-card-title">{space.id === 'vault' ? 'Vault' : space.name}{['standin-1','standin-2'].includes(space.id) && <span className="space-live-dot" aria-label="Seasonal Space" />}</span><p>{subtitles[space.id] ?? (space.fictionalSubmission ? 'Community app preview' : 'Explore this Space')}</p></div>
        </button>)}
      </div>
      {canSubmitSpace(viewer) && <SpaceSubmissions active={active} showAdd={all} pending={pending} returned={returnedSubmissions(data,state,viewer.uid)} onSubmit={onSubmit} />}
    </section>
  </div>
}
