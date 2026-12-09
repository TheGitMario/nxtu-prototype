import Avatar from './Avatar'
import PersonLink from './PersonLink.tsx'
import { useState } from 'react'
import type { Person, Profile } from '../types.ts'
import { firstName } from '../services/feedLogic.ts'
import { CheckIcon, ChevronIcon } from './icons.tsx'

export interface NewcomerStep { key: string; label: string; line: string; doneAt: string | null }
interface NewcomerProps { person: Person; profile: Profile | undefined; buddy: Person | undefined; steps: NewcomerStep[]; open: boolean; onToggle(): void; onWelcome():void }
/** Day one: full welcome card above the banner. After that: a one-line strip. Only the newcomer sees it. */
export default function NewcomerCard({ person, profile, buddy, steps, open, onToggle, onWelcome }: NewcomerProps) {
  const [slackNote, setSlackNote] = useState(false)
  const done = steps.filter(step => step.doneAt).length
  if (done === steps.length) return null
  if (!open) return <button type="button" onClick={onToggle} aria-expanded={false}
    className="welcome-strip w-full text-left">
    <span>Your first steps · {done} of {steps.length}</span><span className="welcome-progress" aria-hidden="true"><span style={{width:`${done / steps.length * 100}%`}} /></span><ChevronIcon size={18} />
  </button>
  return <section aria-label="Your first steps" className="welcome-card p-5 lg:p-6">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="font-label text-[10px] uppercase tracking-wider text-[#B997FF]">Only you see this · Day 1</p>
        <h2 className="mt-2 text-[28px] leading-none lg:text-[34px]">Welcome, {firstName(person.displayName)}.</h2>
      </div>
      <p className="font-title text-xl leading-none">{done} of {steps.length}</p>
    </div>
    <div role="progressbar" aria-label="First steps completed" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} className="welcome-progress mt-5"><span style={{width:`${done / steps.length * 100}%`}} /></div>
    <ol className="mt-4 flex flex-col divide-y divide-line-soft border-y border-line-soft">
      {steps.map(step => <li key={step.key} className="flex items-start gap-3 py-3">
        <span aria-hidden="true" className={`mt-0.5 grid size-5 shrink-0 place-items-center border-2 ${step.doneAt ? 'bg-purple text-on-purple border-purple' : 'border-[#62626C] bg-transparent'}`}>{step.doneAt && <CheckIcon size={12} />}</span>
        <div><p className={`text-sm font-semibold ${step.doneAt ? 'line-through text-[#AEAEB8]' : ''}`}>{step.label}<span className="sr-only">{step.doneAt ? ', done' : ', not done yet'}</span></p>
          <p className="text-[13px] text-muted">{step.line.replace('{House}', profile?.house ?? 'your House')}</p></div>
      </li>)}
    </ol>
    <button type="button" className="release-link mt-3" onClick={onWelcome}>Open your welcome card</button>
    {buddy && <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#26262B] p-3">
      <div className="flex min-w-0 items-center gap-3"><PersonLink uid={buddy.uid} label={`View ${buddy.displayName}’s profile`}><Avatar uid={buddy.uid} name={buddy.displayName} size={36} /></PersonLink>
        <div className="min-w-0"><p className="text-sm font-semibold"><PersonLink uid={buddy.uid}>{firstName(buddy.displayName)}</PersonLink> is your buddy</p><p className="text-[13px] text-muted">Ask them anything, any time.</p></div></div>
      <button type="button" onClick={() => setSlackNote(true)} className="shrink-0 bg-purple text-on-purple px-4 py-2.5 text-[13px] font-bold">Slack</button>
    </div>}
    <p aria-live="polite" className="mt-2 min-h-4 font-label text-[10px] uppercase tracking-wide text-muted">{slackNote ? 'Simulated in the prototype. Nothing is sent.' : ''}</p>
    <button type="button" onClick={onToggle} aria-expanded className="mt-1 flex items-center gap-1 text-[13px] font-semibold text-muted"><ChevronIcon size={16} up />Show less</button>
  </section>
}
