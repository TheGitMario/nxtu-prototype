/**
 * The Vault, adapted from Creative Services' wireframe (v14): storefronts, collections, styles with fit, color and size,
 * size guides, fit feedback, X-Starter pre-orders, and a Manage view for admins and the Vault team.
 * Everything here is fictional demo data. Prices are resolved from this catalog at checkout, never from the screen.
 */
export type Storefront = 'Global' | 'Brazil'
export const STOREFRONTS: Storefront[] = ['Global', 'Brazil']
export const CATEGORIES = ['Tees', 'Hoodies', 'Outerwear', 'Hats', 'Accessories', 'Tech', 'Travel', 'Drinkware'] as const
export const COLLECTIONS = ['XLBL', 'Legacy Lab'] as const

export interface VaultPhoto { label: string; src: string }
export interface VaultColor { name: string; swatch: string; photos: VaultPhoto[]; sizes?: string[] }
export interface VaultFit { name: string; guide: string; colors: VaultColor[] }
export interface VaultStyle {
  name: string; category: string; price: number; was: number | null; photos: VaultPhoto[]
  guide?: string; sizes?: string[]; fits?: VaultFit[]
  /** null means no limit. */
  stock: number | null
  /** Sizes the Vault team switched off. */
  offSizes: string[]
}
export interface VaultProduct { id: string; name: string; collection: string; description: string; styles: VaultStyle[]; storefronts: Storefront[]; hidden: boolean; addedAt: string }
export interface VaultFocal { x: number; y: number }
/** A banner in the Vault's carousel. The phone can show its own picture; each size keeps its own crop. */
export interface VaultFeature {
  id: string; collection: string; eyebrow: string; title: string; line: string; image: string
  mobileImage?: string; desktopFocal?: VaultFocal; mobileFocal?: VaultFocal
  /** What the button opens: a collection on Shop, the X-Starter page, or no button. */
  target?: 'collection' | 'starter' | 'none'; buttonText?: string; buttonColor?: 'white' | 'black' | 'purple'
  startsAt?: string | null; endsAt?: string | null
}
export const featureTarget = (f: VaultFeature) => f.target ?? (f.collection ? 'collection' : 'none')
/** Where a banner's button goes, in the words of the admin list. */
export const featureOpens = (f: VaultFeature) => ({ none: 'No button', starter: 'Opens X-Starter pre-orders', collection: `Opens ${f.collection}` })[featureTarget(f)]
export const featureFocal = (f: VaultFeature, phone: boolean): VaultFocal => (phone ? f.mobileFocal : f.desktopFocal) ?? (phone ? { x: 50, y: 30 } : { x: 50, y: 35 })
export const liveFeatures = (list: VaultFeature[], now: number) => list.filter(f => (!f.startsAt || Date.parse(f.startsAt) <= now) && (!f.endsAt || Date.parse(f.endsAt) > now))
export interface VaultStarter { goal: number; startCount: number; endsAt: string | null; status: 'open' | 'made' | 'cancelled'; pitch: string }
export interface VaultStore { open: boolean; unit: 'in' | 'cm'; shipsTo: string; closedNote: string }
export interface VaultLine { productId: string; style: string; fit?: string; color?: string; size?: string; giftUid?: string; qty?: number }
export const MAX_QTY = 10
export const qtyOf = (line: { qty?: number }) => line.qty ?? 1
export interface VaultOrderStatus { status: string; tracking?: string; at?: string }
export interface VaultState {
  products: VaultProduct[]
  featured: Record<Storefront, VaultFeature[]>
  starter: Record<string, VaultStarter>
  stores: Record<Storefront, VaultStore>
  bags: Record<string, VaultLine[]>
  orderStatus: Record<string, VaultOrderStatus>
  /** Reviews people wrote after a delivered order. Older saved states have none. */
  reviews?: VaultUserReview[]
  /** X-Coins for someone's first review of an item. 0 turns the reward off. */
  reviewReward?: number
}
export interface VaultUserReview { id: string; uid: string; productId: string; key: string; rating: number; fit?: -1 | 0 | 1; size?: string; quote: string; at: string }
export const REVIEW_REWARD = 5
/** The most an admin can pay for a review. */
export const MAX_REVIEW_REWARD = 100
export const reviewRewardOf = (vault: VaultState) => vault.reviewReward ?? REVIEW_REWARD
/** Reviews are grouped by size guide when an item has one, so every tee in the same fit shares its fit notes. */
export const reviewKeyOf = (vault: VaultState, productId: string, styleName?: string, fit?: string) => {
  const product = vault.products.find(row => row.id === productId)
  const style = findStyle(product, styleName ?? product?.styles[0]?.name ?? '') ?? product?.styles[0]
  return guideFor(style, fit ?? style?.fits?.[0]?.name)?.key ?? productId
}
/** A delivered, non pre-order Vault order of this item that the person hasn't reviewed yet. */
export function reviewableOrder<O extends { id: string; uid: string; spaceId: string; status: string; productId?: string; preorderOf?: string; placedAt: string }>(vault: VaultState, orders: readonly O[], uid: string, productId: string): O | undefined {
  if ((vault.reviews ?? []).some(review => review.uid === uid && review.productId === productId)) return undefined
  return orders.filter(order => order.uid === uid && order.spaceId === 'vault' && order.productId === productId && !order.preorderOf && (vault.orderStatus[order.id]?.status ?? order.status) === 'delivered')
    .sort((a, b) => b.placedAt.localeCompare(a.placedAt))[0]
}

