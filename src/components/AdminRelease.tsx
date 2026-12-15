import { useState, type ReactNode } from 'react'
import type { Person, Post, Profile, ScopedGrant } from '../types'
import type { ProfileClient } from '../services/profileStory'
import { canSeeCoinValue, isAdministrator } from '../services/permissions'
import { type ProfileDetailsField, type SocialState, type SocialWorld } from '../services/socialState'
import ProfilePrivate from './ProfilePrivate'
import Avatar from './Avatar'
import Body from './Body'
import ReleaseImage from './ReleaseImage'
import { StaffTable, StaffRow } from './StaffTable'
import { BoxIcon, CheckIcon, FlagIcon, HubIcon, LinkIcon, PeopleIcon, PhotoIcon, SmileyIcon, TrophyIcon } from './icons'
import { itemBalance } from '../services/socialState'

export const adminSections = [
  ['reports','Reports'], ['people','People and roles'], ['clients','Clients'], ['onboarding','Onboarding'],
  ['items','Items and economy'], ['spaces','Spaces'], ['banners','Banners'], ['emoji','Emoji'], ['achievements','Achievements'],
] as const
const adminIcons = [FlagIcon,PeopleIcon,LinkIcon,CheckIcon,BoxIcon,HubIcon,PhotoIcon,SmileyIcon,TrophyIcon]
export type AdminSection = typeof adminSections[number][0]
export interface Report { id:string; post:Post; subject?:string; reasons:string[]; reporterUids:string[]; decision?:'kept'|'removed'; reason?:string; at:string }

export function AdminFrame({ section, counts, onSection, onBack, children }: {
  section:AdminSection; counts:Partial<Record<AdminSection,number>>; onSection(value:AdminSection):void; onBack():void; children:ReactNode
}) {
  return <div className="admin-view staff-frame">
    <nav aria-label="Admin tools" className="staff-nav">
      <button type="button" onClick={onBack}>‹ Back to NXTU</button>
      {adminSections.map(([key,label],index) => {
        const Icon = adminIcons[index]
        return <button type="button" key={key} aria-current={section===key?'page':undefined} onClick={() => onSection(key)}><Icon size={16}/>{label}{!!counts[key] && <span className="staff-nav-count">{counts[key]}</span>}</button>
      })}
      <p className="staff-nav-note">Most admin work happens in place. Open the menu on a post, banner or achievement.</p>
    </nav>
    <div className="admin-workspace">{children}</div>
  </div>
}

