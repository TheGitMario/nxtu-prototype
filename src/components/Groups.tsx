import { isAdministrator } from '../services/permissions'
import Avatar from './Avatar'
import { useId, useState, type ReactNode } from 'react'
import type { Group, Person } from '../types'
import { canReadGroup, isClosed, manages, type GroupAction, type GroupDraft } from '../services/community'
import { initials } from '../services/feedLogic'
import PersonLink from './PersonLink'
import { SearchIcon, LockIcon } from './icons'
import Sheet from './Sheet'
import MobileComposeKey from './MobileComposeKey'
import SearchHighlight from './SearchHighlight'
import { searchKey } from '../services/search'

const button = 'min-h-11 rounded-xl border border-line bg-card px-3 text-sm font-semibold'
const field = 'mt-1 w-full rounded-xl border border-line bg-page p-3 text-sm'
export function GroupForm({ group, tags, onClose, onSave, opener }: { group?: Group; tags: string[]; opener: HTMLElement | null; onClose(): void; onSave(draft: GroupDraft): string | null }) {
  const [draft, setDraft] = useState<GroupDraft>({ name: group?.name ?? '', about: group?.about ?? '', tags: group?.tags ?? [], access: group?.access ?? 'open', lifetime: group?.lifetime ?? 'forever', goal: group?.goal ?? '', endsAt: group?.endsAt ?? null, picture: group?.picture ?? '' })
  const [error, setError] = useState('')
  return <Sheet title={group ? 'Edit group' : 'Start a group'} returnFocus={opener} onClose={onClose}><form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); setError(onSave(draft) ?? '') }}>
    <label className="text-sm">Name<input required maxLength={80} value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} className={field} /></label>
    <label className="text-sm">About<textarea required maxLength={1000} value={draft.about} onChange={e => setDraft({ ...draft, about: e.target.value })} className={field} /></label>
    <label className="text-sm">Picture link (optional, fictional .example)<input type="url" value={draft.picture} onChange={e => setDraft({ ...draft, picture: e.target.value })} className={field} /></label>
    <label className="text-sm">Tags (up to 3, separated by commas)<input list="group-tags" value={draft.tags.join(',')} onChange={e => setDraft({ ...draft, tags: e.target.value.split(',') })} className={field} /><datalist id="group-tags">{tags.map(t => <option key={t} value={t} />)}</datalist></label>
    <label className="text-sm">Who can join<select value={draft.access} onChange={e => setDraft({ ...draft, access: e.target.value as Group['access'] })} className={field}><option value="open">Anyone</option><option value="invite_only">Invite only</option></select></label>
    <label className="text-sm">How long<select value={draft.lifetime} onChange={e => setDraft({ ...draft, lifetime: e.target.value as Group['lifetime'] })} className={field}><option value="forever">Forever</option><option value="until_date">Until a date</option><option value="until_goal">Until a goal</option></select></label>
    {draft.lifetime === 'until_date' && <label className="text-sm">End date (UTC)<input required type="datetime-local" value={draft.endsAt?.slice(0,16) ?? ''} onChange={e => setDraft({ ...draft, endsAt: e.target.value ? `${e.target.value}:00Z` : null })} className={field} /></label>}
    {draft.lifetime === 'until_goal' && <label className="text-sm">The goal<input required value={draft.goal} onChange={e => setDraft({ ...draft, goal: e.target.value })} className={field} /></label>}
    <p className="text-xs text-muted">Fictional, session-only group. Picture links are stored without loading external images.</p>{error && <p role="alert" className="text-sm text-red">{error}</p>}<button className="primary-button min-h-11 px-4" type="submit">{group ? 'Save group' : 'Start group'}</button>
  </form></Sheet>
}
export function GroupsDirectory({ groups, viewer, onOpen, onAction, onStart, onBack }: { groups: Group[]; viewer: Person; onOpen(id: string): void; onAction(group: Group, action: GroupAction): void; onStart(opener: HTMLElement): void; onBack(): void }) {
  const [query,setQuery] = useState('')
  const terms = searchKey(query).split(/\s+/).filter(Boolean)
  const visible = groups.filter(group => terms.every(term => searchKey(`${group.name} ${group.about} ${(group.tags ?? []).join(' ')}`).includes(term)))
  const sections = [{ title:'Yours',rows:visible.filter(g => g.memberUids.includes(viewer.uid)) },{ title:'More groups',rows:visible.filter(g => !g.memberUids.includes(viewer.uid)).sort((a,b) => Number(isClosed(a)) - Number(isClosed(b))) }]
  return <section className="groups-directory"><header className="directory-heading"><button type="button" className="directory-back fr-back" aria-label="Back to Hub" onClick={onBack}>‹</button><h1 className="screen-title">Groups<span className="sheet-title-stop">.</span></h1><button type="button" className="primary-button directory-start" onClick={e => onStart(e.currentTarget)}>+ Start one</button></header>
    <label className="directory-find"><SearchIcon size={18}/><span className="sr-only">Find a group</span><input aria-label="Find a group" placeholder="Find a group" value={query} onChange={e => setQuery(e.target.value)}/></label>
    {sections.map(section => <section key={section.title} className="group-directory-section" aria-label={section.title}><h2 className="section-label">{section.title}{section.title === 'Yours' && ` · ${section.rows.length}`}</h2>{section.rows.length ? <ul className="group-directory-list">{section.rows.map((group,index) => {
      const closed = isClosed(group), member = group.memberUids.includes(viewer.uid)
      return <li key={group.id} className="group-directory-row" data-group={group.id}><button type="button" className="group-directory-open" onClick={() => onOpen(group.id)}><span className={`group-badge group-badge-${index % 3}`}>{group.badge ?? initials(group.name).slice(0,2)}</span><span className="group-directory-copy"><span className="group-directory-title"><SearchHighlight text={group.name} query={query}/></span><span className="group-card-badges">{group.lifetime === 'until_goal' && <span className="group-goal-badge">{closed && group.closedHow === 'goal' ? 'Goal reached' : 'Goal group'}</span>}{group.access === 'invite_only' && <span className="group-invite-badge"><LockIcon size={10}/>Invite only</span>}{member && group.hasNewFor.includes(viewer.uid) && <span className="group-unread" aria-label="Unread activity"/>}</span><span className="group-directory-meta">{group.memberUids.length} members{closed ? ' · Closed · Read only' : group.lifetime === 'until_goal' ? ' · Until the goal is reached' : group.endsAt ? ` · Until ${new Intl.DateTimeFormat('en',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(group.endsAt))}` : ''}</span>{!!group.tags?.length && <span className="group-directory-tags">{group.tags.map(tag => <span key={tag}><SearchHighlight text={tag} query={query}/></span>)}</span>}</span></button>
        {!closed && <button type="button" className={member ? 'directory-group-joined' : 'directory-group-join tactile-black'} onClick={() => member ? onAction(group,'leave') : group.access === 'open' || group.invitedUids?.includes(viewer.uid) ? onAction(group,'join') : onOpen(group.id)}>{member ? 'Joined · Leave' : group.access === 'open' || group.invitedUids?.includes(viewer.uid) ? 'Join' : 'View'}</button>}
      </li>
    })}</ul> : <p className="directory-empty">{query ? 'No matching groups.' : section.title === 'Yours' ? 'Join a group to see it here.' : 'You’ve found them all.'}</p>}</section>)}
  </section>
}

