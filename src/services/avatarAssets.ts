// Only bundled portraits for the fictional roster can resolve to a local asset.
const portraitKeys = new Set([
  'lucia', 'nadia', 'rafa', 'teo', 'kwame', 'priya', 'ana', 'eugenia', 'diego', 'vault',
  'mateo', 'klara', 'kenji', 'amara', 'sofia', 'diego-morales', 'hannah', 'tariq', 'beatriz',
  'liam', 'nadia-benali', 'viktor', 'mei-ling', 'lucas', 'ananya', 'samir', 'freja', 'gabe',
])

const portraits: Record<string,string> = {
  lucia:'persona-lucia-martin', nadia:'persona-nadia-khan', rafa:'persona-rafa-alves',
  teo:'persona-teo-benitez', kwame:'persona-kwame-owusu', priya:'persona-priya-rao',
  ana:'persona-ana-silva', eugenia:'persona-eugenia-sosa', diego:'persona-diego-ibarra', mateo:'persona-mateo-alvarez',
}

export function avatarAssetFor(uid: string): string | null {
  if (!uid.startsWith('demo-')) return null
  const key = uid.slice(5)
  return Object.hasOwn(portraits,key) ? portraits[key] : portraitKeys.has(key) ? `/art/avatars/${key}.webp` : null
}
