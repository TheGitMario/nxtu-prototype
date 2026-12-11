import { useEffect, useState } from 'react'
import type { Person, Profile } from '../types'
import Avatar from './Avatar'
import PersonLink from './PersonLink.tsx'
import { CalendarIcon, SlackIcon } from './icons'

const localTime = (zone?: string) => {
  try { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone }).format(new Date()) } catch { return '' }
}

/** "Your Wizard" in the Feed rail while the newcomer's first steps are open. */
export default function WizardBox({ wizard, profile, booked, onBook, onMessage }: {
  wizard: Person; profile?: Profile; booked: boolean; onBook(opener: HTMLElement): void; onMessage(): void
}) {
  const [time, setTime] = useState(() => localTime(profile?.timeZone))
  useEffect(() => { const timer = setInterval(() => setTime(localTime(profile?.timeZone)), 30_000); return () => clearInterval(timer) }, [profile?.timeZone])
  return <section className="wizard-box" aria-label="Your Wizard">
    <span className="ob-k">Your Wizard</span>
    <div className="wizard-box-row">
      <PersonLink uid={wizard.uid} label={`View ${wizard.displayName}’s profile`}><Avatar uid={wizard.uid} name={wizard.displayName} size={48} className="wizard-box-photo" /></PersonLink>
      <div className="min-w-0"><b><PersonLink uid={wizard.uid}>{wizard.displayName}</PersonLink></b><span>{[profile?.city, time && `${time} there`].filter(Boolean).join(' · ')}</span></div>
    </div>
    <div className="wizard-box-keys">
      {booked ? <span className="wizard-box-booked">Call booked</span>
        : <button type="button" className="ob-btn pri sm" onClick={event => onBook(event.currentTarget)}><CalendarIcon size={15} />Book a call</button>}
      <button type="button" className="ob-btn gh sm" onClick={onMessage}><SlackIcon size={15} />Message</button>
    </div>
  </section>
}
