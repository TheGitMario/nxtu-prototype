import { validBannerImage } from './visualAssets.ts'
/** A custom emoji. Anyone adds one with no approval; the person who added it, or an admin, can remove it. */
export interface LocalEmoji { name: string; image: string; official: boolean; addedBy?: string; addedByName?: string; addedAt?: string }
export const BUILTIN_CUSTOM_EMOJI = ['xcoin', 'arena', 'xhq', 'vault', 'forest']
export const MAX_EMOJI_BYTES = 256 * 1024

/** Fictional demo emoji so the X-Team and Community groups have something in them on first open. */
export const SEED_EMOJI: LocalEmoji[] = [
  { name: 'watchman', image: '/art/watchman-original.png', official: true, addedBy: 'demo-ana', addedByName: 'Ana', addedAt: '2026-11-20T10:00:00Z' },
  { name: 'pixel_heart', image: '/art/pixel_heart.png', official: false, addedBy: 'demo-nadia', addedByName: 'Nadia', addedAt: '2026-12-01T09:00:00Z' },
  { name: 'high_fives', image: '/art/fives-original.png', official: false, addedBy: 'demo-rafa', addedByName: 'Rafa', addedAt: '2026-12-02T15:30:00Z' },
]

const seedImage = (image: string) => image.startsWith('/art/')

export function addLocalEmoji(entries: LocalEmoji[], _isAdmin: boolean, input: LocalEmoji): { entries: LocalEmoji[]; error?: string } {
  if (!/^[a-z0-9_]{1,32}$/.test(input.name)) return { entries, error: 'Use letters, numbers and underscores.' }
  if (BUILTIN_CUSTOM_EMOJI.includes(input.name) || entries.some(e => e.name === input.name)) return { entries, error: 'That name is taken.' }
  if (!seedImage(input.image) && (input.image.length > Math.ceil(MAX_EMOJI_BYTES / 3) * 4 + 40 || !input.image.startsWith('data:image/') || !validBannerImage(input.image))) return { entries, error: 'Too big, keep it under 256KB.' }
  return { entries: [...entries, { ...input }] }
}

export const canRemoveEmoji = (entry: LocalEmoji | undefined, isAdmin: boolean, uid: string | undefined) => isAdmin || (!!entry && !!uid && entry.addedBy === uid)

/** Removed emoji leave the picker. Old posts and reactions show the :shortcode: as text instead. */
export function removeLocalEmoji(entries: LocalEmoji[], removed: string[], isAdmin: boolean, name: string, uid?: string): { removed: string[]; error?: string } {
  const entry = entries.find(e => e.name === name)
  if (!BUILTIN_CUSTOM_EMOJI.includes(name) && !entry) return { removed, error: 'This custom emoji is unavailable.' }
  if (BUILTIN_CUSTOM_EMOJI.includes(name) ? !isAdmin : !canRemoveEmoji(entry, isAdmin, uid)) return { removed, error: 'Only the person who added it, or an admin, can remove it.' }
  return { removed: removed.includes(name) ? removed : [...removed, name] }
}