export function Reports({ reports, people, onDecide, onMessage }: {
  reports:Report[]; people:Person[];onDecide(id:string,decision:'kept'|'removed',reason:string):string|null;onMessage():void
}) {
  const [done,setDone] = useState(false)
  const [selected,setSelected] = useState('')
  const [reason,setReason] = useState('')
  const [error,setError] = useState('')
  const rows = reports.filter(report => !!report.decision === done)
  const detail = rows.find(report => report.id === selected) ?? rows[0]
  const name = (uid:string) => people.find(person => person.uid===uid)?.displayName ?? 'X-Teamer'
  const decide = (decision:'kept'|'removed') => {
    const result = onDecide(detail.id,decision,reason)
    setError(result ?? '');if (!result) setReason('')
  }
  return <section className="release-layout admin-reports">
    <header className="release-heading"><h1>Reports</h1><span className="release-tag pu">{reports.filter(row => !row.decision).length} open</span></header>
    <div className="release-tabs"><button type="button" aria-selected={!done} onClick={() => setDone(false)}>Open</button><button type="button" aria-selected={done} onClick={() => setDone(true)}>Done</button></div>
    <p className="text-sm text-muted">Only admins see reports. Reporters stay anonymous.</p>
    <div className="release-columns staff-columns"><ul className="release-list">{rows.map(row => <li key={row.id}>
      <button type="button" className="release-card staff-list-row" aria-pressed={detail?.id === row.id} onClick={() => {setSelected(row.id);setReason('');setError('')}}>
        <span><strong>{row.subject ?? 'Post by ' + name(row.post.authorUid)}</strong><small>{row.reasons[0]}</small></span><small>{row.reporterUids.length} reports</small><span className="release-tag gold">{row.decision ?? 'Open'}</span></button>
    </li>)}{!rows.length && <li className="release-card release-empty">Reports will show up here.</li>}</ul>
    {detail && <aside className="release-aside"><section className="release-card"><div className="story-actions"><span className="release-tag gold">{detail.reasons[0]}</span><span className="release-tag">Reported by {detail.reporterUids.length}</span></div>
      <div className="release-card report-post"><header className="staff-name"><Avatar uid={detail.post.authorUid} name={name(detail.post.authorUid)} size={32}/><strong>{name(detail.post.authorUid)}</strong></header><Body text={detail.post.body} people={people}/></div>
      <h3 className="fr-k mt-3">What reporters said</h3>
      <ul>{detail.reasons.map((value,i) => <li key={i} className="text-sm">{value}</li>)}</ul>
      <h3 className="fr-k mt-3">{name(detail.post.authorUid)}’s history</h3><p>{reports.filter(row => row.post.authorUid === detail.post.authorUid && row.decision).length} reviewed</p>
      {detail.decision ? <p className="mt-3">History · {detail.decision}{detail.reason && ` · ${detail.reason}`}</p> : <form className="release-form" onSubmit={e => {e.preventDefault();decide('removed')}}>
        <label>Reason for removal<textarea className="release-field" value={reason} onChange={e => setReason(e.target.value)} required maxLength={200}/></label>
        <div className="report-actions"><button type="button" className="fr-btn neu sm" onClick={() => decide('kept')}><CheckIcon size={14}/>Keep it</button>
        <button type="submit" className="fr-btn gh sm bad">Remove with a reason</button>
        <button type="button" className="fr-btn gh sm" onClick={onMessage}>Message on Slack</button></div>
        {error && <p role="alert">{error}</p>}
      </form>}</section></aside>}</div>
  </section>
}

