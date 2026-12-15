import { useState } from 'react'
import type { ItemDefinition, ItemTypeId, Post } from '../types'
import type { AdminAction } from '../services/socialState'
import { MAX_LOCK_AMOUNT } from '../services/socialState'
import ItemSelect from './ItemSelect'
import NumberField from './NumberField'
import Sheet from './Sheet'

/** Admin options in a post's ⋯ menu: Lock it. Same fields as the composer's Lock. Holding enough opens it; nothing is spent. */
export default function LockSheet({ post, items, opener, onClose, onSave }: { post: Post; items: ItemDefinition[]; opener: HTMLElement | null; onClose(): void; onSave(action: AdminAction, key: string): string | null }) {
  const [item, setItem] = useState<ItemTypeId>('candy_cane')
  const [amount, setAmount] = useState(3)
  const [error, setError] = useState(''), [key] = useState(() => `lock-${Date.now()}-${Math.random()}`)
  const save = () => { const failure = onSave({ kind: 'lock_post', postId: post.id, lock: { itemTypeId: item, amount } }, key); if (failure) setError(failure); else onClose() }
  return <Sheet className="reward-config-sheet" title="Lock it" returnFocus={opener} onClose={onClose} footer={<div className="reward-sheet-actions"><button type="button" onClick={onClose}>Cancel</button><button type="button" onClick={save}>Lock it</button></div>}>
    <p className="reward-context">{post.body}</p>
    <div className="mt-3 grid gap-4 sm:grid-cols-2">
      <ItemSelect label="Item that opens it" items={items.map(i => ({ id: i.id, name: i.name }))} value={item} onChange={setItem} />
      <NumberField id="post-lock-amount" label="How many it needs" value={amount} min={1} max={MAX_LOCK_AMOUNT} presets={[1, 3, 5, 10]} onChange={value => setAmount(value ?? 1)} />
    </div>
    <p className="reward-context">Holding enough opens it. Nothing is ever spent.</p>
    {error && <p role="alert" className="text-sm text-red">{error}</p>}
  </Sheet>
}
