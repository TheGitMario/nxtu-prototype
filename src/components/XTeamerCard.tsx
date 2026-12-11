import type { CSSProperties } from 'react'
import ReleaseImage from './ReleaseImage'
import { avatarAssetFor } from '../services/avatarAssets'
import { cardColours, type CardColour } from '../services/onboarding'

export interface XTeamerCardData {
  uid: string; photo?: string; name: string; role?: string; since?: string; house?: string | null
  wizard?: string | null; helps?: string | null; into?: string | null
}

/** Background for a card colour. Violet and Gold are drawn on the boards; the others follow the same recipe. */
export function cardBackground(colour: CardColour = 'violet') {
  if (colour === 'violet') return 'linear-gradient(155deg,#7B3BF0 0%,#3A1080 42%,#0B0B0C 100%)'
  if (colour === 'gold') return 'linear-gradient(155deg,#F5C542 0%,#8A5A10 42%,#0B0B0C 100%)'
  const hex = cardColours[colour]
  return `linear-gradient(155deg,${hex} 0%,color-mix(in srgb,${hex} 45%,#0B0B0C) 42%,#0B0B0C 100%)`
}

const PersonGlyph = () => <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>

/**
 * The X-Teamer card that builds up during onboarding.
 * `filled` says which parts are known; `lit` marks the newest piece in gold.
 */
export default function XTeamerCard({ data, size = 'std', dim = false, colour = 'violet', filled, lit = [], label }: {
  data: XTeamerCardData; size?: 'std' | 'big'; dim?: boolean; colour?: CardColour
  filled: { person: boolean; tags: boolean; house: boolean; wizard: boolean }
  lit?: ('tags' | 'wizard')[]; label?: string
}) {
  const photo = data.photo ?? avatarAssetFor(data.uid)
  const cell = (key: string, title: string, value: string | null | undefined, ok: boolean, placeholder: string, glow: boolean) =>
    <div key={key} className={glow ? 'lit' : ok && value ? '' : 'gh'}><small>{title}</small><b>{ok && value ? value : placeholder}</b></div>
  const style = dim ? undefined : { background: cardBackground(colour) } as CSSProperties
  return <div className={`xcard ${size === 'big' ? 'big' : ''} ${dim ? 'dim' : ''}`} style={style} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    <span className="sheen" />
    <ReleaseImage landing name="brand-x-mark-white" alt="" className="wmk" imgClassName="wmk-img" />
    <div className="in">
      <div className="top"><span>X-Teamer</span><span>{filled.house && data.house ? `House ${data.house}` : 'House ·  ·  ·'}</span></div>
      {filled.person
        ? photo ? <ReleaseImage name={photo} alt="" className="ph0" imgClassName="ph0-img" objectPosition="50% 30%" /> : <div className="ghph"><PersonGlyph /></div>
        : <div className="ghph"><PersonGlyph /></div>}
      {filled.person ? <>
        <div className="nm">{data.name}</div>
        <div className="rl">{data.role}</div>
      </> : <>
        <div className="ghl" style={{ width: 170, height: 30, marginTop: 16 }} />
        <div className="ghl" style={{ width: 140, marginTop: 10 }} />
      </>}
      <div className="gr">
        {cell('since', 'Since', data.since, filled.person, 'Your start', false)}
        {cell('wizard', 'Wizard', data.wizard, filled.wizard, 'Coming up', lit.includes('wizard'))}
        {cell('helps', 'Helps with', data.helps, filled.tags, 'Your tags', lit.includes('tags'))}
        {cell('into', 'Into', data.into, filled.tags, 'Your tags', lit.includes('tags'))}
      </div>
      <div className="bt"><span>Keep moving forward</span><span style={{ opacity: .75 }}>Year 1 · {nextYear(data.since)}</span></div>
    </div>
  </div>
}

/** "Dec 2026" becomes "Dec 2027": the first anniversary. */
function nextYear(since?: string) {
  const match = since?.match(/^(\w+) (\d{4})$/)
  return match ? `${match[1]} ${Number(match[2]) + 1}` : 'Year one'
}

/** The small card used in the New at X-Team post. */
export function XTeamerMini({ data, colour = 'violet' }: { data: XTeamerCardData; colour?: CardColour }) {
  const photo = data.photo ?? avatarAssetFor(data.uid)
  return <div className="xmini" aria-hidden="true" style={{ background: cardBackground(colour) }}>
    <div className="xmini-top"><span>X-Teamer</span><span>{data.house ?? ''}</span></div>
    {photo && <ReleaseImage name={photo} alt="" className="xmini-photo" objectPosition="50% 30%" />}
    <div className="xmini-name">{data.name}</div>
    <div className="xmini-role">{data.role}</div>
  </div>
}