export interface VaultGuide { fit: string; instruction: string; columns: string[]; sizes: string[]; measurements: (number | [number, number])[][] }
const teeHow = 'Measure a tee you own laid flat. Chest is measured across from armpit to armpit.'
const jacketHow = 'Measure a jacket you own laid flat. Chest width is measured from armpit to armpit.'
const headHow = 'Wrap a soft tape around your head just above your eyebrows and ears.'
const body = ['Size', 'Chest width', 'Body length'], four = ['S', 'M', 'L', 'XL']
export const VAULT_GUIDES: Record<string, VaultGuide> = {
  oversizedTee: { fit: 'Oversized unisex', instruction: teeHow, columns: body, sizes: four, measurements: [[21, 27.5], [22, 28.5], [23, 29.5], [24, 30.5]] },
  unisexTee: { fit: 'Regular unisex', instruction: teeHow, columns: body, sizes: four, measurements: [[18.5, 27], [20, 28], [22, 29], [24, 30]] },
  hoodie: { fit: 'Relaxed unisex', instruction: 'Measure a hoodie you own laid flat. Chest is measured across from armpit to armpit.', columns: body, sizes: four, measurements: [[22, 26], [23, 27], [24, 28], [25, 29]] },
  codeTee: { fit: 'Slim unisex', instruction: teeHow, columns: body, sizes: four, measurements: [[18, 27], [19.5, 28], [21, 29], [22.5, 30]] },
  brTee: { fit: 'Regular unisex', instruction: teeHow, columns: body, sizes: four, measurements: [[19.7, 26.8], [20.9, 27.6], [22, 28.3], [23.2, 29.1]] },
  coach: { fit: 'Regular unisex', instruction: jacketHow, columns: body, sizes: four, measurements: [[21, 27], [22, 28], [23, 29], [24, 30]] },
  bomber: { fit: 'Relaxed unisex', instruction: jacketHow, columns: body, sizes: four, measurements: [[22, 25.5], [23, 26.5], [24, 27.5], [25, 28.5]] },
  varsity: { fit: 'Boxy unisex', instruction: jacketHow, columns: body, sizes: four, measurements: [[22, 25], [23, 26], [24, 27], [25, 28]] },
  cap: { fit: 'Adjustable, low profile', instruction: `${headHow} The back strap adjusts the fit.`, columns: ['Size', 'Head circumference'], sizes: ['One size'], measurements: [[[21.3, 23.6]]] },
  beanie: { fit: 'Stretch fit', instruction: headHow, columns: ['Size', 'Head circumference'], sizes: ['One size'], measurements: [[[20.5, 23.6]]] },
}

