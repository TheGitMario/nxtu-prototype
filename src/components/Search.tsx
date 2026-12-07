import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { DemoData } from '../mock/mockData'
import Avatar from './Avatar'
import PeopleDirectory from './PeopleDirectory'
import { ClockIcon, CloseIcon, SearchIcon } from './icons'
import { matches, searchKey, searchKinds, type SearchKind, type SearchResult } from '../services/search'

function Highlight({ text, query }: { text: string; query: string }) {
  const terms = searchKey(query).split(/\s+/).filter(Boolean)
  const normalized = searchKey(text)
  const parts: ReactNode[] = []
  let start = 0
  for (let i = 0; i < text.length;) {
    const term = terms.find(term => normalized.startsWith(term, i))
    if (!term) { i++; continue }
    parts.push(text.slice(start, i), <mark key={i} className="bg-purple/15 text-accent">{text.slice(i, i + term.length)}</mark>)
    i += term.length; start = i
  }
  parts.push(text.slice(start)); return <>{parts}</>
}
export default function Search({ data, query, kind, results, recent, onDismissRecent, onQuery, onKind, onOpen, onBack, onNotice, overlay = false }: { overlay?: boolean;
  data: DemoData; query: string; kind: SearchKind; results: SearchResult[]; recent: string[]
  onDismissRecent(term: string): void; onNotice(text: string): void; onQuery(value: string): void; onKind(kind: SearchKind): void; onOpen(result: SearchResult, opener: HTMLElement): void; onBack(): void
}) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (overlay) { input.current?.focus({ preventScroll: true }); return } if (!(document.activeElement instanceof HTMLInputElement)) (document.querySelector<HTMLInputElement>('.desktop-search input')?.getClientRects().length ? document.querySelector<HTMLInputElement>('.desktop-search input') : input.current)?.focus({ preventScroll: true }) }, [overlay])
  useEffect(() => { if (!overlay) return; const close = (event: KeyboardEvent) => { if (event.key === 'Escape' && ![...document.querySelectorAll<HTMLElement>('[role=dialog]')].some(e => e.getClientRects().length)) { event.preventDefault(); onBack() } }; document.addEventListener('keydown', close); return () => document.removeEventListener('keydown', close) }, [overlay, onBack])
  const [clock, setClock] = useState(() => new Date())
  useEffect(() => { const timer = setInterval(() => setClock(new Date()), 60000); return () => clearInterval(timer) }, [])
  const visibleKinds = searchKinds.filter(value => value !== 'All' && (kind === 'All' || value === kind))
  const count = results.filter(result => kind === 'All' || result.kind === kind).length
  const newcomer = !query.trim() && kind === 'People' ? data.people.find(person => person.newcomer) : undefined
  if (!overlay && kind === 'People') return <PeopleDirectory data={data} query={query} results={results} onQuery={onQuery} onBack={onBack} onOpen={onOpen} onNotice={onNotice}/>
  return <section aria-label="People and search" className={`search-view ${overlay ? 'global-search-view' : ''}`}>
    {overlay ? <h1 className="sr-only">Search</h1> : <><div className="flex items-center justify-between gap-3"><h1 className="screen-title">{kind === 'People' ? 'People.' : 'Search.'}</h1><button type="button" onClick={onBack} className="min-h-11 px-2 text-sm text-accent">Back</button></div><p className="directory-intro text-sm text-muted">{kind === 'People' ? 'Find your people by name, skills, city or House.' : 'People, conversations and places. One search.'}</p></>}
    <div className="search-input-row"><label className="directory-search"><SearchIcon size={19}/><span className="sr-only">Search directory</span><input ref={input} aria-label="Search directory" value={query} onChange={event => onQuery(event.target.value)} placeholder={kind === 'People' && !overlay ? 'Names, skills, cities, Houses' : 'People, posts, groups, Spaces…'} />{query && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => { onQuery(''); onKind('All'); input.current?.focus({ preventScroll: true }) }}><CloseIcon size={18}/></button>}</label>{overlay && <button type="button" className="search-cancel" onClick={onBack}>Cancel</button>}</div>
    {(!overlay || !!query.trim()) && <div aria-label="Search filters" className={`search-filters ${kind === 'People' && !query.trim() && !overlay ? 'directory-filters' : ''}`}>{['All', 'People', 'Posts', 'Groups', 'Spaces', 'Events'].map(value => <button type="button" key={value} aria-pressed={kind === value} onClick={() => onKind(value as SearchKind)} className={kind === value ? 'bg-action text-on-action' : 'border border-line bg-card text-muted'}>{value}</button>)}</div>}
    {!query.trim() && (overlay || kind !== 'People') ? <div className="search-suggestions"><h2 className="section-label">Recent</h2><div className="recent-chips">{recent.map(term => <div className="recent-search-row" key={term}><button type="button" onClick={() => onQuery(term)}><ClockIcon size={16}/>{term}</button><button type="button" className="recent-dismiss" aria-label={`Remove ${term} from recent searches`} onClick={() => onDismissRecent(term)}><CloseIcon size={16}/></button></div>)}{!recent.length && <p className="text-sm text-muted">No recent searches.</p>}</div><h2 className="section-label">Try</h2><div className="search-try-chips">{['React', 'Lisbon', 'Tachyon', 'Claude', 'Arena'].map(idea => <button type="button" key={idea} onClick={() => onQuery(idea)}>{idea}</button>)}</div></div> : <>
      {newcomer && <div className="newcomer-highlight flex items-center justify-between gap-4 rounded-2xl border border-line bg-card p-4"><div><p className="font-label text-[11px] text-accent">NEW THIS MONTH</p><p className="mt-1 text-sm">Meet {newcomer.displayName}.</p></div><button type="button" onClick={event => onOpen({ id: 'p06', kind: 'Posts', title: 'Say hi', detail: '' }, event.currentTarget)} className="primary-button min-h-11 shrink-0 px-4 text-sm font-semibold">Say hi</button></div>}
      <p role="status" className="text-xs text-muted">{count} {count === 1 ? 'match' : 'matches'}{query.trim() ? ` for “${query.trim()}”` : ' · fictional X-Teamers'}</p>
      {count === 0 && <div className="rounded-2xl border border-line bg-card p-5 text-sm text-muted">No matches. Try another name, skill, city or House.<button type="button" onClick={() => { onQuery(''); onKind('People') }} className="mt-2 block min-h-11 text-accent">Show all people</button></div>}
      {visibleKinds.map(section => {
        const rows = results.filter(result => result.kind === section)
        if (!rows.length) return null
        const displayed = kind === 'All' ? rows.slice(0, section === 'People' ? 2 : 3) : rows
        return <section key={section} aria-label={`${section} results`}>
          {kind !== 'People' && <div className="mb-3 flex items-center justify-between"><h2 className="text-xl">{section} · {rows.length}</h2>{kind === 'All' && <button type="button" onClick={() => onKind(section)} className="min-h-11 text-xs text-accent">See all {section.toLowerCase()}</button>}</div>}
          <div className={section === 'People' ? 'people-grid' : 'space-y-2'}>{displayed.map(result => {
            const profile = section === 'People' ? data.profiles.find(item => item.uid === result.id) : undefined
            return <article key={result.id} className={`search-result min-w-0 border border-line bg-card p-4 ${profile ? 'person-card' : ''}`}>
              <button type="button" onClick={event => onOpen(result, event.currentTarget)} className="flex min-h-11 w-full items-start gap-3 text-left">
                {profile && <Avatar uid={result.id} name={result.title} size={44} />}
                <span className="min-w-0 flex-1"><span className="block line-clamp-3 break-words text-sm font-semibold leading-6"><Highlight text={result.title} query={query} /></span><span className="mt-1 block text-xs leading-5 text-muted"><Highlight text={section === 'Events' ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(result.detail)) : result.detail} query={query} /></span>
                {profile && <span className="mt-1 block text-xs leading-5 text-muted"><Highlight text={profile.city} query={query} /> · {new Intl.DateTimeFormat('en', { timeZone: profile.timeZone, hour: '2-digit', minute: '2-digit' }).format(clock)} local</span>}
                </span>
              </button>
              {profile && <><span className="house-pill">{profile.house}</span><div className="mt-3 space-y-2">{(['helpsWith', 'into'] as const).map(key => <div key={key}><p className="section-label mb-1 text-muted">{key === 'helpsWith' ? 'Helps with' : 'Into'}</p><div className="flex flex-wrap gap-1.5">{profile[key].map(tag => <button key={tag} type="button" aria-label={`Search ${tag}`} onClick={() => { onQuery(tag); onKind('All') }} className={`min-h-9 px-2 py-1 text-xs ${key === 'helpsWith' ? 'bg-purple/10 text-accent' : 'bg-line-soft text-muted'}`}><Highlight text={tag} query={query} /></button>)}</div></div>)}</div><div className="person-actions"><button type="button" onClick={() => onNotice('Message on Slack is simulated in this prototype. Nothing was sent.')}>Message on Slack ↗</button><button type="button" onClick={event => onOpen(result,event.currentTarget)}>See profile</button></div></>}
            </article>
          })}</div>
        </section>
      })}
      {!!query.trim() && results.some(result => result.kind === 'People') && !data.groups.some(group => matches(query, [group.name, group.about, ...(group.tags ?? [])])) && <p className="text-xs text-muted">Try another skill, city or House to find more people.</p>}
    </>}
  </section>
}
