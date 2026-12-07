// Only bundled portraits for the fictional roster can resolve to a local asset.
const portraitKeys = new Set([
  'lucia', 'nadia', 'rafa', 'teo', 'kwame', 'priya', 'ana', 'eugenia', 'diego', 'vault',
  'mateo', 'klara', 'kenji', 'amara', 'sofia', 'diego-morales', 'hannah', 'tariq', 'beatriz',
  'liam', 'nadia-benali', 'viktor', 'mei-ling', 'lucas', 'ananya', 'samir', 'freja', 'gabe',
])

export function avatarAssetFor(uid: string): string | null {
  if (!uid.startsWith('demo-')) return null
  const key = uid.slice(5)
  return portraitKeys.has(key) ? `/art/avatars/${key}.webp` : null
}