/** Fit: -1 runs small, 0 true to size, 1 runs big. Reviews are sample comments from fictional X-Teamers. */
export interface VaultReview { uid: string; size?: string; fit?: -1 | 0 | 1; quote: string }
export const VAULT_REVIEWS: Record<string, VaultReview[]> = {
  oversizedTee: [
    { uid: 'demo-nadia', size: 'M', fit: 0, quote: 'Roomy through the shoulders. My usual M gives me the oversized fit I wanted.' },
    { uid: 'demo-teo', size: 'L', fit: 1, quote: 'The body runs long on me. I’d size down for a closer fit.' },
    { uid: 'demo-priya', size: 'S', fit: 1, quote: 'Wide sleeves and extra room around the chest. Good heavy cotton.' },
  ],
  unisexTee: [
    { uid: 'demo-rafa', size: 'M', fit: 0, quote: 'My usual medium worked. Sits closer to the shoulders than the oversized one.' },
    { uid: 'demo-kwame', size: 'L', fit: 0, quote: 'Hits right at the hip. Easy to layer under a jacket.' },
    { uid: 'demo-eugenia', size: 'S', fit: -1, quote: 'A little snug through the chest. I’d size up for more room.' },
  ],
  hoodie: [
    { uid: 'demo-kwame', size: 'M', fit: 0, quote: 'Fits like my usual hoodie, with room for a tee underneath.' },
    { uid: 'demo-nadia', size: 'L', fit: 0, quote: 'The cuffs sit right at my wrists. The lining feels soft.' },
    { uid: 'demo-teo', size: 'S', fit: 1, quote: 'Wider in the body than I expected, which I like for layering.' },
  ],
  codeTee: [
    { uid: 'demo-priya', size: 'M', fit: -1, quote: 'Closer around the chest than my other medium tees.' },
    { uid: 'demo-rafa', size: 'L', fit: 0, quote: 'My usual size works for a fitted look. The wash has a nice faded texture.' },
    { uid: 'demo-eugenia', size: 'S', fit: -1, quote: 'The sleeves sit snug. Go up a size if you want more room.' },
  ],
  cap: [
    { uid: 'demo-teo', size: 'One size', fit: 0, quote: 'The strap adjusted easily. The low crown sits where I like it.' },
    { uid: 'demo-kwame', size: 'One size', fit: -1, quote: 'I’m at the larger end of the range and wear it almost fully open.' },
  ],
  sun: [
    { uid: 'demo-nadia', quote: 'Light enough to wear all afternoon. Saw a sample at the Lisbon meetup.' },
    { uid: 'demo-rafa', quote: 'Matte finish looks good in person. Hinges feel solid.' },
  ],
}
export const FIT_LABELS = ['Runs small', 'True to size', 'Runs big'] as const

const p = (label: string, src: string): VaultPhoto => ({ label, src })
const one = (name: string, category: string, price: number, photos: VaultPhoto[], extra: Partial<VaultStyle> = {}): VaultStyle =>
  ({ name, category, price, was: null, photos, stock: null, offSizes: [], ...extra })
const item = (id: string, name: string, description: string, style: VaultStyle, extra: Partial<VaultProduct> = {}): VaultProduct =>
  ({ id, name, collection: '', description, styles: [style], storefronts: ['Global'], hidden: false, addedAt: '2026-11-01T12:00:00Z', ...extra })

