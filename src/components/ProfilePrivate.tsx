import { useState } from 'react'
import { maskedProfileDetails, type ProfileDetailsField, type SocialState, type SocialWorld } from '../services/socialState'
import { itemInventory } from '../services/releaseItems'
import { isAdministrator } from '../services/permissions'
import type { Person } from '../types'
import ItemIcon from './ItemIcon'
import { LockIcon } from './icons'

export default function ProfilePrivate({ world, state, viewer, person, onShow, onLedger }: {
  world: SocialWorld; state: SocialState; viewer: Person; person: Person
  onShow(uid: string, field: ProfileDetailsField): string | null
  onLedger(opener: HTMLElement, uid: string): void
}) {
  const [shown, setShown] = useState<Partial<Record<ProfileDetailsField,string>>>({})
  const details = maskedProfileDetails(world, state, viewer, person.uid)
  const records = viewer.uid !== person.uid && isAdministrator(viewer) ? itemInventory(world, state, viewer, person.uid) : null
  const counters = records && [...records.reduce((rows,item) => {
    const prior=rows.get(item.id)
    rows.set(item.id,prior ? {...prior,held:prior.held+item.held,earned:prior.earned+item.earned,spent:prior.spent+item.spent} : item)
    return rows
  },new Map<string,typeof records[number]>()).values()]
  return <>
    {details && <section className="release-card profile-private">
      <div className="release-heading">{details.access === 'staff' ? <><h2 className="release-tag pu"><LockIcon size={12}/>Private</h2><span className="fr-hint">Admins and Wizards see this</span></> : <h2>Fulfilment details</h2>}</div>
      <dl>{details.rows.filter(row => details.access !== 'staff' || row.field !== 'location' || !details.rows.some(address => address.field === 'street' && address.masked)).map(row => <div key={row.field} className="profile-private-row"><dt className="fr-k">{row.label}</dt><dd aria-live="polite">{shown[row.field] ?? row.value}</dd>
        {row.masked && <button type="button" className="release-link" aria-label={shown[row.field] ? `Hide ${row.label.toLowerCase()}` : `${row.label}, hidden. Show ${row.label.toLowerCase()}`} onClick={() => {
          const value = shown[row.field] ? undefined : onShow(person.uid, row.field)
          if (value !== null) setShown(values => ({ ...values, [row.field]: value }))
        }}>{shown[row.field] ? 'Hide' : 'Show'}</button>}
      </div>)}</dl>
      <p>{Object.values(shown).some(Boolean) ? 'You opened these just now. Each Show is logged with who and when.' : 'Hidden until you tap Show, so nobody reads them over your shoulder. Each Show is logged.'}</p>
    </section>}
    {counters && <section className="release-card profile-private"><div className="release-heading"><h2>Items</h2><span className="release-tag pu">Admins only</span><button type="button" className="release-link ml-auto" onClick={e => onLedger(e.currentTarget, person.uid)}>History ›</button></div>
      <table><thead><tr><th scope="col">Item</th><th scope="col">Holds</th><th scope="col">Earned</th><th scope="col">Spent</th></tr></thead>
        <tbody>{counters.map(item => <tr key={item.order?.id ?? item.id}><th scope="row"><ItemIcon icon={item.icon} still size={18}/>{item.name}</th>
          <td>{item.held}</td><td>{item.earned}</td><td>{item.spent}</td></tr>)}</tbody></table>
    </section>}
  </>
}