const roleLabel: Partial<Record<ScopedGrant['kind'],string>> = { admin:'Admin', wizard:'Wizard', recruiter:'Recruiter', vault_team:'Vault team', space_maker:'Space Maker' }
export function AdminPeople({ viewer, people, profiles, world, state, onShow, onLedger, onRoles, onHouse, onDisable }: {
  viewer:Person;people:Person[];profiles:Profile[];world:SocialWorld;state:SocialState
  onShow(uid:string,field:ProfileDetailsField):string|null;onLedger(opener:HTMLElement,uid:string):void
  onRoles(uid:string, role:ScopedGrant['kind'], value:boolean):void;onHouse(uid:string,house:string,reason:string):void;onDisable(uid:string,status:boolean):void
}) {
  const [query,setQuery] = useState('')
  const [filter,setFilter] = useState('Everyone')
  const [selected,setSelected] = useState('')
  const [house,setHouse] = useState('')
  const [reason,setReason] = useState('')
  const eligible = people.filter(person => person.displayName.toLowerCase().includes(query.trim().toLowerCase()))
  const filters = ['Everyone','Admins','Wizards','Recruiters','Space Makers','Disabled']
  const filterRoles = ['','admin','wizard','recruiter','space_maker','']
  const rows = eligible.filter(person => filter === 'Everyone' || (filter === 'Disabled' ? person.status === 'disabled' : person.grants.some(grant => grant.kind === filterRoles[filters.indexOf(filter)])))
  const detail = rows.find(person => person.uid === selected) ?? rows[0]
  const profile = profiles.find(row => row.uid === detail?.uid)
  const roleOptions: ScopedGrant['kind'][] = ['wizard','recruiter','space_maker','vault_team','admin']
  return <section className="release-layout admin-people"><div className="release-heading"><h1>People and roles</h1></div>
    <div className="release-tabs">{filters.map(value => <button type="button" key={value} aria-pressed={value===filter} onClick={() => {setFilter(value);setSelected('')}}>{value}</button>)}
    <input className="release-field fr-filter-search" aria-label="Find someone" placeholder="Find someone" value={query} onChange={e => setQuery(e.target.value)}/></div>
    <div className="admin-people-main"><div><StaffTable headings={['Person','Roles','Status']}>{rows.map(person => <StaffRow key={person.uid} selected={detail?.uid === person.uid}
      onSelect={() => {setSelected(person.uid);setHouse('');setReason('')}}
      cells={[<span className="staff-name"><Avatar uid={person.uid} name={person.displayName} size={34}/><strong>{person.displayName}</strong></span>,
        <span className="staff-role-tags">{person.grants.length > 0 ? person.grants.map(grant => <span key={grant.kind} className="release-tag pu">{roleLabel[grant.kind]}</span>) : <span className="release-tag">X-Teamer</span>}</span>,
        <span className={person.status === 'disabled' ? 'release-tag bad' : 'release-tag ok'}>{person.status === 'disabled' ? 'Disabled' : 'Active'}</span>]}/>)}</StaffTable>
    {!rows.length && <p className="release-card release-empty">No people match.</p>}</div>
    {detail && <aside className="people-admin-detail">
      <section className="release-card"><h2>{detail.displayName}</h2>
        <h3>Roles</h3><div className="release-form">{roleOptions.map(role => <label key={role}><input type="checkbox" disabled={detail.uid === viewer.uid || role === 'admin' && !canSeeCoinValue(viewer)} checked={detail.grants.some(grant => grant.kind===role)} onChange={e => onRoles(detail.uid,role,e.target.checked)}/> {roleLabel[role]} {role === 'admin' && !canSeeCoinValue(viewer) && <small>Superadmins only</small>}</label>)}</div>
        {profile && <form className="release-form" onSubmit={e => {e.preventDefault();onHouse(detail.uid,house,reason);setReason('')}}>
          <div className="staff-name"><ReleaseImage landing name={`house-${profile.house.toLowerCase()}`} alt="" width={28}/> <strong>House {profile.house}</strong></div><label>House<select className="release-field" value={house || profile.house} onChange={e => setHouse(e.target.value)}>{['Chronos','Forge','Quantum','Tachyon'].map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Reason for a mid-season switch<input className="release-field" required maxLength={200} value={reason} onChange={e => setReason(e.target.value)}/></label>
          <button className="tactile-black" type="submit" disabled={!house || house === profile.house}>Switch House</button>
        </form>}
        <h3>Access</h3><p>Access follows the person’s X-Team account. Change demo access here.</p>
        {detail.uid !== viewer.uid && <button type="button" className="fr-btn gh sm bad" onClick={() => onDisable(detail.uid,detail.status !== 'disabled')}>{detail.status === 'disabled' ? 'Restore access' : 'Disable now'}</button>}
      </section>
      <div><ProfilePrivate key={detail.uid} {...{viewer,world,state,onShow,onLedger}} person={detail}/></div>
    </aside>}</div>
  </section>
}

export function AdminClients({ clients, people, onSave, onAdd, profilesShown }: {
  clients:ProfileClient[]; people:Person[]; onSave(id:string,value:boolean):void;onAdd(name:string):void;profilesShown(id:string):number
}) {
  const [selected,setSelected] = useState('')
  const [add,setAdd] = useState(false)
  const active = clients.find(row => row.id===selected) ?? clients.find(row => row.askedBy) ?? clients[0]
  return <section className="release-layout"><div className="release-heading"><h1>Clients</h1><button type="button" className="tactile-purple ml-auto" onClick={() => setAdd(value => !value)}>Add a client</button></div>
    <p>Only add names X-Team’s contracts allow.</p>
    {add && <form className="release-form" onSubmit={e => {e.preventDefault();onAdd(String(new FormData(e.currentTarget).get('name')).trim());setAdd(false)}}><label>Client name<input className="release-field" name="name" required maxLength={80}/></label><button className="tactile-purple">Add client</button></form>}
    <div className="release-columns staff-columns"><StaffTable headings={['Client','Can it be named?','On profiles','Last change']}>{clients.map(row => <StaffRow key={row.id}
      selected={active?.id === row.id} onSelect={() => setSelected(row.id)}
      cells={[row.name,<span className={row.askedBy ? 'release-tag gold' : row.allowed ? 'release-tag ok' : 'release-tag bad'}>
        {row.askedBy ? 'Asked by ' + (people.find(p => p.uid===row.askedBy)?.displayName ?? 'a member') : row.allowed ? 'Can be named' : 'Can’t be named'}</span>,
        profilesShown(row.id),row.changedAt ? new Date(row.changedAt).toLocaleDateString() : '·']}/>)}</StaffTable>
      {active && <aside className="release-aside"><section className="release-card"><h2>{active.name}</h2>{active.askedBy && <p className="staff-name"><Avatar uid={active.askedBy} name="" size={30}/>{people.find(person => person.uid === active.askedBy)?.displayName} asked to add this client.</p>}<p>Check the contract before you say yes.</p>
        <div className="release-form"><button type="button" className="tactile-purple" onClick={() => onSave(active.id,true)}>Can be named</button><button type="button" className="tactile-black" onClick={() => onSave(active.id,false)}>Can’t be named</button></div>
      </section></aside>}</div>
  </section>
}

export function EconomySummary({ world, state, viewer }: { world:SocialWorld;state:SocialState;viewer:Person }) {
  if (!isAdministrator(viewer)) return null
  const total = (world.people ?? []).reduce((sum,person) => sum+itemBalance(world,state,person.uid,'xcoin'),0)
  const moves = state.ledger.filter(row => row.itemTypeId === 'xcoin')
  const earned = moves.reduce((sum,row) => sum+Math.max(0,row.delta),0)
  const spent = moves.reduce((sum,row) => sum+Math.max(0,-row.delta),0)
  const stats = [['In circulation',total],['Earned this month',earned],['Spent this month',spent]]
  return <section className="release-group economy-summary">
    <dl className="story-numbers">{stats.map(([label,value]) => <div key={label} className="release-card"><dt>{label}</dt><dd>{value.toLocaleString('en-US')}</dd></div>)}
      {canSeeCoinValue(viewer) && <div className="release-card"><dt>USD value</dt><dd>••••</dd><p>Internal rate pending</p></div>}</dl>
    <div className="economy-breakdown"><section className="release-card"><h3>Earned and spent</h3>
      <div className="economy-meter" aria-label="X-Coin activity by month">{['Jul','Aug','Sep','Oct','Nov','Dec'].map((month,index) => {
        const rows = moves.filter(row => row.publishedAt?.slice(0,7) === `2026-${String(index+7).padStart(2,'0')}`)
        const incoming = rows.reduce((sum,row) => sum+Math.max(0,row.delta),0)
        const outgoing = rows.reduce((sum,row) => sum+Math.max(0,-row.delta),0)
        const max = Math.max(earned,spent,1)
        return <div key={month} aria-label={`${month}: earned ${incoming}, spent ${outgoing}`}><div><i style={{height: `${incoming/max*100}%`}}/><i style={{height: `${outgoing/max*100}%`}}/></div><span className="fr-k">{month}</span></div>
      })}</div></section>
      <section className="release-card"><h3>Thanks between people</h3><b>{moves.filter(row => row.why === 'thanks_sent').length}</b></section>
      <section className="release-card"><h3>Corrections</h3><b>{moves.filter(row => row.why === 'admin_correction').length}</b></section></div>
  </section>
}