export function vaultSeed(): VaultState {
  const products: VaultProduct[] = [
    { id: 'belong', name: 'Belong Everywhere', collection: 'XLBL', description: 'One design, two ways to wear it. Heavy cotton, washed for a lived-in feel.', storefronts: ['Global', 'Brazil'], hidden: false, addedAt: '2026-12-01T12:00:00Z', styles: [
      one('Tee', 'Tees', 480, [p('Front', 'belong-tee'), p('Back', 'belong-tee-back'), p('Chest graphic', 'belong-tee-detail')], { fits: [
        { name: 'Oversized', guide: 'oversizedTee', colors: [
          { name: 'Washed Black', swatch: '#343336', photos: [p('Front', 'belong-tee'), p('Back', 'belong-tee-back'), p('Chest graphic', 'belong-tee-detail')] },
          { name: 'Bone', swatch: '#D7CCBA', photos: [p('Front', 'oversized-bone-front'), p('Back', 'oversized-bone-back')], sizes: ['S', 'M', 'L'] }] },
        { name: 'Unisex', guide: 'unisexTee', colors: [
          { name: 'Washed Black', swatch: '#343336', photos: [p('Front', 'unisex-black-front'), p('Back', 'unisex-black-back')] },
          { name: 'Slate', swatch: '#667789', photos: [p('Front', 'unisex-slate-front'), p('Back', 'unisex-slate-back')] }] }] }),
      one('Hoodie', 'Hoodies', 650, [p('Front', 'belong-hoodie'), p('Back', 'belong-hoodie-back'), p('Fabric', 'hoodie-detail')], { guide: 'hoodie', sizes: four, stock: 40 }),
    ] },
    { id: 'code', name: 'Code Classics', collection: 'Legacy Lab', description: 'Vintage wash with a pixel graphic from the early X-Team years.', storefronts: ['Global', 'Brazil'], hidden: false, addedAt: '2026-11-26T12:00:00Z', styles: [
      one('Tee', 'Tees', 420, [p('Front', 'code-tee'), p('Back', 'code-tee-back')], { guide: 'codeTee', sizes: four, stock: 25 })] },
    item('sun', 'X-Team Sunglasses', 'Matte black frames, dark lenses, light enough for a full day outside.', one('Sunglasses', 'Accessories', 500, [p('Three-quarter', 'sunglasses'), p('Front', 'sun-front')]), { addedAt: '2026-12-05T12:00:00Z' }),
    item('field', 'Field Notes Cap', 'Washed cotton, low crown, adjustable strap.', one('Cap', 'Hats', 300, [p('Three-quarter', 'field-cap'), p('Back strap', 'cap-back')], { was: 380, guide: 'cap', sizes: ['One size'] }), { storefronts: ['Global', 'Brazil'] }),
    item('coach', 'Coaches Jacket', 'Snap-front nylon with a pointed collar and elastic cuffs.', one('Jacket', 'Outerwear', 780, [p('Front', 'coach'), p('Back', 'coach-back')], { guide: 'coach', sizes: four, stock: 12 })),
    item('bomber', 'Bomber Jacket', 'Rib-knit trim and a zip pocket on the sleeve.', one('Jacket', 'Outerwear', 890, [p('Product', 'bomber')], { guide: 'bomber', sizes: four, stock: 8 })),
    item('varsity', 'Varsity Jacket', 'Contrast sleeves, snap closure, striped ribbing.', one('Jacket', 'Outerwear', 1050, [p('Product', 'varsity')], { guide: 'varsity', sizes: four, stock: 6 })),
    item('yoga', 'Yoga Mat', 'Roll-up mat with a removable carry strap.', one('Mat', 'Accessories', 420, [p('Product', 'yoga')])),
    item('desk', 'Desk Mat', 'Wide, low-profile desk mat with a violet wave.', one('Mat', 'Accessories', 350, [p('Product', 'desk-mat')])),
    item('beanie', 'Ribbed Beanie', 'Cuffed rib-knit with a small tonal patch.', one('Beanie', 'Hats', 260, [p('Product', 'beanie')], { guide: 'beanie', sizes: ['One size'] })),
    item('sleeve', 'Laptop Sleeve', 'Padded zip sleeve for carrying a laptop on its own.', one('Sleeve', 'Tech', 380, [p('Product', 'laptop-sleeve')])),
    item('case', 'Laptop Case', 'Smoke-gray two-piece hard shell that snaps on.', one('Case', 'Tech', 410, [p('Product', 'laptop-case')])),
    item('phone', 'Phone Case', 'Slim case in charcoal or violet.', one('Case', 'Tech', 290, [p('Product', 'phone-case')])),
    item('airpods', 'AirPods Case', 'Matte cover with a violet pull tab.', one('Case', 'Tech', 180, [p('Product', 'airpods')])),
    item('fivepanel', 'Five-Panel Hat', 'Low-profile five-panel with an adjustable strap.', one('Hat', 'Hats', 320, [p('Product', 'five-panel')], { guide: 'cap', sizes: ['One size'] })),
    item('suitcase', 'Carry-On Suitcase', 'Hard shell, telescoping handle, spinner wheels.', one('Suitcase', 'Travel', 1100, [p('Product', 'suitcase')], { stock: 4 })),
    item('passport', 'Passport Sleeve', 'Slim textured sleeve with a violet lining.', one('Sleeve', 'Travel', 240, [p('Product', 'passport')])),
    item('tumbler', 'Insulated Tumbler', 'Stainless steel with a lid and reusable straw.', one('Tumbler', 'Drinkware', 390, [p('Product', 'tumbler')])),
    item('flask', 'Insulated Flask', 'Streamlined stainless flask with a screw cap.', one('Flask', 'Drinkware', 360, [p('Product', 'flask')])),
    item('mug', 'Ceramic Mug', 'Satin-black mug with a cream inside.', one('Mug', 'Drinkware', 220, [p('Three-quarter', 'mug'), p('From above', 'mug-top')]), { storefronts: ['Global', 'Brazil'] }),
    item('daypack', 'XLBL Daypack', 'Black daypack with a front zip pocket.', one('Backpack', 'Travel', 560, [p('Product', 'daypack')]), { collection: 'XLBL', addedAt: '2026-11-28T12:00:00Z' }),
    item('sling', 'XLBL Crossbody Sling', 'Compact sling with one adjustable strap. Made and shipped in Brazil.', one('Sling', 'Travel', 460, [p('Product', 'sling')]), { collection: 'XLBL', storefronts: ['Brazil'] }),
    item('brtee', 'Garment-Dyed Tee', 'Dark gray garment-dyed cotton, regular unisex fit. Made and shipped in Brazil.', one('Tee', 'Tees', 420, [p('Front', 'br-tee'), p('Back', 'br-tee-back')], { guide: 'brTee', sizes: four }), { collection: 'Legacy Lab', storefronts: ['Brazil'] }),
  ]
  const xlbl = (id: string): VaultFeature => ({ id, collection: 'XLBL', eyebrow: 'Featured collection', title: 'Belong Everywhere', line: 'XLBL gear for wherever you work.', image: 'xlbl-wide', mobileImage: 'xlbl', target: 'collection', buttonText: 'Explore the collection', buttonColor: 'white' })
  const legacy = (id: string): VaultFeature => ({ id, collection: 'Legacy Lab', eyebrow: 'Legacy Lab', title: 'Code Classics', line: 'Vintage washes and pixel graphics.', image: 'legacy-wide', mobileImage: 'legacy', target: 'collection', buttonText: 'Explore the collection', buttonColor: 'white' })
  return {
    products,
    featured: { Global: [xlbl('g1'), legacy('g2')], Brazil: [xlbl('b1'), legacy('b2')] },
    starter: { sun: { goal: 25, startCount: 18, endsAt: '2027-01-15T23:59:00Z', status: 'open', pitch: 'Help this first run reach its minimum. If it misses, everyone gets their X-Coins back.' } },
    stores: {
      Global: { open: true, unit: 'cm', shipsTo: 'Everywhere we ship today', closedNote: '' },
      Brazil: { open: true, unit: 'cm', shipsTo: 'Brazil only', closedNote: '' },
    },
    bags: {},
    orderStatus: { 'demo-order-tee': { status: 'shipped', tracking: 'XT 4821 9937 US', at: '2026-12-03T09:00:00Z' } },
    reviews: [],
    reviewReward: REVIEW_REWARD,
  }
}

