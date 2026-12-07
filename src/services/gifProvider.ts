export interface GifItem {
  id: string
  slug: string
  title: string
  width: number
  height: number
  previewUrl: string
  stillUrl: string
  url: string
}

export interface GifCategory { label: string; query: string }
export interface GifQuery { customerId: string; page?: number; signal?: AbortSignal }
export interface GifPage { items: GifItem[]; hasNext: boolean }

const catalog = [
  ['high-five', 'High five!', 'High Five'],
  ['team-high-five', 'Team high five', 'High Five'],
  ['ship-it', 'Ship it!', 'Ship It'],
  ['nice-landing', 'Nice landing', 'Ship It'],
  ['confetti', 'Confetti celebration', 'Celebrate'],
  ['tiny-victory', 'Tiny victory', 'Celebrate'],
  ['coffee-break', 'Coffee break', 'Coffee'],
  ['iced-coffee', 'Iced coffee time', 'Coffee'],
  ['big-heart', 'Big heart', 'Reactions'],
  ['good-point', 'Good point', 'Reactions'],
  ['mind-blown', 'Mind blown', 'Reactions'],
  ['thinking', 'Let me think', 'Reactions'],
] as const
const localItems = catalog.map(([slug, title]) => {
  const url = `/art/gifs/${slug}.svg`
  return { id: `demo-gif-${slug}`, slug, title, width: 240, height: 160, url, previewUrl: url, stillUrl: `/art/gifs/${slug}-still.svg` }
})
const mockCategories = [...new Set(catalog.map(([, , category]) => category))].map(label => ({ label, query: label }))
const stillFallback = '/art/gifs/placeholder.svg'
const pageSize = 24
const validDimension = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 8192

function klipyMedia(url: unknown): url is string {
  if (typeof url !== 'string') return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password &&
      (parsed.hostname === 'klipy.com' || parsed.hostname.endsWith('.klipy.com'))
  } catch {
    return false
  }
}

export function validGif(item: GifItem): boolean {
  if (!item || typeof item.id !== 'string' || !item.id || typeof item.slug !== 'string' || !item.slug ||
    typeof item.title !== 'string' || !item.title || !validDimension(item.width) || !validDimension(item.height)) return false
  const local = localItems.find(entry => entry.id === item.id)
  if (local) return item.url === local.url && item.previewUrl === local.previewUrl && item.stillUrl === local.stillUrl &&
    item.width === local.width && item.height === local.height
  return klipyMedia(item.url) && klipyMedia(item.previewUrl) && (klipyMedia(item.stillUrl) || item.stillUrl === stillFallback)
}

const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' ? value as Record<string, unknown> : {}
const entries = (value: unknown): unknown[] => Array.isArray(value) ? value : []
function variant(file: unknown, formats: string[], sizes: string[]) {
  for (const size of sizes) {
    for (const format of formats) {
      const { url, width, height } = object(object(object(file)[size])[format])
      if (klipyMedia(url) && validDimension(width) && validDimension(height)) return { url, width, height }
    }
  }
}

function normalize(value: unknown): GifItem[] {
  return entries(value).flatMap(entry => {
    const { id, slug, title, file } = object(entry)
    if ((typeof id !== 'string' && typeof id !== 'number') || typeof slug !== 'string' || typeof title !== 'string') return []
    const full = variant(file, ['webp', 'gif'], ['md', 'hd', 'sm', 'xs'])
    if (!full) return []
    const preview = variant(file, ['webp', 'gif'], ['sm', 'xs'])
    const still = variant(file, ['jpg'], ['md', 'sm', 'hd', 'xs'])
    const item = { ...full, id: String(id), slug, title: title.trim() || 'GIF', previewUrl: preview?.url ?? full.url, stillUrl: still?.url ?? stillFallback }
    return validGif(item) ? [item] : []
  })
}

export function createGifProvider({ appKey, fetcher = fetch, locale = 'us', language = 'en' }: { appKey?: string; fetcher?: typeof fetch; locale?: string; language?: string } = {}) {
  const key = appKey?.trim()
  const recent = new Map<string, GifItem[]>()
  const searchTerms = new WeakMap<GifItem, string>()
  async function request(route: string, { customerId, page = 1, signal }: GifQuery, q?: string, body?: object) {
    const url = new URL(`https://api.klipy.com/api/v1/${encodeURIComponent(key!)}/gifs/${route}`)
    if (!body) url.search = new URLSearchParams({
      page: String(page), per_page: String(pageSize), customer_id: customerId, locale: route === 'categories' ? `${language}_${locale.toUpperCase()}` : locale,
      content_filter: 'high', format_filter: 'webp,gif,jpg', ...(q ? { q } : {}),
    }).toString()
    const response = await fetcher(url, body ? {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
    } : { signal })
    if (!response.ok) throw new Error('KLIPY request failed')
    const payload = object(await response.json())
    if (payload.result === false) throw new Error('KLIPY request failed')
    return payload.data
  }

  async function list(route: string, options: GifQuery, offline: GifItem[], q?: string): Promise<GifPage> {
    if (!key) {
      const start = ((options.page ?? 1) - 1) * pageSize
      return { items: offline.slice(start, start + pageSize), hasNext: start + pageSize < offline.length }
    }
    const data = await request(route, options, q)
    const items = normalize(object(data).data ?? data)
    if (q) for (const item of items) searchTerms.set(item, q)
    return { items, hasNext: object(data).has_next === true }
  }

  return {
    trending: (options: GifQuery) => list('trending', options, localItems),
    search: (q: string, options: GifQuery) => {
      const terms = q.trim().toLowerCase().split(/\s+/)
      const found = localItems.filter((item, i) => terms.every(term => `${item.title} ${catalog[i][2]}`.toLowerCase().includes(term)))
      return list('search', options, found, q)
    },
    async categories(options: GifQuery): Promise<GifCategory[]> {
      if (!key) return mockCategories
      const data = await request('categories', options)
      return entries(object(data).data ?? object(data).categories ?? data).flatMap(item => {
        const { name, label, query, searchterm, search_term } = object(item)
        const term = query ?? searchterm ?? search_term
        const category = name ?? label
        return typeof category === 'string' && category ? [{ label: category, query: typeof term === 'string' && term ? term : category }] : []
      })
    },
    recent: (options: GifQuery) => list(`recent/${encodeURIComponent(options.customerId)}`, options, recent.get(options.customerId) ?? []),
    async recordShare(item: GifItem, customerId: string) {
      if (key) {
        await request(`share/${encodeURIComponent(item.slug)}`, { customerId }, undefined, { customer_id: customerId, q: searchTerms.get(item) ?? '' })
        return
      }
      const previous = recent.get(customerId) ?? []
      recent.set(customerId, [item, ...previous.filter(entry => entry.id !== item.id)].slice(0, pageSize))
    },
    clearMockRecents: () => recent.clear(),
  }
}

const browserLocale = typeof navigator !== 'undefined' ? new Intl.Locale(navigator.language || 'en-US') : undefined
const region = browserLocale?.region
export const gifProvider = createGifProvider({
  appKey: import.meta.env?.DEV ? import.meta.env.VITE_KLIPY_APP_KEY : undefined,
  locale: region?.length === 2 ? region.toLowerCase() : 'us',
  language: browserLocale?.language.length === 2 ? browserLocale.language : 'en',
})

export function rememberSentGif(item: GifItem | undefined, customerId: string) {
  if (item) void gifProvider.recordShare(item, customerId).catch(() => {
    // Posting has already succeeded. A provider outage only affects the Recent list.
  })
}