export function GroupDetail({ group, viewer, people, children, events, onBack, onCompose, onAction, onEdit, onNotice }: { group: Group; viewer: Person; people: Person[]; children: ReactNode; events: ReactNode; onBack(): void; onCompose(opener: HTMLElement): void; onAction(action: GroupAction, target?: string): void; onEdit(opener: HTMLElement): void; onNotice(text: string): void }) {
  const [tab, setTab] = useState('Posts'), [menu, setMenu] = useState(false), [manage, setManage] = useState(false), [target, setTarget] = useState(''), [confirm, setConfirm] = useState<GroupAction | null>(null)
  const id = useId()
  const member = group.memberUids.includes(viewer.uid), readable = canReadGroup(group, viewer), closed = isClosed(group), manager = manages(group, viewer)
  const lead = people.find(p => p.uid === group.managerUid)
  const messageLead = <button type="button" className="group-message-lead tactile-black" onClick={() => onNotice(`Message ${lead?.displayName ?? 'the group lead'} on Slack is simulated. Nothing was sent.`)}>Message {lead?.displayName.split(' ')[0] ?? 'group lead'} on Slack</button>
  return <section className="group-detail"><button type="button" className="group-back" onClick={onBack}>‹ All groups</button>
    <header className="group-detail-card"><span className="group-detail-badge">{group.badge ?? initials(group.name).slice(0,2)}</span><h1>{group.name}</h1>
      <div className="group-card-badges">{group.access === 'invite_only' && <span className="group-invite-badge"><LockIcon size={10}/>Invite only</span>}{group.lifetime === 'until_goal' && <span className="group-goal-badge">{closed && group.closedHow === 'goal' ? 'Goal reached' : 'Goal group'}</span>}</div>
      <p className="group-about">{group.about}</p><div className="group-detail-tags">{group.tags?.map(tag => <span key={tag}>{tag}</span>)}</div>
      {group.goal && <p className="group-goal"><strong>{closed && group.closedHow === 'goal' ? 'Goal reached:' : 'Our goal:'}</strong> {group.goal}{!closed && ' The group closes when the goal is reached.'}</p>}
      <p className="group-lifecycle">{group.memberUids.length} members · {group.access === 'open' ? 'Open group' : 'Invite only'} · {closed ? `Closed · ${group.closedHow === 'goal' ? 'Goal reached' : 'Read only'}` : group.lifetime === 'forever' ? 'Here to stay' : group.lifetime === 'until_goal' ? 'Until the goal is reached' : `Until ${new Intl.DateTimeFormat('en',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(group.endsAt!))}`}</p>
      <p className="group-lead">Run by <PersonLink uid={group.managerUid} className="text-accent">{lead?.displayName}</PersonLink>{group.managerUids?.filter(uid => uid !== group.managerUid).map(uid => <span key={uid}>, <PersonLink uid={uid} className="text-accent">{people.find(p => p.uid === uid)?.displayName}</PersonLink></span>)}</p>
      <div className="group-detail-actions">{readable && messageLead}{!closed && (member ? <><button type="button" className={button} aria-expanded={menu} onClick={() => setMenu(!menu)}>✓ Joined ▾</button>{menu && <><button type="button" className={button} onClick={() => onAction('mute')}>{group.mutedUids?.includes(viewer.uid) ? 'Unmute' : 'Mute'}</button><button type="button" className={button} onClick={() => onAction('leave')}>Leave group</button></>}</> : group.access === 'open' || group.invitedUids?.includes(viewer.uid) ? <button type="button" className="primary-button min-h-11 px-4 text-sm" onClick={() => onAction('join')}>Join group</button> : null)}{isAdministrator(viewer) && <button type="button" className={button} onClick={() => setConfirm('remove')}>Remove group</button>}{manager && !closed && <button type="button" className={button} aria-expanded={manage} onClick={() => setManage(!manage)}>Manage group ⋯</button>}</div>
      {manager && manage && !closed && <div className="group-manager-tools mt-3 flex flex-col gap-3 rounded-xl bg-page p-3"><div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={e => onEdit(e.currentTarget)}>Edit group</button><button type="button" className={button} onClick={() => setConfirm(group.lifetime === 'until_goal' ? 'goal' : 'close')}>{group.lifetime === 'until_goal' ? 'We reached the goal' : 'Close it'}</button></div><label className="text-sm">Invite people / Managers<select className={field} value={target} onChange={e => setTarget(e.target.value)}><option value="">Choose a fictional person</option>{people.map(p => <option key={p.uid} value={p.uid}>{p.displayName}</option>)}</select></label><div className="flex flex-wrap gap-2"><button type="button" disabled={!target} className={button} onClick={() => onAction('invite',target)}>Invite person</button><button type="button" disabled={!target} className={button} onClick={() => onAction('manager',target)}>Make lead manager</button></div></div>}
      {confirm && <div role="alert" className="mt-3 rounded-xl border border-line p-3"><p className="text-sm">{confirm === 'remove' ? 'Remove this group and hide its content for this session?' : 'Close this group permanently for this session? Everything stays readable. No new posts, replies, reactions or joins.'}</p><div className="mt-3 flex gap-3"><button type="button" className={button} onClick={() => { onAction(confirm); setConfirm(null) }}>{confirm === 'remove' ? 'Confirm removal' : 'Confirm close'}</button><button type="button" className={button} onClick={() => setConfirm(null)}>Keep open</button></div></div>}
    </header>
    {!readable ? <section className="group-private-gate"><LockIcon size={28}/><h2>Only members see what’s inside</h2><p>Posts, events and the member list. {lead?.displayName.split(' ')[0] ?? 'The lead'} adds people.</p>{messageLead}</section> : <>
      <div role="tablist" aria-label="Group sections" className="group-tabs" onKeyDown={event => { if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return; event.preventDefault(); const tabs = ['Posts','Events','Members'], current = tabs.indexOf(tab), next = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (current + (event.key === 'ArrowRight' ? 1 : 2)) % 3; setTab(tabs[next]); event.currentTarget.querySelectorAll<HTMLButtonElement>('button')[next].focus({preventScroll:true}) }}>{['Posts','Events','Members'].map(value => <button type="button" role="tab" id={`${id}-${value}`} aria-controls={`${id}-panel`} aria-selected={tab === value} aria-pressed={tab === value} tabIndex={tab === value ? 0 : -1} key={value} onClick={() => setTab(value)}>{value}</button>)}</div>
      <section role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} tabIndex={0}>
        {closed && <p className="mb-4 text-sm text-muted">This group is closed and read only.</p>}
        {tab === 'Posts' && <>
          {member && !closed && <>
            <button type="button" className="home-composer mb-4 w-full border border-line bg-card p-4 text-left text-sm text-muted" onClick={event => onCompose(event.currentTarget)}>
              Post in {group.name}<span className="primary-button ml-auto px-3 py-2 text-sm">+ Post</span>
            </button>
            <MobileComposeKey onCompose={onCompose} />
          </>}
          {children}
        </>}
        {tab === 'Events' && events}
        {tab === 'Members' && <ul className="grid gap-3 md:grid-cols-2">{group.memberUids.map(uid => {
          const member = people.find(person => person.uid === uid)
          return <li key={uid} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4">
            <Avatar uid={uid} name={member?.displayName ?? ''} />
            <PersonLink uid={uid} className="min-h-11 content-center text-sm font-semibold">{member?.displayName}</PersonLink>
            {[group.managerUid, ...(group.managerUids ?? [])].includes(uid) && <span className="text-xs text-muted">Manager</span>}
          </li>
        })}</ul>}
      </section>
    </>}
  </section>
}