export const VAULT_ART = ['xlbl-wide', 'legacy-wide', 'xstarter-hero', 'xlbl', 'legacy'] as const
export const artUrl = (slug: string) => `/art/vault/${slug}.webp`

export const vaultOf = (state: { vault?: VaultState }) => state.vault ?? vaultSeed()
export const bagKey = (uid: string, storefront: Storefront) => `${uid}:${storefront}`

/** What a shopper sees in a storefront: open store, not hidden, listed in it. Preview shows everything to the Vault team. */
export const shelf = (vault: VaultState, storefront: Storefront) => vault.products.filter(product => !product.hidden && product.storefronts.includes(storefront))
export const findStyle = (product: VaultProduct | undefined, name: string) => product?.styles.find(style => style.name === name)
export const starterFor = (vault: VaultState, productId: string) => {
  const campaign = vault.starter[productId]
  return campaign && campaign.status !== 'cancelled' ? campaign : undefined
}
export const isPreorder = (vault: VaultState, productId: string) => vault.starter[productId]?.status === 'open'

export function sizesFor(style: VaultStyle | undefined, fit?: string, color?: string) {
  if (!style) return []
  const chosenFit = style.fits?.find(f => f.name === fit)
  const chosenColor = chosenFit?.colors.find(c => c.name === color)
  const all = chosenColor?.sizes ?? (chosenFit ? VAULT_GUIDES[chosenFit.guide]?.sizes : style.sizes) ?? []
  return all
}
/** Every size this style comes in for the chosen fit, so sizes that don't exist in a colour show greyed out instead of vanishing. */
export function allSizesFor(style: VaultStyle | undefined, fit?: string) {
  if (!style) return []
  const chosenFit = style.fits?.find(f => f.name === fit) ?? style.fits?.[0]
  return (chosenFit ? VAULT_GUIDES[chosenFit.guide]?.sizes : style.sizes) ?? []
}
/** Default choices: the first fit and its first colour, and the size when there is only one. */
export function defaultPick(style: VaultStyle | undefined) {
  const fit = style?.fits?.[0], color = fit?.colors[0]
  const sizes = sizesFor(style, fit?.name, color?.name)
  return { fit: fit?.name ?? '', color: color?.name ?? '', size: sizes.length === 1 ? sizes[0] : '' }
}
export function photosFor(style: VaultStyle | undefined, fit?: string, color?: string) {
  if (!style) return []
  const chosenFit = style.fits?.find(f => f.name === fit) ?? style.fits?.[0]
  return chosenFit?.colors.find(c => c.name === color)?.photos ?? chosenFit?.colors[0]?.photos ?? style.photos
}
export const guideFor = (style: VaultStyle | undefined, fit?: string) => {
  const key = style?.fits?.find(f => f.name === fit)?.guide ?? style?.guide
  return key ? { key, guide: VAULT_GUIDES[key] } : null
}

/** The next choice a shopper still has to make, or '' when the line is ready for the cart. */
export function missingChoice(style: VaultStyle | undefined, line: Partial<VaultLine>) {
  if (!style) return 'Choose a style'
  if (style.fits?.length && !line.fit) return 'Choose a fit'
  if (style.fits?.length && !line.color) return 'Choose a colour'
  const sizes = sizesFor(style, line.fit, line.color)
  if (sizes.length > 1 && !line.size) return 'Choose a size'
  return ''
}

