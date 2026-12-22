import { useState } from 'react'
import type { ItemTypeId, Person } from '../types'
import { ledgerFor, type SocialState } from '../services/socialState'
import { formatDay } from '../services/feedLogic'
import PersonLink from './PersonLink'
import Sheet from './Sheet'
export default function Ledger({ state, viewer, ownerUid, itemNames, onClose, opener, onPost, people, active = true }: { active?: boolean; people: Person[]; state: SocialState; viewer: Person; ownerUid: string; itemNames: Record<string, string>; onClose(): void; opener: HTMLElement | null; onPost(id: string, opener: HTMLElement): void }) {
  const [item, setItem] = useState<ItemTypeId | 'all'>('all')
  const entries = ledgerFor(state, viewer, ownerUid).filter(entry => item === 'all' || item === entry.itemTypeId)
  return <Sheet active={active} title="Coin / item history" wide onClose={onClose} returnFocus={opener}>
    <p className="text-xs text-green">Only you see this · newest first</p>
    <label className="my-4 flex items-center gap-3 text-sm">Item<select value={item} onChange={event => setItem(event.target.value as ItemTypeId | 'all')} className="min-h-10 min-w-0 flex-1 border-2 border-line bg-card px-2"><option value="all">All items</option>{Object.entries(itemNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
    <p className="mb-3 text-xs leading-5 text-muted">Starting balances include activity before this demo. This history records every move you make in this session. Dev bar tests and Admin adjustments also add lines here.</p>
    {entries.length ? <ol className="divide-y divide-line border-y border-line">{entries.map(entry => <li key={entry.id} className="py-4">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-semibold">{entry.why === 'admin_correction' ? 'Balance adjustment' : entry.why === 'space_spend' ? 'Space purchase' : entry.why === 'space_give' ? 'Space gift' : entry.why === 'vault_refund' ? 'Vault refund' : entry.why === 'vault_review' ? 'Review reward' : entry.why === 'reward' ? 'Challenge reward' : entry.why === 'thanks_sent' ? 'Thanks sent' : 'Thanks received'}</p><p className="mt-1 text-xs text-muted">{entry.publishedAt && formatDay(entry.publishedAt)} · {entry.refType === 'space' ? (entry.refId === 'vault' ? 'The Vault' : 'XForest') : entry.otherUid === 'nxtu' ? 'NXTU' : <PersonLink uid={entry.otherUid}>{people.find(person => person.uid === entry.otherUid)?.displayName ?? 'Fictional X-Teamer'}</PersonLink>}</p></div><p className="shrink-0 text-right font-label text-sm">{entry.delta > 0 ? '+' : '−'}{Math.abs(entry.delta).toLocaleString('en-US')}<span className="mt-1 block text-[11px] text-muted">{itemNames[entry.itemTypeId]}</span></p></div>
      <div className="mt-2 flex items-center justify-between gap-3 text-xs"><span>{entry.reason && <span>{entry.reason} · </span>}{entry.refType === 'post' ? <button type="button" onClick={event => onPost(entry.refId, event.currentTarget)} className="min-h-8 text-accent hover:underline">Open post</button> : entry.refType === 'admin' ? 'Fictional balance test / correction' : 'Demo Space transaction'}</span><span className="text-muted">Balance after · {entry.balanceAfter.toLocaleString('en-US')}</span></div>
    </li>)}</ol> : <p className="bg-page p-4 text-sm">No {item === 'all' ? 'item moves' : itemNames[item]} in this session yet. Send thanks or take a reward challenge to start your history.</p>}
  </Sheet>
}
