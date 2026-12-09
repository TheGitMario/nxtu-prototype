import { useEffect, useRef, useState } from 'react'
import type { DemoData } from '../mock/mockData'
import { searchKey, type SearchResult } from '../services/search'
import { peopleSuggestions } from '../services/block6Presentation'
import Avatar from './Avatar'
import { CloseIcon, SearchIcon } from './icons'
import SearchHighlight from './SearchHighlight'

const core = ['demo-ana','demo-diego','demo-kwame','demo-nadia','demo-priya','demo-rafa','demo-teo','demo-eugenia','demo-lucia']
export default function PeopleDirectory({ data, query, results, onQuery, onBack, onOpen, onNotice }: { data: DemoData; query: string; results: SearchResult[]; onQuery(value: string): void; onBack(): void; onOpen(result: SearchResult, opener: HTMLElement): void; onNotice(text: string): void }) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if ((input.current?.closest('.app-viewport')?.clientWidth ?? 0) < 1024) input.current?.focus({preventScroll:true})
  },[])
  const [all,setAll] = useState(false), [showInto,setShowInto] = useState(true), [clock,setClock] = useState(() => new Date())
  useEffect(() => { const timer = setInterval(() => setClock(new Date()),60000); return () => clearInterval(timer) },[])
  const rows = results.filter(row => row.kind === 'People').sort((a,b) => (core.indexOf(a.id) < 0 ? core.length : core.indexOf(a.id)) - (core.indexOf(b.id) < 0 ? core.length : core.indexOf(b.id)) || a.title.localeCompare(b.title))
  const displayed = query.trim() || all ? rows : rows.slice(0,9)
  const newcomer = !query.trim() ? data.people.find(person => person.newcomer) : null
  const newcomerProfile = data.profiles.find(profile => profile.uid === newcomer?.uid)
  const suggestions = query.trim() ? peopleSuggestions(data.profiles,rows.map(row => row.id),query) : []
  const matched = (value: string) => searchKey(query).split(/\s+/).filter(Boolean).some(term => searchKey(value).includes(term))
  return <section className="people-directory" aria-label="People directory"><header className="directory-heading"><button type="button" className="directory-back compact-key key" aria-label="Back from People" onClick={onBack}>‹</button><h1 className="screen-title">People<span className="sheet-title-stop">.</span></h1><p className="directory-count">{displayed.length} {displayed.length === 1 ? 'person' : 'people'}</p></header>
    <label className="directory-find"><SearchIcon size={19}/><span className="sr-only">Search directory</span><input ref={input} aria-label="Search directory" placeholder="Names, skills, cities, Houses" value={query} onChange={e => onQuery(e.target.value)}/>{query && <button type="button" aria-label="Clear People search" className="directory-clear" onClick={() => { onQuery(''); input.current?.focus({preventScroll:true}) }}><CloseIcon size={16}/></button>}</label>
    {query.trim() && <p className="people-query-indicator" role="status">Results for <strong>{query.trim()}</strong><span>{rows.length} {rows.length === 1 ? 'match' : 'matches'}</span></p>}
    {newcomer && <div className="people-newcomer"><Avatar className="directory-avatar" uid={newcomer.uid} name={newcomer.displayName} size={44} /><div><p className="section-label">New this month</p><p>{newcomer.displayName}{newcomerProfile ? `, ${newcomerProfile.city}` : ''}</p></div><button type="button" className="primary-button" onClick={e => onOpen({ id:'p06',kind:'Posts',title:'Say hi',detail:'' },e.currentTarget)}>Say hi</button></div>}
    <div className="people-directory-options"><span>Helps with</span><button type="button" aria-pressed={showInto} onClick={() => setShowInto(value => !value)}>Into</button></div>
    <ul className={`people-directory-list ${query.trim() ? 'has-query' : ''}`}>{displayed.map(result => { const profile = data.profiles.find(profile => profile.uid === result.id); if (!profile) return null
      const time = new Intl.DateTimeFormat('en-GB',{timeZone:profile.timeZone,hour:'2-digit',minute:'2-digit'}).format(clock)
      return <li key={result.id} className="people-directory-row">
        <button type="button" className="directory-person-open" aria-label={`View ${result.title}’s profile`} onClick={e => onOpen(result,e.currentTarget)}/>
        <Avatar className="directory-avatar" uid={result.id} name={result.title} size={44} />
        <div className="directory-person-copy"><div className="directory-person-title"><strong><SearchHighlight text={result.title} query={query}/></strong><button type="button" className={`directory-house ${matched(profile.house) ? 'is-match' : ''}`} aria-label={`Search House ${profile.house}`} onClick={() => onQuery(profile.house)}><SearchHighlight text={profile.house} query={query}/></button></div><p className="directory-person-meta"><SearchHighlight text={`${profile.roleTitle}${profile.clientName ? ' @ ' + profile.clientName : ''} · ${profile.city}`} query={query}/> · <time>{time}</time> there</p><div className="directory-person-tags"><span className="section-label">Helps with</span>{profile.helpsWith.map(tag => <button type="button" className={`motion-chip ${matched(tag) ? 'is-match' : ''}`} key={tag} onClick={() => onQuery(tag)}><SearchHighlight text={tag} query={query}/></button>)}</div>{showInto && <div className="directory-person-tags interests"><span className="section-label">Into</span>{profile.into.map(tag => <button type="button" className={`motion-chip ${matched(tag) ? 'is-match' : ''}`} key={tag} onClick={() => onQuery(tag)}><SearchHighlight text={tag} query={query}/></button>)}</div>}
        <div className="directory-person-actions">{data.people.find(person => person.uid === result.id)?.newcomer && <button type="button" className="fr-btn gh sm directory-card-hello" onClick={e => onOpen({ id:'p06',kind:'Posts',title:'Say hi',detail:'' },e.currentTarget)}>Say hi</button>}<button type="button" className="directory-slack" aria-label={`Message ${result.title} on Slack`} onClick={() => onNotice('Message on Slack is simulated in this prototype. Nothing was sent.')}>Message on Slack</button><button type="button" onClick={e => onOpen(result,e.currentTarget)}>See profile</button></div></div>
      </li>
    })}</ul>
    {!displayed.length && <p className="directory-empty">No people match this search.</p>}
    {!!suggestions.length && <section className="people-also-try" aria-label="Also try"><h2 className="section-label">Also try</h2><div>{suggestions.map(term => <button type="button" className="motion-chip" key={term} onClick={() => onQuery(term)}>{term}</button>)}</div></section>}
    {!query.trim() && <div className="directory-pagination"><p>{displayed.length} of {rows.length} people</p><button type="button" onClick={() => setAll(value => !value)}>{all ? 'Show first 9' : `Show all ${rows.length} people`}</button></div>}
  </section>
}