export function preorderCount(vault: VaultState, orders: readonly { preorderOf?: string; id: string; status: string; qty?: number }[], productId: string) {
  const campaign = vault.starter[productId]
  if (!campaign) return 0
  return campaign.startCount + orders.filter(order => order.preorderOf === productId && (vault.orderStatus[order.id]?.status ?? order.status) !== 'refunded').reduce((sum, order) => sum + qtyOf(order), 0)
}

/** What closing an X-Starter touches: every pre-order on its counter, including the sample ones the demo starts with. */
export function starterTotals(vault: VaultState, orders: readonly { preorderOf?: string; id: string; status: string; qty?: number; price: number }[], productId: string) {
  const campaign = vault.starter[productId]
  if (!campaign) return { count: 0, missing: 0, refund: 0 }
  const count = preorderCount(vault, orders, productId)
  const waiting = orders.filter(order => order.preorderOf === productId && (vault.orderStatus[order.id]?.status ?? order.status) === 'preordered')
  const price = vault.products.find(row => row.id === productId)?.styles[0]?.price ?? 0
  return { count, missing: Math.max(0, campaign.goal - count), refund: campaign.startCount * price + waiting.reduce((sum, order) => sum + order.price, 0) }
}

export interface LineInfo { product: VaultProduct; style: VaultStyle; price: number; qty: number; total: number; photo: string; label: string; detail: string; preorder: boolean }
export function lineInfo(vault: VaultState, line: VaultLine): LineInfo | null {
  const product = vault.products.find(product => product.id === line.productId)
  const style = findStyle(product, line.style)
  if (!product || !style) return null
  const detail = [line.fit, line.color, line.size && line.size !== 'One size' ? `Size ${line.size}` : ''].filter(Boolean).join(' · ')
  return { product, style, price: style.price, qty: qtyOf(line), total: style.price * qtyOf(line), photo: photosFor(style, line.fit, line.color)[0]?.src ?? '', label: product.styles.length > 1 ? `${product.name} ${style.name}` : product.name, detail, preorder: isPreorder(vault, product.id) }
}

/** Why a line can't be bought right now, or '' when it can. Checked when adding and again at checkout. */
export function lineProblem(vault: VaultState, storefront: Storefront, line: VaultLine, inBag = 0): string {
  const store = vault.stores[storefront]
  if (!store?.open) return `The ${storefront} storefront is closed right now.`
  const product = vault.products.find(product => product.id === line.productId)
  const style = findStyle(product, line.style)
  if (!product || !style || product.hidden || !product.storefronts.includes(storefront)) return 'This item is not in this storefront anymore.'
  if (vault.starter[product.id]?.status === 'cancelled') return 'This pre-order was called off.'
  const missing = missingChoice(style, line)
  if (missing) return missing + '.'
  const sizes = sizesFor(style, line.fit, line.color)
  if (line.size && sizes.length && !sizes.includes(line.size)) return `Size ${line.size} isn’t made in this one.`
  if (line.size && style.offSizes.includes(line.size)) return `Size ${line.size} is sold out.`
  if (style.stock !== null && style.stock < inBag + qtyOf(line)) return style.stock - inBag <= 0 ? 'Sold out.' : `Only ${style.stock - inBag} left.`
  return ''
}

const today = () => new Date().toISOString()
export const updateVault = <S extends { vault?: VaultState }>(state: S, change: (vault: VaultState) => VaultState): S => ({ ...state, vault: change(vaultOf(state)) })

