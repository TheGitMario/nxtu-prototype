import type { ItemCategory, ItemDefinition, LedgerEntry, SpaceOrder } from '../types.ts'
import { DEMO_NOW } from './feedLogic.ts'
import { canReadItems } from './permissions.ts'
import { itemBalance, itemsFor, ledgerFor, type SocialState, type SocialWorld, type Viewer } from './socialState.ts'

export const itemCategories: Record<ItemCategory, string> = {
  coins: 'Coins and tokens', vault: 'From the Vault', collectibles: 'Collectibles',
}
export const productImages: Record<string,{ name: string; landing?: boolean; className?: string; objectPosition?: string }> = {
  'XLBL tee':{name:'vault-xlbl-tee-back'}, 'Welcome kit':{name:'row-welcome-kit',landing:true},
  'KMF desk mat':{name:'vault-kmf-wordmark'}, 'A tree in XForest':{name:'space-xforest-cover',className:'pixel-art',objectPosition:'50% 60%'},
}
export const itemCategory = (item: ItemDefinition): ItemCategory => item.type ?? 'coins'
export const itemEnded = (item: ItemDefinition, now = DEMO_NOW) => !!item.endsAt && Date.parse(item.endsAt) <= now
const vaultItemKey = (label: string) => 'vault:' + label
const orderName = (order: SpaceOrder) => order.itemLabel === 'X-Team tee' ? 'XLBL tee' : order.itemLabel

interface InventoryItem extends ItemDefinition { held: number; earned: number; spent: number; order?: SpaceOrder }

export function itemInventory(world: SocialWorld, state: SocialState, viewer: Viewer, uid: string, now = DEMO_NOW): InventoryItem[] {
  if (!canReadItems(viewer, uid)) return []
  const known = itemsFor(world, state)
  const moves = ledgerFor(state, viewer, uid)
  const orders = [...(world.orders ?? []), ...state.orders].filter(order => order.uid === uid)
  const held = known.flatMap(item => {
    if (itemEnded(item, now)) return []
    const changes = moves.filter(entry => entry.itemTypeId === item.id)
    const count = itemBalance(world, state, uid, item.id)
    const start = world.startingBalances[uid]?.[item.id] ?? 0
    if (!start && !count && !changes.length) return []
    const spent = changes.reduce((sum, move) => sum + Math.max(0, -move.delta), 0)
    const credited = start + changes.reduce((sum, move) => sum + Math.max(0, move.delta), 0)
    return [{ ...item, held: count, earned: Math.max(credited, count + spent), spent, order: undefined }]
  }).sort((a,b) => Number(!a.held) - Number(!b.held))
  return [...held, ...orders.map(order => ({
    id: vaultItemKey(orderName(order)), icon: 'preset:badge', name: orderName(order), showInTopBar: false,
    type: 'vault' as const, held: 1, earned: 1, spent: 0, order,
  }))]
}

/** Apply expirations once per person and item. Repeated runs preserve the same ledger. */
export function settleSeasonItems(world: SocialWorld, state: SocialState, now: number): SocialState {
  let ledger = state.ledger
  let itemDelta = state.itemDelta
  const holders = new Set([...Object.keys(world.startingBalances), ...Object.keys(state.itemDelta)])
  for (const item of itemsFor(world, state)) {
    if (item.id === 'xcoin' || !itemEnded(item, now)) continue
    for (const uid of holders) {
      const id = JSON.stringify(['season_end', item.id, uid, item.endsAt])
      const amount = itemBalance(world, state, uid, item.id)
      if (amount <= 0 || ledger.some(move => move.id === id)) continue
      ledger = [...ledger, { id, uid, itemTypeId: item.id, delta: -amount, balanceAfter: 0, why: 'season_end',
        reason: item.season ? `${item.season} ended` : 'Item ended', refType: 'admin', refId: item.id, otherUid: 'nxtu', publishedAt: item.endsAt! }]
      itemDelta = { ...itemDelta, [uid]: { ...itemDelta[uid], [item.id]: (itemDelta[uid]?.[item.id] ?? 0) - amount } }
    }
  }
  return ledger === state.ledger ? state : { ...state, ledger, itemDelta }
}

export function releaseLedger(world: SocialWorld, state: SocialState, viewer: Viewer, uid: string) {
  if (!canReadItems(viewer, uid)) return []
  const counts: Record<string, number> = {}
  const orders = [...(world.orders ?? []), ...state.orders].filter(order => order.uid === uid)
    .sort((a,b) => a.placedAt.localeCompare(b.placedAt))
  const acquired: LedgerEntry[] = orders.flatMap(order => {
    const itemTypeId = vaultItemKey(orderName(order))
    counts[itemTypeId] = (counts[itemTypeId] ?? 0) + 1
    if (order.openingInventory) return []
    return [{ id: order.id, uid, itemTypeId, delta: 1, balanceAfter: counts[itemTypeId], why: 'vault_order',
      reason: orderName(order), otherUid: 'vault', refType: 'space', refId: 'vault', orderId: order.id, publishedAt: order.placedAt }]
  })
  return [...ledgerFor(state, viewer, uid), ...acquired].sort((a,b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
}
