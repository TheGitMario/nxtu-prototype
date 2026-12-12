import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { applyFilter, POST_FILTERS, visiblePosts } from '../src/services/feedLogic.ts'
import { FAVORITE_SPACES_KEY, favoritesFor, readFavorites, saveFavorites, sortFavoritesFirst, toggleFavorite } from '../src/services/favoriteSpaces.ts'

test('a person keeps at most two favorite Spaces; a third is refused until one is unstarred', () => {
  let favorites = {}
  for (const id of ['vault', 'standin-2']) {
    const result = toggleFavorite(favorites, 'demo-lucia', id)
    assert.equal(result.ok, true)
    if (result.ok) favorites = result.favorites
  }
  assert.deepEqual(toggleFavorite(favorites, 'demo-lucia', 'xforest'), { ok: false, reason: 'full' })
  const removed = toggleFavorite(favorites, 'demo-lucia', 'vault')
  assert.ok(removed.ok && !removed.added)
  if (removed.ok) assert.deepEqual(favoritesFor(removed.favorites, 'demo-lucia'), ['standin-2'])
  assert.deepEqual(favoritesFor(favorites, 'demo-teo'), [], 'favorites are per person')
})

test('starred Spaces come first in the order they were starred; the rest keep their order', () => {
  const spaces = ['vault', 'standin-0', 'xforest', 'standin-1', 'standin-2'].map(id => ({ id }))
  assert.deepEqual(sortFavoritesFirst(spaces, ['standin-2', 'xforest']).map(space => space.id), ['standin-2', 'xforest', 'vault', 'standin-0', 'standin-1'])
  assert.deepEqual(sortFavoritesFirst(spaces, []).map(space => space.id), spaces.map(space => space.id))
})

test('Favorites filter shows only posts from starred Spaces, newest first', () => {
  assert.equal(POST_FILTERS[1], 'Favorites')
  const feed = visiblePosts(mockData.posts, mockData.groups, 'demo-lucia')
  assert.deepEqual(applyFilter(feed, 'Favorites'), [], 'nothing starred, nothing shown')
  const shown = applyFilter(feed, 'Favorites', ['standin-0'])
  assert.ok(shown.length > 0 && shown.every(post => post.spaceId === 'standin-0'))
  const times = applyFilter(feed, 'Favorites', ['standin-0', 'vault']).map(post => Date.parse(post.publishedAt))
  assert.deepEqual(times, [...times].sort((a, b) => b - a))
})

test('favorites survive a reload and ignore broken storage', () => {
  const store = new Map<string, string>()
  const storage = { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, value) } }
  saveFavorites({ 'demo-lucia': ['vault'] }, storage)
  assert.deepEqual(readFavorites(storage), { 'demo-lucia': ['vault'] })
  store.set(FAVORITE_SPACES_KEY, '{"demo-lucia":["a","b","c"],"demo-teo":"x"}')
  assert.deepEqual(readFavorites(storage), { 'demo-lucia': ['a', 'b'] })
  store.set(FAVORITE_SPACES_KEY, 'not json')
  assert.deepEqual(readFavorites(storage), {})
})