export function addToBag(vault: VaultState, uid: string, storefront: Storefront, line: VaultLine): { vault: VaultState; error: string } {
  const key = bagKey(uid, storefront), bag = vault.bags[key] ?? []
  const already = bag.filter(row => row.productId === line.productId && row.style === line.style).reduce((sum, row) => sum + qtyOf(row), 0)
  const error = lineProblem(vault, storefront, line, already)
  if (error) return { vault, error }
  const same = bag.findIndex(row => sameLine(row, line))
  if (same >= 0) {
    if (qtyOf(bag[same]) >= MAX_QTY) return { vault, error: `Up to ${MAX_QTY} of one item.` }
    return { vault: { ...vault, bags: { ...vault.bags, [key]: bag.map((row, i) => i === same ? { ...row, qty: qtyOf(row) + 1 } : row) } }, error: '' }
  }
  return { vault: { ...vault, bags: { ...vault.bags, [key]: [...bag, { ...line, qty: 1 }] } }, error: '' }
}
const sameLine = (a: VaultLine, b: VaultLine) => a.productId === b.productId && a.style === b.style && (a.fit ?? '') === (b.fit ?? '') && (a.color ?? '') === (b.color ?? '') && (a.size ?? '') === (b.size ?? '') && (a.giftUid ?? '') === (b.giftUid ?? '')
/** The cart stepper. Going above stock or the per-item limit is refused with a line to show. */
export function setLineQty(vault: VaultState, uid: string, storefront: Storefront, index: number, qty: number): { vault: VaultState; error: string } {
  const key = bagKey(uid, storefront), bag = vault.bags[key] ?? [], line = bag[index]
  if (!line || qty < 1) return { vault, error: '' }
  if (qty > MAX_QTY) return { vault, error: `Up to ${MAX_QTY} of one item.` }
  const others = bag.filter((row, i) => i !== index && row.productId === line.productId && row.style === line.style).reduce((sum, row) => sum + qtyOf(row), 0)
  const style = findStyle(vault.products.find(p => p.id === line.productId), line.style)
  if (style?.stock != null && others + qty > style.stock) return { vault, error: `Only ${style.stock} left.` }
  return { vault: { ...vault, bags: { ...vault.bags, [key]: bag.map((row, i) => i === index ? { ...row, qty } : row) } }, error: '' }
}
/** Undo after Remove puts the line back where it was. */
export const restoreLine = (vault: VaultState, uid: string, storefront: Storefront, index: number, line: VaultLine): VaultState => {
  const key = bagKey(uid, storefront), bag = [...(vault.bags[key] ?? [])]
  bag.splice(Math.min(index, bag.length), 0, line)
  return { ...vault, bags: { ...vault.bags, [key]: bag } }
}
export const removeFromBag = (vault: VaultState, uid: string, storefront: Storefront, index: number): VaultState => {
  const key = bagKey(uid, storefront)
  return { ...vault, bags: { ...vault.bags, [key]: (vault.bags[key] ?? []).filter((_, i) => i !== index) } }
}

/* Manage the Vault. Each returns the new state or an error line the form shows. */
export function saveProduct(vault: VaultState, product: VaultProduct): { vault: VaultState; error: string } {
  if (!product.name.trim()) return { vault, error: 'Give it a name.' }
  if (!product.storefronts.length) return { vault, error: 'Pick at least one storefront.' }
  for (const style of product.styles) {
    if (!Number.isSafeInteger(style.price) || style.price <= 0) return { vault, error: 'Prices are whole X-Coins above 0.' }
    if (style.was !== null && (!Number.isSafeInteger(style.was) || style.was <= style.price)) return { vault, error: 'The old price has to be higher than the price.' }
    if (style.stock !== null && (!Number.isSafeInteger(style.stock) || style.stock < 0)) return { vault, error: 'Stock is a whole number, 0 or more. Leave it empty for no limit.' }
    if (!style.photos.length) return { vault, error: 'Add at least one photo.' }
  }
  const exists = vault.products.some(row => row.id === product.id)
  const clean = { ...product, name: product.name.trim(), description: product.description.trim() }
  return { vault: { ...vault, products: exists ? vault.products.map(row => row.id === product.id ? clean : row) : [clean, ...vault.products] }, error: '' }
}
export function newProduct(photo: string): VaultProduct {
  return { id: `new-${Date.now().toString(36)}`, name: '', collection: '', description: '', storefronts: ['Global'], hidden: true, addedAt: today(),
    styles: [one('Standard', 'Accessories', 300, [p('Product', photo)])] }
}
export function saveFeature(vault: VaultState, storefront: Storefront, feature: VaultFeature): { vault: VaultState; error: string } {
  if (!feature.title.trim()) return { vault, error: 'Add a title.' }
  if (feature.title.length > 40) return { vault, error: 'Keep the title under 40 characters.' }
  if (feature.line.length > 90) return { vault, error: 'Keep the line under 90 characters.' }
  const target = featureTarget(feature)
  if (target !== 'none' && !feature.buttonText?.trim()) return { vault, error: 'Add the button text.' }
  if ((feature.buttonText ?? '').length > 30) return { vault, error: 'Keep the button text under 30 characters.' }
  if (target === 'collection' && !feature.collection) return { vault, error: 'Pick the collection the button opens.' }
  if (feature.startsAt && feature.endsAt && Date.parse(feature.endsAt) <= Date.parse(feature.startsAt)) return { vault, error: 'Until has to be after From.' }
  const list = vault.featured[storefront], exists = list.some(row => row.id === feature.id)
  if (!exists && list.length >= 3) return { vault, error: 'Up to 3 banners per storefront.' }
  return { vault: { ...vault, featured: { ...vault.featured, [storefront]: exists ? list.map(row => row.id === feature.id ? feature : row) : [...list, feature] } }, error: '' }
}
export function moveFeature(vault: VaultState, storefront: Storefront, id: string, by: -1 | 1): VaultState {
  const list = [...vault.featured[storefront]], at = list.findIndex(row => row.id === id), to = at + by
  if (at < 0 || to < 0 || to >= list.length) return vault
  ;[list[at], list[to]] = [list[to], list[at]]
  return { ...vault, featured: { ...vault.featured, [storefront]: list } }
}
export const removeFeature = (vault: VaultState, storefront: Storefront, id: string): VaultState =>
  ({ ...vault, featured: { ...vault.featured, [storefront]: vault.featured[storefront].filter(row => row.id !== id) } })
