import { useState } from 'react'
import type { PreferenceKey, Preferences, Theme } from '../types'
import Sheet from './Sheet'

export type Appearance = Theme | 'device'
export type DeliveryChoices = Record<string, boolean>
const notifications = [
  ['repliesAndMentions','Replies and mentions','On your posts and replies'],
  ['thanksAndRewards','Thanks and X-Coins','Thanks, rewards and coins'],
  ['eventInvites','Event invites','Invitations and reminders'],
  ['reactions','Reactions','Grouped updates'],
  ['trophies','Achievements and anniversaries','Milestones you earn'],
  ['groupPosts','Group posts','New posts from your groups'],
] as const
const deliveryDefaults: Record<string,boolean> = {
  'repliesAndMentionsSlack DM': true, 'thanksAndRewardsSlack DM': true, 'eventInvitesSlack DM': true,
  'thanksAndRewardsWeekly email': true, 'trophiesWeekly email': true, 'groupPostsWeekly email': true,
}
const looks = [['dark','Dark','☾'],['light','Light','☀'],['device','Match my device','▣']] as const

export default function ReleaseSettings({ appearance, preferences, delivery, shareAnniversary, onAppearance, onPreference, onDelivery, onShare, onExport, onBack }: {
  appearance:Appearance;preferences:Preferences;delivery:DeliveryChoices;shareAnniversary:boolean
  onAppearance(value:Appearance):void;onPreference(key:PreferenceKey,value:boolean):void
  onDelivery(key:string,value:boolean):void;onShare(value:boolean):void;onExport():void;onBack():void
}) {
  const [privacy,setPrivacy] = useState<HTMLElement|null>(null)
  return <section className="release-layout release-settings">
    <div><div className="release-heading"><button type="button" className="fr-back fr-phone-back" aria-label="Back from Settings" onClick={onBack}>‹</button><h1>Settings</h1></div><p className="text-muted mt-2">Changes apply right away.</p></div>
    <section className="release-card settings-block"><h2>Look</h2><p>Dark is the default.</p>
      <div className="settings-appearance" role="group" aria-label="Appearance">{looks.map(([value,label,icon]) => <button className="fr-btn gh" aria-pressed={appearance===value} type="button" key={value} onClick={() => onAppearance(value)}><span aria-hidden="true">{icon}</span>{label}</button>)}</div>
    </section>
    <section className="release-card settings-block"><h2>Notifications</h2><p>Choose what reaches you in and outside NXTU. Slack and email delivery are preview preferences.</p>
      <table className="settings-matrix"><thead><tr><th scope="col">What</th><th scope="col">Inbox</th><th scope="col">Slack DM</th><th scope="col">Weekly email</th></tr></thead>
        <tbody>{notifications.map(([id,label,help]) => <tr key={id}><th scope="row">{label}<small>{help}</small></th>
          {['Inbox','Slack DM','Weekly email'].map(channel => {
            const inbox = channel==='Inbox'
            const locked = inbox && id==='repliesAndMentions'
            const checked = inbox ? locked || (id in preferences ? Boolean(preferences[id as PreferenceKey]) : delivery[id+'Inbox'] ?? true) : delivery[id+channel] ?? !!deliveryDefaults[id+channel]
            return <td key={channel}><label className="release-check"><span className="sr-only">{label} · {channel}{locked ? ' (always on)' : ''}</span>
              <input type="checkbox" disabled={locked} checked={checked} onChange={e => inbox && id in preferences ? onPreference(id as PreferenceKey,e.target.checked) : onDelivery(id+channel,e.target.checked)}/></label>{locked && <small>Always on</small>}</td>
          })}</tr>)}</tbody>
      </table>
    </section>
    <section className="release-card settings-block"><h2>Calendar and buddy</h2>
      <label className="release-settings-switch"><span>Every event in my Google Calendar<small>Calendar delivery is simulated.</small></span><input type="checkbox" role="switch" checked={preferences.allEventsToGoogle} onChange={e => onPreference('allEventsToGoogle',e.target.checked)}/></label>
      <label className="release-settings-switch"><span>Volunteer to be a buddy</span><input type="checkbox" role="switch" checked={preferences.buddyVolunteer} onChange={e => onPreference('buddyVolunteer',e.target.checked)}/></label>
    </section>
    <section className="release-card settings-block"><h2>Your Story</h2><label className="release-settings-switch"><span>Share my anniversary on the feed</span><input type="checkbox" role="switch" checked={shareAnniversary} onChange={e => onShare(e.target.checked)}/></label></section>
    <section className="release-card settings-block"><h2>Your data</h2><button className="release-link" type="button" onClick={e => setPrivacy(e.currentTarget)}>See your data options</button></section>
    {privacy && <Sheet className="release-sheet data-rights-sheet" title="Your data" returnFocus={privacy} onClose={() => setPrivacy(null)}>
      <div className="release-form"><p>Your profile and community posts are visible to X-Teamers. Items, orders and contact details have role-based access.</p>
        <button type="button" className="tactile-purple" onClick={onExport}>Download my data</button>
        <p>Contact People & Culture to correct your account record or ask to close your account.</p></div>
    </Sheet>}
  </section>
}
