import type { Post } from '../types.ts'

/** Favourite Spaces: each person stars up to two. Desktop shows them in the sidebar and the Feed rail; phone Hub lists them first. */
export const FAVORITE_SPACES_MAX = 2
export const FAVORITE_SPACES_KEY = 'nxtu-favorite-spaces'
export type FavoriteSpaces = Record<string, string[]>

export type FavoriteToggle = { ok: true; favorites: FavoriteSpaces; added: boolean } | { ok: false; reason: 'full' }

/** The Hub calls The Vault just “Vault”; everything else uses the Space's name. */
export const spaceLabel = (space: { id: string; name: string }): string => space.id === 'vault' ? 'Vault' : space.name

export function favoritesFor(favorites: FavoriteSpaces, uid: string, spaceIds?: readonly string[]): string[] {
  const own = favorites[uid] ?? []
  return spaceIds ? own.filter(id => spaceIds.includes(id)) : [...own]
}

export function toggleFavorite(favorites: FavoriteSpaces, uid: string, spaceId: string): FavoriteToggle {
  const own = favorites[uid] ?? []
  if (own.includes(spaceId)) return { ok: true, added: false, favorites: { ...favorites, [uid]: own.filter(id => id !== spaceId) } }
  if (own.length >= FAVORITE_SPACES_MAX) return { ok: false, reason: 'full' }
  return { ok: true, added: true, favorites: { ...favorites, [uid]: [...own, spaceId] } }
}

/** Favourites first, in the order they were starred; the rest keep their order. */
export function sortFavoritesFirst<T extends { id: string }>(spaces: readonly T[], favoriteIds: readonly string[]): T[] {
  const rank = (id: string) => { const index = favoriteIds.indexOf(id); return index < 0 ? favoriteIds.length : index }
  return spaces.map((space, index) => ({ space, index })).sort((a, b) => rank(a.space.id) - rank(b.space.id) || a.index - b.index).map(row => row.space)
}

export function favoritePosts(posts: readonly Post[], favoriteIds: readonly string[]): Post[] {
  return posts.filter(post => !!post.spaceId && favoriteIds.includes(post.spaceId))
}

export function readFavorites(storage?: Pick<Storage, 'getItem'>): FavoriteSpaces {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(FAVORITE_SPACES_KEY) ?? '{}')
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return Object.fromEntries(Object.entries(parsed as Record<string, unknown>)
      .filter((entry): entry is [string, string[]] => Array.isArray(entry[1]) && entry[1].every(id => typeof id === 'string'))
      .map(([uid, ids]) => [uid, [...new Set(ids)].slice(0, FAVORITE_SPACES_MAX)]))
  } catch { return {} }
}

export function saveFavorites(favorites: FavoriteSpaces, storage?: Pick<Storage, 'setItem'>): void {
  try { storage?.setItem(FAVORITE_SPACES_KEY, JSON.stringify(favorites)) } catch { /* The session still works when browser storage is blocked. */ }
}