/** The calendar day where the admin is, as YYYY-MM-DD, to compare with a date field. */
export const localDay = (at: Date) => at.toLocaleDateString('en-CA')
export function saveStarter(vault: VaultState, productId: string, campaign: VaultStarter, now = new Date()): { vault: VaultState; error: string } {
  if (!Number.isSafeInteger(campaign.goal) || campaign.goal < 1) return { vault, error: 'The goal is a whole number of pre-orders, 1 or more.' }
  if (campaign.goal > 10000) return { vault, error: 'Keep the goal under 10,000.' }
  // An open campaign can keep the date it already has, so its goal and copy stay editable after it passes.
  if (campaign.endsAt && campaign.endsAt !== vault.starter[productId]?.endsAt && campaign.endsAt.slice(0, 10) <= localDay(now)) return { vault, error: 'Pick a closing date after today.' }
  return { vault: { ...vault, starter: { ...vault.starter, [productId]: campaign } }, error: '' }
}
/** "Ships to" shows in the Shop menu, so an empty one is never saved: the last text stays. */
export const saveStore = (vault: VaultState, storefront: Storefront, store: VaultStore): VaultState =>
  ({ ...vault, stores: { ...vault.stores, [storefront]: store.shipsTo.trim() ? store : { ...store, shipsTo: vault.stores[storefront].shipsTo } } })
export const ORDER_STEPS = ['placed', 'packed', 'shipped', 'delivered'] as const
/** Newest first, for every order list. */
export const newestFirst = <O extends { placedAt: string }>(orders: readonly O[]) => [...orders].sort((a, b) => b.placedAt.localeCompare(a.placedAt))
export const orderStatusLabel = (status: string) => ({ placed: 'Ordered', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', refunded: 'Refunded', preordered: 'Pre-ordered', production: 'In production', planted: 'Planted' } as Record<string, string>)[status] ?? status.charAt(0).toUpperCase() + status.slice(1)

/** What a pre-order's row says about its X-Starter, by where the order is now. The status changes after checkout, so this is never saved on the order. */
export const starterNote = (order: { preorderOf?: string; status: string; price: number }) => !order.preorderOf ? '' : order.status === 'preordered' ? 'Ships if the goal is reached'
  : order.status === 'refunded' ? `Called off · ${order.price.toLocaleString('en-US')} X-Coins returned` : order.status === 'production' ? 'Goal reached' : ''
/** The price for the same row, or '' when the note above already gives it as a refund. */
export const orderPriceLine = (order: { preorderOf?: string; status: string; price: number }) => order.preorderOf && order.status === 'refunded' ? '' : `${order.price.toLocaleString('en-US')} X-Coins`

/** A few orders from other fictional X-Teamers so the Vault team has a queue to work on. */
export const VAULT_SEED_ORDERS = [
  { id: 'vault-seed-1', uid: 'demo-rafa', spaceId: 'vault', itemLabel: 'Code Classics', price: 420, status: 'placed', placedAt: '2026-12-04T14:10:00Z', storefront: 'Brazil', art: 'code-tee', detail: 'Size L' },
  { id: 'vault-seed-2', uid: 'demo-priya', spaceId: 'vault', itemLabel: 'Belong Everywhere Hoodie', price: 650, status: 'placed', placedAt: '2026-12-04T09:30:00Z', storefront: 'Global', art: 'belong-hoodie', detail: 'Size M' },
  { id: 'vault-seed-3', uid: 'demo-kwame', spaceId: 'vault', itemLabel: 'Desk Mat', price: 350, status: 'packed', placedAt: '2026-12-03T16:45:00Z', storefront: 'Global', art: 'desk-mat', detail: '', giftUid: 'demo-teo' },
]
