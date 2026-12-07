import type { DemoData } from '../mock/mockData'
import ExternalQuickLink from './ExternalQuickLink'
import { type ReactNode } from 'react'
import type { Group } from '../types.ts'
import { HomeIcon, HubIcon, InboxIcon, PersonIcon, PeopleIcon, TrophyIcon } from './icons.tsx'
export type Screen = 'home' | 'hub' | 'inbox' | 'search' | 'groups' | 'group' | 'calendar' | 'admin'
const tabs: { id: Screen; label: string; Icon: typeof HomeIcon }[] = [{ id: 'home', label: 'Feed', Icon: HomeIcon }, { id: 'hub', label: 'Hub', Icon: HubIcon }, { id: 'inbox', label: 'Inbox', Icon: InboxIcon }]

/** Phone bottom bar: Feed, Hub, Inbox. */
export function BottomNav({ screen, onNavigate, unreadCount = 0 }: { unreadCount?: number; screen: Screen; onNavigate(screen: Screen): void }) {
  return <nav aria-label="Main" className="mobile-bottom-nav lg:hidden">
    {tabs.map(({ id, label, Icon }) => <button key={id} type="button" aria-label={label} aria-current={(screen === id || (screen === 'calendar' && id === 'home')) ? 'page' : undefined} onClick={() => onNavigate(id)}
      className={`relative flex flex-1 flex-col items-center gap-1 pb-2 pt-2.5 font-label text-[10px] uppercase tracking-wider ${(screen === id || (screen === 'calendar' && id === 'home')) ? 'text-ink' : 'text-muted'}`}>
      <span className="relative"><Icon size={22} />{id === 'inbox' && unreadCount > 0 && <span aria-label={`${unreadCount} unread conversations needing you`} className="bottom-unread">{unreadCount > 99 ? '99+' : unreadCount}</span>}</span>
    </button>)}
  </nav>
}

function NavRow({ label, active, dot, onClick, icon }: {
  icon: ReactNode; label: string; active?: boolean; dot?: boolean; onClick(opener: HTMLButtonElement): void
}) {
  return <button type="button" aria-current={active ? 'page' : undefined} onClick={event => onClick(event.currentTarget)}
    className={`rail-nav-row flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${active ? 'bg-action text-on-action' : 'text-ink hover:bg-line-soft'}`}>
    <span className="flex min-w-0 items-center gap-2.5">{icon}<span className="rail-label">{label}</span></span>
    {dot && <span aria-label="New activity" className="size-2 shrink-0 rounded-full bg-purple" />}
  </button>
}

interface SideNavProps {
  profileActive: boolean
  trophiesActive: boolean
  peopleActive: boolean
  screen: Screen
  groups: Group[]
  uid: string
  quickLinks: DemoData['quickLinks']
  onNavigate(screen: Screen): void
  onPeople(opener: HTMLElement): void
  onTrophies(opener: HTMLElement): void
  onGroup(id: string): void
}

export function SideNav({
  profileActive, trophiesActive, peopleActive, screen, groups, uid, quickLinks,
  onNavigate, onPeople, onTrophies, onGroup,
}: SideNavProps) {
  const mine = groups.filter(group => group.memberUids.includes(uid))
    .sort((a,b) => Number(b.id === 'g-claude') - Number(a.id === 'g-claude')).slice(0,2)
  return <nav aria-label="Main" className="desktop-sidebar sticky top-0 hidden w-42 xl:w-48 shrink-0 self-start lg:block">
    <div className="flex flex-col gap-1">
      <NavRow icon={<span className="rail-feed-cue" aria-hidden="true">&gt;&gt;&gt;</span>} label="Feed"
        active={screen === 'home' && !profileActive} onClick={() => onNavigate('home')} />
      <NavRow icon={<HubIcon size={18} />} label="Spaces"
        active={screen === 'hub' && !profileActive} onClick={() => onNavigate('hub')} />
    </div>
    <section aria-label="Community" className="rail-section">
      <h2 className="rail-section-label">Community</h2>
      <NavRow icon={<PersonIcon size={18} />} label="People" active={peopleActive && !profileActive} onClick={onPeople} />
      <NavRow icon={<PeopleIcon size={18} />} label="Groups"
        active={(screen === 'groups' || screen === 'group') && !profileActive} onClick={() => onNavigate('groups')} />
      <NavRow icon={<TrophyIcon size={18} />} label="Trophies" active={trophiesActive} onClick={onTrophies} />
    </section>
    {quickLinks.length > 0 && <section aria-label="Quick Links" className="rail-section">
      <h2 className="rail-section-label">Quick Links</h2>
      {quickLinks.map(link => <ExternalQuickLink key={link.label} label={link.label} target={link.target} />)}
    </section>}
    <section aria-label="Your groups" className="rail-section">
      <h2 className="rail-section-label">Your groups</h2>
      {mine.length === 0 ? <p className="px-3 text-sm text-muted">No groups yet.</p> : mine.map((group,index) => <NavRow
        icon={<span aria-hidden="true" className={`group-badge group-badge-${index%3}`}>{group.badge ?? group.name.split(/\s+/).slice(0,2).map(word => word[0]).join('')}</span>}
        key={group.id} label={group.id === 'g-claude' ? 'Claude Certified' : group.name} onClick={() => onGroup(group.id)}
        dot={group.hasNewFor.includes(uid)} />)}
    </section>
  </nav>
}
