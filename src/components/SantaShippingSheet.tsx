import { useState } from 'react'
import type { Person, ShippingDetails } from '../types'
import { santaShippingAccess, santaShippingFor, type SocialState, type SocialWorld } from '../services/socialState'
import SavedShippingDetails from './SavedShippingDetails'
import ShippingForm from './ShippingForm'
import Sheet from './Sheet'

export default function SantaShippingSheet({ world, state, viewer, opener, onClose, onSave }: {
  world: SocialWorld; state: SocialState; viewer: Person; opener: HTMLElement | null
  onClose(): void; onSave(details: ShippingDetails): string | null
}) {
  const [editing, setEditing] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const access = santaShippingAccess(world,viewer)
  const details = santaShippingFor(world,state,viewer)
  const recipient = world.people?.find(person => person.uid === access?.recipientUid)
  return <Sheet title="Secret Santa shipping" wide returnFocus={opener} onClose={onClose}>
    {!access ? <p className="text-sm text-muted">No shipping details are available for this preview account.</p> : editing ? (
      <ShippingForm santa saved={details ?? undefined} onCancel={() => setEditing(false)} onSave={value => {
        const error = onSave(value)
        if (!error) { setEditing(false); setRevealed(false) }
        return error
      }} />
    ) : <>
      <p className="shipping-privacy">Fictional shipping preview for {recipient?.displayName ?? 'the recipient'}.</p>
      {details ? <>
        <button type="button" aria-expanded={revealed} className="min-h-11 text-sm font-semibold text-accent" onClick={() => setRevealed(value => !value)}>
          {revealed ? 'Hide shipping details' : 'Show shipping details'}
        </button>
        {revealed && <SavedShippingDetails details={details} />}
      </> : <p className="mt-3 text-sm text-muted">No shipping details saved.</p>}
      {access.canEdit && <div className="mt-3"><button type="button" className="primary-button min-h-11 px-4 text-sm font-semibold"
        onClick={() => setEditing(true)}>{details ? 'Edit shipping details' : 'Add shipping details'}</button></div>}
    </>}
  </Sheet>
}
