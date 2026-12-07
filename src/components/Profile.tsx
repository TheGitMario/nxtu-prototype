import { GroupNavigation } from './groupNavigation'
import { useContext, useEffect, useRef, useState } from 'react'
import type { DemoData } from '../mock/mockData'
import type { Person } from '../types'
import { allPosts, allReplies, awardsFor, canSeePost, canSeeReply, profileCounters, trophyProgress, type SocialState, type SocialWorld } from '../services/socialState'
import { formatDay, lockState } from '../services/feedLogic'
import FullPage from './FullPage'
import ItemIcon from './ItemIcon'
import { TrophyMedal } from './TrophyMedal'
import Avatar from './Avatar'
import Body from './Body'
import { HeartIcon, CheckIcon, HighFiveIcon } from './icons'
import type { HeldItem } from './TopBar'
const labels: Record<string, string> = { servant_heart: 'Servant heart', grateful_mind: 'Grateful mind', kmf: 'KMF', was_there: 'Was there' }
export default function Profile({ data, world, state, person, viewer, items, opener, onClose, onPost, onThank, onNotice, onSearch, startTrophies = false, sourceScroll }: {
  sourceScroll?: number; active?: boolean; data: DemoData; world: SocialWorld; state: SocialState; person: Person; viewer: Person; items: HeldItem[]; opener: HTMLElement | null
  onSearch(query: string, opener: HTMLElement): void
  onSettings(opener: HTMLElement): void; onClose(): void; onLedger(opener: HTMLElement): void; onPost(id: string, opener: HTMLElement): void; onThank(uid: string, opener: HTMLElement): void; onNotice(text: string): void; startTrophies?: boolean
}) {
  const onGroup = useContext(GroupNavigation)
  const profile = data.profiles.find(item => item.uid === person.uid)!
  const own = viewer.uid === person.uid
  const [tab, setTab] = useState<'Story' | 'Posts' | 'Groups' | 'Trophies'>(startTrophies ? 'Trophies' : 'Story')
  const [filter, setFilter] = useState('all')
  const [photo, setPhoto] = useState(false)
  const [localClock] = useState(() => Date.now())
  const sectionRef = useRef<HTMLElement>(null)
  const previousTab = useRef(tab)
  useEffect(() => {
    if (previousTab.current !== tab) {
      const target = tab === 'Trophies' ? sectionRef.current?.closest('.full-page') : sectionRef.current
      target?.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
    previousTab.current = tab
  }, [tab, startTrophies])
  const counts = profileCounters(world, state, person.uid)
  const awards = awardsFor(world, state, person.uid)
  const shared = profile.into.filter(tag => data.profiles.find(item => item.uid === viewer.uid)?.into.includes(tag))
  const posts = allPosts(world, state).filter(post => canSeePost(world, post, viewer.uid)).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
  const story = posts.flatMap(post => {
    if (post.lock && !lockState(post.lock, { xcoin: 0, candy_cane: 0, arena_token: 0, ...Object.fromEntries(items.map(i=>[i.id,i.held])) }, items.find(item => item.id === 'candy_cane')?.held ?? 0).open) return []
    const rows: { id: string; at: string; category: string; text: string; postId?: string }[] = []
    if (post.authorUid === person.uid) rows.push({ id: post.id, at: post.publishedAt, category: post.thanks ? 'thanksGiven' : 'posts', text: post.thanks ? `Said thanks: ${post.body}` : post.body || post.auto?.headline || 'Posted on Feed', postId: post.id })
    if (post.thanks?.toUid === person.uid) rows.push({ id: `received-${post.id}`, at: post.publishedAt, category: 'thanksReceived', text: `Received thanks: ${post.body}`, postId: post.id })
    for (const reply of allReplies(world, state).filter(reply => reply.postId === post.id && reply.authorUid === person.uid && canSeeReply(post, reply, viewer))) rows.push({ id: reply.id, at: reply.publishedAt, category: reply.entry ? 'challengesTaken' : 'replies', text: `${reply.entry ? 'Took a challenge' : 'Replied'}: ${reply.body}`, postId: post.id })
    for (const [i, join] of state.joins.entries()) if (join.postId === post.id && (join.uid === person.uid || post.thanks?.toUid === person.uid)) rows.push({ id: `join-${i}`, at: join.publishedAt!, category: join.uid === person.uid ? 'thanksGiven' : 'thanksReceived', text: `${join.uid === person.uid ? 'Said thanks' : 'Received thanks'}: ${join.line}`, postId: post.id })
    return rows
  })
  const trophyStories = awards.map(award => ({ id: award.trophyId, at: award.awardedAt, category: 'trophy', text: `Unlocked ${data.trophies.find(trophy => trophy.id === award.trophyId)?.name}`, postId: undefined as string | undefined }))
  const rows = [...story, ...trophyStories].filter(row => filter === 'all' || row.category === filter).sort((a, b) => b.at.localeCompare(a.at))
  return <FullPage sourceScroll={sourceScroll} className="profile-page" onBack={onClose} opener={opener}>
    <div className="page-heading"><button type="button" className="page-back" onClick={tab === 'Trophies' && !startTrophies ? () => setTab('Story') : onClose} aria-label={tab === 'Trophies' ? 'Back from trophies' : 'Back from profile'}>‹</button>{tab === 'Trophies' ? <><h1>Trophies<span>.</span></h1><span className="page-caption">{data.trophies.length} in all · {own ? 'you have' : person.displayName.split(' ')[0] + ' has'} {awards.length}</span>{viewer.roles.includes('admin') && <button type="button" className="admin-text-action" onClick={() => onNotice('Trophy creation is a later build. No trophy was created.')}>+ New trophy</button>}</> : <><span className="profile-back-label">NXTU</span>{own && <button type="button" className="profile-edit" onClick={() => onNotice('Profile editing is a later build. Private details live in Orders and private details.')}>Edit</button>}</>}</div>
    <div className="profile-view"><div hidden={tab === 'Trophies'}><header className="profile-header border-b border-line pb-5">
      <div className="flex items-center gap-4"><button type="button" aria-label="View profile photo" onClick={() => setPhoto(open => !open)} className="grid size-20 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-page font-title text-2xl"><Avatar uid={person.uid} name={person.displayName} size={76} /></button><div className="min-w-0"><h1 className="profile-name leading-tight">{person.displayName}</h1><p className="mt-1 text-sm">{profile.roleTitle}</p><p className="mt-1 text-xs text-muted">{profile.city} · {new Intl.DateTimeFormat('en', { timeZone: profile.timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date(localClock))} local</p></div></div>
      {photo && <div className="mt-4 bg-page p-4 text-center"><Avatar uid={person.uid} name={person.displayName} size={160} alt={`Portrait of ${person.displayName}`} /><p className="mt-3 text-xs text-muted">Fictional portrait</p><button type="button" onClick={() => setPhoto(false)} className="mt-2 min-h-9 text-sm underline">Close photo</button></div>}
      <p className="mt-4 text-xs text-muted"><button type="button" onClick={event => onSearch(profile.house, event.currentTarget)} className="house-pill min-h-9 text-accent">House {profile.house}</button> · X-Teamer since {new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(profile.xteamerSince))}</p>
      {own ? <div className="profile-balance" aria-label="Private item balances">{items.filter(i => ['xcoin','candy_cane'].includes(i.id)).map(i => <span key={i.id} title={i.name}><ItemIcon still icon={i.icon} size={22}/><b>{i.held.toLocaleString('en-US')}</b><span className="sr-only"> {i.name}</span></span>)}<small>Only you see this</small></div> : <div className="profile-actions"><button type="button" onClick={() => onNotice('Message on Slack is simulated in this prototype. Nothing was sent.')} className="tactile-black">Message on Slack</button><button type="button" onClick={event => onThank(person.uid, event.currentTarget)} className="tactile-purple">Thank {person.displayName.split(' ')[0]}</button></div>}
    </header>
    <div className="profile-tags grid gap-4 py-5">{(['helpsWith', 'into'] as const).map(key => <section key={key}><h2 style={{ fontFamily: 'var(--font-label)' }} className="font-label text-[11px] tracking-wider">{key === 'helpsWith' ? 'Helps with' : 'Into'}</h2><div className="mt-2 flex flex-wrap gap-2">{profile[key].map(tag => <button type="button" key={tag} onClick={event => onSearch(tag, event.currentTarget)} className={`min-h-8 px-2 py-1 text-xs ${key === 'helpsWith' ? 'bg-purple/10 text-accent' : 'bg-line-soft'}`}>{tag}</button>)}</div></section>)}</div>
    {!own && shared.length > 0 && <p className="mb-4 text-xs text-muted">You’re both into {shared.join(' and ')}.</p>}
    <div className="value-counters grid grid-cols-3">{[{ key: 'thanksGiven', title: 'thanks given', value: 'Grateful mind', Icon: HighFiveIcon }, { key: 'thanksReceived', title: 'thanks received', value: 'Servant heart', Icon: HeartIcon }, { key: 'challengesTaken', title: 'challenges taken', value: 'KMF', Icon: CheckIcon }].map(({ key, title, value, Icon }) => <button type="button" key={key} onClick={() => { setTab('Story'); setFilter(key) }} className="flex flex-col items-center gap-1 px-1 py-4 hover:bg-page"><Icon size={18} /><span className="font-title text-[30px]">{counts[key]}</span><span className="text-[11px] text-muted">{title}</span><span className="value-label">{value}</span></button>)}</div>

    <button type="button" className="trophies-summary" onClick={() => setTab('Trophies')}><span className="trophy-preview">{awards.slice(0,3).map(award => <TrophyMedal key={award.trophyId} value={data.trophies.find(t => t.id === award.trophyId)?.value ?? 'kmf'} earned/>)}</span><span><strong>Trophies · {awards.length}</strong><small>Earned by doing; a few given at events ›</small></span></button>
    <div role="tablist" aria-label="Profile sections" onKeyDown={event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault(); const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button')]; const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length
      buttons[next].focus(); buttons[next].click()
    }} className="profile-tabs flex">{(['Story', 'Posts', 'Groups'] as const).map(label => <button type="button" role="tab" tabIndex={tab === label ? 0 : -1} aria-selected={tab === label} key={label} onClick={() => { setTab(label); setFilter('all') }} className={`min-h-11 flex-1 px-1 font-label text-[11px] uppercase ${tab === label ? 'bg-action text-on-action' : 'bg-card text-muted'}`}>{label}</button>)}</div>
    </div><section ref={sectionRef} role="tabpanel" aria-label={tab} className="scroll-mt-16 pt-4">
      {tab === 'Story' && <>{filter !== 'all' && <button type="button" onClick={() => setFilter('all')} className="mb-3 text-xs text-accent">Showing {filter.replace(/([A-Z])/g, ' $1').toLowerCase()} · Show all</button>}{rows.length ? <ol className="divide-y divide-line">{rows.map(row => <li key={row.id} className="profile-story-row"><span className="story-category">{row.category === 'challengesTaken' ? 'Play' : 'Community'}</span><div><p className="mb-1 text-[11px] text-muted">{formatDay(row.at)}</p><p className="text-sm leading-6"><Body text={row.text} people={data.people} /></p>{row.postId && <button type="button" onClick={event => onPost(row.postId!, event.currentTarget)} className="mt-1 min-h-8 text-xs text-accent hover:underline">Open thread</button>}</div></li>)}</ol> : <p className="py-4 text-sm text-muted">No visible activity in this part of the demo yet.</p>}</>}
      {tab === 'Posts' && <ul className="divide-y divide-line">{posts.filter(post => post.authorUid === person.uid).map(post => <li key={post.id} className="py-3"><button type="button" onClick={event => onPost(post.id, event.currentTarget)} className="w-full text-left text-sm leading-6 hover:underline"><span className="mb-1 block text-xs text-muted">{formatDay(post.publishedAt)} · {post.type}</span>{post.lock ? 'Locked post · open to check your items' : post.body.replace(/@\{([^}]+)\}/g, (_, uid: string) => data.people.find(person => person.uid === uid)?.displayName ?? 'someone')}</button></li>)}{!posts.some(post => post.authorUid === person.uid) && <li className="py-4 text-sm text-muted">No visible posts yet.</li>}</ul>}
      {tab === 'Groups' && <ul className="divide-y divide-line">{data.groups.filter(group => group.memberUids.includes(person.uid) && (group.access === 'open' || group.memberUids.includes(viewer.uid))).map(group => <li key={group.id} className="py-3 text-sm"><button className="min-h-11 text-left font-semibold text-accent" onClick={() => onGroup(group.id)}>{group.name}</button><p className="mt-1 text-xs text-muted">{group.about}</p></li>)}</ul>}
      {tab === 'Trophies' && <>{Object.entries(labels).map(([value, label]) => {
        const trophies = data.trophies.filter(trophy => trophy.value === value && (own || awards.some(award => award.trophyId === trophy.id)))
        return trophies.length > 0 && <section key={value} className="mb-5"><h2 style={{ fontFamily: 'var(--font-label)' }} className="mb-2 font-label text-xs">{label}</h2><ul className="divide-y divide-line">{trophies.map(trophy => { const award = awards.find(item => item.trophyId === trophy.id); const progress = trophyProgress(world, state, person.uid, trophy)
          return <li key={trophy.id} className="trophy-list-row"><TrophyMedal value={value} earned={!!award}/><div className="min-w-0"><p className="text-sm font-semibold">{trophy.name}{trophy.kind === 'given' && <span className="trophy-given">Given</span>}</p><p className="mt-1 text-xs text-muted">{data.people.filter(p => awardsFor(world, state, p.uid).some(a => a.trophyId === trophy.id)).length} have it</p></div>{award ? <span className="trophy-status trophy-owned" title={`Unlocked ${formatDay(award.awardedAt)}`}>✓ {own ? 'Yours' : 'Unlocked'}</span> : trophy.threshold ? <span className="trophy-status" aria-label={`${progress} of ${trophy.threshold}`}>{progress}/{trophy.threshold}</span> : null}</li> })}</ul></section>
      })}</>}
    </section></div>
  </FullPage>
}
