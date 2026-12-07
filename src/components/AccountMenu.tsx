import type { Person } from '../types'
import Avatar from './Avatar'
import { AdminIcon, BoxIcon, CalendarIcon, SettingsIcon, SignOutIcon } from './icons'

/** One grouped hierarchy for the phone drawer and desktop account popover. */
export default function AccountMenu({person, scheduledCount, draftCount, onProfile, onOrders, onScheduled, onDrafts, onSettings, onAdmin}: {
  person:Person; scheduledCount:number; draftCount:number
  onProfile():void; onOrders():void; onScheduled():void; onDrafts():void; onSettings():void; onAdmin():void
}) {
  return <div className="account-menu">
    <button type="button" className="drawer-summary" onClick={onProfile} aria-label="My profile"><Avatar uid={person.uid} name={person.displayName} size={54}/><span><strong>{person.displayName}</strong><small>See your profile ›</small></span></button>
    <section aria-label="Profile actions" className="drawer-links">
      <button type="button" onClick={onOrders}><BoxIcon size={20}/><span>Orders and private details</span></button>
      <button type="button" onClick={onScheduled}><CalendarIcon size={20}/><span>Scheduled posts<small>{scheduledCount} waiting</small></span></button>
      <button type="button" onClick={onDrafts}><BoxIcon size={20}/><span>Drafts<small>{draftCount} saved</small></span></button>
    </section>
    <section aria-label="Settings" className="account-settings drawer-links"><h3>Settings</h3>
      <button type="button" onClick={onSettings}><SettingsIcon size={20}/><span>Settings</span></button>
      {person.roles.includes('admin') && <button type="button" onClick={onAdmin}><AdminIcon size={20}/><span>Admin</span></button>}
    </section>
    <section aria-label="Sign out" className="account-signout drawer-links"><button type="button" aria-disabled="true" title="Opens in a later build" className="text-hint"><SignOutIcon size={20}/><span>Sign out</span></button><p>Sign out is a later build. All orders and details are fictional.</p></section>
  </div>
}
