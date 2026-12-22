import { canAccessCommunityData, canReadItems, privateDetailsAccess, canIssueXCoins, isAdministrator, isSpaceMaker, type PermissionSubject } from './permissions.ts'
import { validGif, type GifItem } from './gifProvider.ts'
import { validBannerFocal, validBannerImage, galleryArtwork } from './visualAssets.ts'
import type { Balance, Banner, CalendarEvent, Group, ItemTypeId, LedgerEntry, Lock, Person, Post, Reply, ThanksJoin, InboxItem, Trophy, TrophyAward, SpaceDefinition, ShippingDetails, StoreItem, SpaceOrder, SpaceSubmission, TreePlanting, Profile, RewardConfig, Milestone, XCoinIssuanceAudit } from '../types.ts'
import { itemTypes as seedItems, santaShippingAssignment } from '../mock/mockData.ts'
import type { ItemDefinition } from '../types.ts'
import { canSeeEvent, isClosed } from './community.ts'
import { validateShipping } from './shippingDetails.ts'
import { bagKey, isPreorder, lineInfo, lineProblem, qtyOf, reviewableOrder, reviewKeyOf, reviewRewardOf, starterTotals, vaultOf, VAULT_SEED_ORDERS, type Storefront, type VaultState, type VaultUserReview } from './vault.ts'
import { canFulfillVaultOrders } from './permissions.ts'
import { shippingCountryCode, taxIdLabel } from "./shippingCountries.ts"
import { DEMO_NOW, firstName, formatDay, formatUtc } from './feedLogic.ts'

// Replies, thanks joins and challenge entries for the preview. Pure functions, no browser or Firebase code.
// In production each of these is a trusted Function (SPECS section 8); here they run in memory and answer the same way:
// { ok: true, ... } or { ok: false, error: { code, message, retryable } }.

export type ErrorCode = 'forbidden' | 'not_found' | 'validation_failed' | 'insufficient_balance' | 'limit_reached' | 'request_key_reused' | 'closed'
export interface ActionError { code: ErrorCode; message: string; retryable: boolean }
export type Outcome<T> = { ok: true; state: SocialState; data: T; duplicate: boolean } | { ok: false; error: ActionError }

export interface SocialState {
  removedByModeration?: string[]
  postEdits?: Record<string, Post>
  unlockedMilestones: string[]
  itemTypes: Record<string, ItemDefinition>
  bannerEdits: Record<string, Banner>
  inactiveBannerIds?: string[]
  removedBannerIds: string[]
  bannerOrder: string[]
  reviews: Record<string, { status: 'approved' | 'changes_requested' | 'rejected'; reason: string; byUid: string }>
  adminReceipts: Record<string, { fingerprint: string; ref: string }>
  audit: { id: string; actorUid: string; action: string; target: string; reason: string; at: string; issuance?: XCoinIssuanceAudit }[]
  privateEmail?: Record<string, string>
  shipping: Record<string, ShippingDetails>
  santaShipping: Record<string, ShippingDetails>
  orders: SpaceOrder[]
  /** The Vault's catalog, banners, X-Starter goals, storefronts, carts and order statuses. Seeded on first use. */
  vault?: VaultState
  plantings: TreePlanting[]
  submissions: SpaceSubmission[]
  spaceReceipts: Record<string, { fingerprint: string; balanceAfter: number; ledgerEntryId: string; ref: string }>
  inboxRead: Record<string, string[]>
  inboxDone: Record<string, string[]>
  reactionNotices: InboxItem[]
  earnedTrophies: TrophyAward[]
  replies: Reply[]            // replies added in this session, after the seeded ones
  joins: ThanksJoin[]         // "Say thanks too" added in this session
  paid: Record<string, string[]> // challenge post id -> people NXTU paid a reward to in this session
  coinDelta: Record<string, number> // X-Coin change per person since the demo started
  itemDelta: Record<string, Partial<Record<ItemTypeId, number>>> // change in every other item (candy canes, Arena tokens) per person
  ledger: LedgerEntry[]
  posts: Post[]               // posts published from the + composer in this session
  drafts: Post[]              // private unscheduled content, never included in Feed/search
  scheduled: ScheduledPost[]  // posts waiting for their time, seen only by their author
  banners: Banner[]           // banners an admin added with Put in the banner
  counters: Record<string, Counters> // value counters raised since the demo started (they only go up)
  receipts: Record<string, string>  // requestId -> what the first call made, so a retry returns the first result
  seq: number
}
export interface SocialWorld {
  itemTypes?: readonly ItemDefinition[]; spaceSubmissions?: readonly SpaceSubmission[]; banners?: readonly Banner[]; upNext?: readonly CalendarEvent[]
  people?: readonly Person[]; profiles?: readonly Profile[]; spaces?: readonly SpaceDefinition[]; storeItems?: readonly StoreItem[]; orders?: readonly SpaceOrder[]; treePrice?: number
  posts: readonly Post[]; groups: readonly Group[]; replies: readonly Reply[]; thanksJoins: readonly ThanksJoin[]
  startingBalances: Record<string, Balance>
  inbox?: readonly InboxItem[]; trophies?: readonly Trophy[]; seedTrophyAwards?: readonly TrophyAward[]
  counters?: Record<string, Record<string, number>>
}
export type Viewer = PermissionSubject

const canReadCommunity = (world: SocialWorld, uid: string) =>
  !world.people || canAccessCommunityData(world.people.find(person => person.uid === uid))

export const emptySocial = (): SocialState => ({ unlockedMilestones: [], itemTypes: {}, bannerEdits: {}, removedBannerIds: [], bannerOrder: [], reviews: {}, adminReceipts: {}, audit: [], shipping: {}, santaShipping: {}, orders: [], plantings: [], submissions: [], spaceReceipts: {}, inboxRead: {}, inboxDone: {}, reactionNotices: [], earnedTrophies: [], replies: [], joins: [], paid: {}, coinDelta: {}, itemDelta: {}, ledger: [], posts: [], drafts: [], scheduled: [], banners: [], counters: {}, receipts: {}, seq: 0 })
export const MAX_REPLY_CHARS = 4000
export const MAX_THANKS_LINE = 280
export const THANKS_SHORTCUTS = [10, 20, 50] as const

const fail = (code: ErrorCode, message: string, retryable = false): { ok: false; error: ActionError } => ({ ok: false, error: { code, message, retryable } })
const done = <T>(state: SocialState, data: T, duplicate = false): Outcome<T> => ({ ok: true, state, data, duplicate })

export const allPosts = (world: SocialWorld, state: SocialState): Post[] => [...world.posts, ...state.posts].filter(post => !state.removedByModeration?.includes(post.id)).map(post=>state.postEdits?.[post.id]??post)
export const allReplies = (world: SocialWorld, state: SocialState): Reply[] => [...world.replies, ...state.replies]
export const allJoins = (world: SocialWorld, state: SocialState): ThanksJoin[] => [...world.thanksJoins, ...state.joins]
export const xcoinBalance = (world: SocialWorld, state: SocialState, uid: string): number => (world.startingBalances[uid]?.xcoin ?? 0) + (state.coinDelta[uid] ?? 0)
/** How much of any item a person holds: the starting balance plus what moved since. X-Coins is one item type among others. */
export const itemBalance = (world: SocialWorld, state: SocialState, uid: string, item: ItemTypeId): number =>
  item === 'xcoin' ? xcoinBalance(world, state, uid) : (world.startingBalances[uid]?.[item] ?? 0) + (state.itemDelta[uid]?.[item] ?? 0)
export const balanceFor = (world: SocialWorld, state: SocialState, uid: string): Balance =>
  Object.fromEntries(itemsFor(world, state).map(item => [item.id, itemBalance(world, state, uid, item.id)])) as Balance

export function canSeePost(world: SocialWorld, post: Post, uid: string): boolean {
  if (!canReadCommunity(world, uid)) return false
  if (post.groupId === null) return true
  const group = world.groups.find(group => group.id === post.groupId)
  return !!group && !group.removedPostIds?.includes(post.id) && (group.memberUids.includes(uid) || isAdministrator(world.people?.find(p => p.uid === uid)))
}
export function canReadPost(world: SocialWorld, state: SocialState, post: Post, uid: string) {
  return !state.removedByModeration?.includes(post.id) && canSeePost(world, post, uid) && (!post.lock || itemBalance(world, state, uid, post.lock.itemTypeId) >= post.lock.amount)
}

/** Any Feed post can be a banner target, locked ones included: a locked challenge is worth promoting. Group posts stay inside their group. */
export function globalPostTarget(post: { groupId: string | null; lock?: Lock | null }) {
  return !post.groupId
}

export function globalEventTarget(event: Pick<CalendarEvent, 'kind' | 'groupId'>, groups: readonly Group[]) {
  return event.kind === 'official' || groups.some(group => group.id === event.groupId && group.access === 'open' && !group.removed)
}

/** Private challenge replies are seen by their writer, the challenge author and admins only. */
export function canSeeReply(post: Post, reply: Reply, viewer: Viewer): boolean {
  if ((!reply.entry&&!reply.privateToUid) || post.challenge?.replies !== 'private') return true
  return (reply.privateToUid??reply.authorUid) === viewer.uid || reply.authorUid===viewer.uid || post.authorUid === viewer.uid || isAdministrator(viewer)
}
/** Replies for one post, oldest first. */
export function visibleReplies(world: SocialWorld, state: SocialState, post: Post, viewer: Viewer): Reply[] {
  if ((viewer.accountType && !canAccessCommunityData(viewer)) || !canReadPost(world,state,post,viewer.uid)) return []
  return allReplies(world, state).filter(reply => reply.postId === post.id && canSeeReply(post, reply, viewer))
    .sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt))
}
/** The seeded total plus what this session added (and the viewer may see). */
export function replyCountFor(state: SocialState, post: Post, viewer: Viewer): number {
  return post.replyCount + state.replies.filter(reply => reply.postId === post.id && canSeeReply(post, reply, viewer)).length
}

export interface ThanksView { joinerUids: string[]; joinCount: number; totalCoins: number; latestLines: { uid: string; line: string }[] }
/** The thanks card's numbers: the seeded card plus joins made in this session. */
export function thanksView(state: SocialState, post: Post): ThanksView | null {
  if (!post.thanks) return null
  const added = state.joins.filter(join => join.postId === post.id)
  return {
    joinerUids: [...post.thanks.joinerUids, ...added.map(join => join.uid)],
    joinCount: post.thanks.joinCount + added.length,
    totalCoins: post.thanks.totalCoins + added.reduce((sum, join) => sum + join.coins, 0),
    latestLines: [...[...added].reverse().map(join => ({ uid: join.uid, line: join.line })), ...post.thanks.latestLines].slice(0, 2),
  }
}
/** Thread part one: who said thanks, with coins, original thanker first. */
export function thanksParticipants(world: SocialWorld, state: SocialState, post: Post): { uid: string; line: string; coins: number; gif?: GifItem }[] {
  if (!post.thanks) return []
  return [{ uid: post.authorUid, line: post.body, coins: post.thanks.coins, ...(post.gif ? { gif: post.gif } : {}) }, ...allJoins(world, state).filter(join => join.postId === post.id)]
}
/** The recipient's latest reply, which also shows on the thanks card. */
export function thankedReply(world: SocialWorld, state: SocialState, post: Post): Reply | null {
  const thanked = allReplies(world, state).filter(reply => reply.postId === post.id && reply.byThanked)
    .sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt))
  return thanked.at(-1) ?? null
}

export const hasTaken = (world: SocialWorld, state: SocialState, postId: string, uid: string): boolean =>
  allReplies(world, state).some(reply => reply.postId === postId && reply.entry === true && reply.authorUid === uid)
export const takenCountFor = (state: SocialState, post: Post, world?:SocialWorld): number => (post.challenge?.takenCount ?? 0) + new Set(state.replies.filter(reply => reply.postId === post.id && reply.entry && !world?.replies.some(seed=>seed.postId===post.id&&seed.entry&&seed.authorUid===reply.authorUid)).map(r=>r.authorUid)).size
/** People who can still be paid, or null when there is no limit. */
export function rewardLeft(state: SocialState, post: Post): number | null {
  if (!post.reward || post.reward.maxPeople === null) return null
  return Math.max(0, post.reward.maxPeople - post.reward.paidCount - (state.paid[post.id]?.length ?? 0))
}

export const countWords = (text: string): number => text.trim() === '' ? 0 : text.trim().split(/\s+/).length
export interface ChallengeChecks { photoNeeded: boolean; photoOk: boolean; words: number; minWords: number; maxWords: number | null; wordsOk: boolean; tooLong: boolean; met: boolean }
/** What the sheet shows as you type: only the rules this challenge has. */
export function challengeChecks(challenge: NonNullable<Post['challenge']>, text: string, photo: boolean): ChallengeChecks {
  const words = countWords(text)
  const tooLong = challenge.maxWords !== null && words > challenge.maxWords
  const wordsOk = words >= challenge.minWords && !tooLong
  const photoOk = !challenge.photoRequired || photo
  return { photoNeeded: challenge.photoRequired, photoOk, words, minWords: challenge.minWords, maxWords: challenge.maxWords, wordsOk, tooLong, met: wordsOk && photoOk && (words > 0 || photo) }
}

/** Mentions are typed as @Name and stored as @{uid}. Longest names first so "Ana" never eats "Ana Silva". */
export function mentionsToTokens(text: string, people: readonly Pick<Person, 'uid' | 'displayName'>[]): string {
  return [...people].sort((a, b) => b.displayName.length - a.displayName.length)
    .reduce((out, person) => out.split(`@${person.displayName}`).join(`@{${person.uid}}`), text)
}
/** Say hi opens the reply box with "Welcome, {first name}!" (SPECS 11.7). */
export function sayHiPrefill(post: Post): string { return `Welcome, ${firstName(post.auto?.headline ?? 'there')}!` }
/** The count line on automatic posts grows by one when you tapped the button. */
export function autoCountLine(post: Post, selections: readonly string[] | Record<string,number>): string | null {
  if (!post.auto?.countLine) return null
  const base = Number.parseInt(post.auto.countLine, 10)
  const key = post.auto.kind === 'new_member' ? '👋' : post.auto.kind === 'birthday' ? '🎂' : null
  if (Number.isNaN(base) || key === null) return post.auto.countLine
  const delta = 'includes' in selections && typeof selections.includes === 'function'
    ? Number(selections.includes(key)) : ((selections as Record<string,number>)[key] ?? 0) - (post.reactionCounts[key] ?? 0)
  const n = base + delta
  return post.auto.kind === 'new_member' ? `${n} said hi` : `${n} wish${n === 1 ? '' : 'es'}`
}

/** Value counters (SPECS section 6). Functions only in production, and they only ever go up. */
export type CounterKey = 'thanksGiven' | 'thanksReceived' | 'challengesTaken' | 'posts' | 'replies'
export type Counters = Partial<Record<CounterKey, number>>
const bump = (counters: Record<string, Counters>, uid: string, key: CounterKey): Record<string, Counters> =>
  ({ ...counters, [uid]: { ...counters[uid], [key]: (counters[uid]?.[key] ?? 0) + 1 } })
/** How much a counter has gone up since the demo started. Add it to the seeded counter. */
export const counterDelta = (state: SocialState, uid: string, key: CounterKey): number => state.counters[uid]?.[key] ?? 0

const makeReply = (state: SocialState, fields: Omit<Reply, 'id' | 'publishedAt' | 'reactionCounts'>): { reply: Reply; seq: number } => {
  const seq = state.seq + 1
  // The server sets the time in production. In the preview a new reply lands just after the fixed demo clock.
  return { reply: { ...fields, id: `r-new-${seq}`, publishedAt: new Date(DEMO_NOW + seq * 1000).toISOString(), reactionCounts: { high_five: 0, heart: 0, check: 0 } }, seq }
}
const record = (state: SocialState, requestId: string, ref: string): Record<string, string> => ({ ...state.receipts, [requestId]: ref })

export interface ReplyInput { requestId: string; postId: string; viewer: Viewer; body: string; photos: number; quotedReplyId: string | null; gif?: GifItem }
/** createReply: one level of replies; replying to a reply quotes it. */
export function createReply(world: SocialWorld, state: SocialState, input: ReplyInput): Outcome<{ ref: string }> {
  if (input.requestId in state.receipts) return done(state, { ref: state.receipts[input.requestId] }, true)
  const post = allPosts(world, state).find(item => item.id === input.postId)
  if (!post) return fail('not_found', 'This post is gone.')
  if (!canReadPost(world, state, post, input.viewer.uid)) return fail('forbidden', 'You cannot see this post.')
  if (post.groupId && world.groups.some(g => g.id === post.groupId && isClosed(g))) return fail('closed', 'This group is closed and read only.')
  const body = input.body.trim()
  if (body.length > MAX_REPLY_CHARS) return fail('validation_failed', `Keep it under ${MAX_REPLY_CHARS} characters.`)
  if (input.gif !== undefined && !validGif(input.gif)) return fail('validation_failed', 'Choose a GIF from the picker.')
  if (body === '' && input.photos <= 0 && !input.gif) return fail('validation_failed', 'Write something or add a photo.')
  if (input.quotedReplyId !== null && !visibleReplies(world, state, post, input.viewer).some(reply => reply.id === input.quotedReplyId)) return fail('validation_failed', 'The reply you are quoting is gone.')
  const { reply, seq } = makeReply(state, {
    postId: post.id, authorUid: input.viewer.uid, body, photos: Math.min(1, Math.max(0, input.photos)), quotedReplyId: input.quotedReplyId, ...(input.gif ? { gif: { ...input.gif } } : {}),
    ...(post.challenge?.replies==='private'&&input.quotedReplyId?{privateToUid:allReplies(world,state).find(r=>r.id===input.quotedReplyId)?.privateToUid??allReplies(world,state).find(r=>r.id===input.quotedReplyId)?.authorUid}:{}),
    byThanked: post.type === 'thanks' && post.thanks?.toUid === input.viewer.uid,
  })
  return done({ ...state, replies: [...state.replies, reply], seq, counters: bump(state.counters, input.viewer.uid, 'replies'), receipts: record(state, input.requestId, reply.id) }, { ref: reply.id })
}

export interface JoinInput { requestId: string; postId: string; uid: string; line: string; coins: number; gif?: GifItem }
/** joinThanks: adds to the same card. Coins come from your own balance, never more than you hold, and a retry never sends twice. */
export function joinThanks(world: SocialWorld, state: SocialState, input: JoinInput): Outcome<{ ref: string; balanceAfter: number }> {
  if (input.requestId in state.receipts) return done(state, { ref: state.receipts[input.requestId], balanceAfter: xcoinBalance(world, state, input.uid) }, true)
  const post = allPosts(world, state).find(item => item.id === input.postId)
  if (!post?.thanks) return fail('not_found', 'This thanks card is gone.')
  if (!canReadPost(world, state, post, input.uid)) return fail('forbidden', 'You cannot see this post.')
  if (post.groupId && world.groups.some(g => g.id === post.groupId && isClosed(g))) return fail('closed', 'This group is closed and read only.')
  if (post.thanks.toUid === input.uid) return fail('forbidden', 'This thanks is for you. Reply instead.')
  if (post.authorUid === input.uid || allJoins(world, state).some(join => join.postId === post.id && join.uid === input.uid)) return fail('validation_failed', 'You already said thanks.')
  const line = input.line.trim()
  if (input.gif !== undefined && !validGif(input.gif)) return fail('validation_failed', 'Choose a GIF from the picker.')
  if ((line === '' && !input.gif) || line.length > MAX_THANKS_LINE) return fail('validation_failed', `Write a line of 1 to ${MAX_THANKS_LINE} characters.`)
  if (!Number.isInteger(input.coins) || input.coins < 0) return fail('validation_failed', 'Coins must be a whole number, 0 or more.')
  const held = xcoinBalance(world, state, input.uid)
  if (input.coins > held) return fail('insufficient_balance', `You hold ${held.toLocaleString('en-US')} X-Coins.`)
  const to = post.thanks.toUid
  let next: SocialState = { ...state, joins: [...state.joins, { postId: post.id, uid: input.uid, line, coins: input.coins, ...(input.gif ? { gif: { ...input.gif } } : {}), publishedAt: new Date(POST_CLOCK + (state.seq + 1) * 1000).toISOString() }], seq: state.seq + 1, counters: bump(bump(state.counters, input.uid, 'thanksGiven'), to, 'thanksReceived') }
  if (input.coins > 0) {
    const giverAfter = held - input.coins
    const receiverAfter = xcoinBalance(world, state, to) + input.coins
    const entries: LedgerEntry[] = [
      { id: `l-${next.seq}a`, uid: input.uid, itemTypeId: 'xcoin', delta: -input.coins, balanceAfter: giverAfter, why: 'thanks_sent', refType: 'post', refId: post.id, otherUid: to, publishedAt: new Date(POST_CLOCK + next.seq * 1000).toISOString() },
      { id: `l-${next.seq}b`, uid: to, itemTypeId: 'xcoin', delta: input.coins, balanceAfter: receiverAfter, why: 'thanks_received', refType: 'post', refId: post.id, otherUid: input.uid, publishedAt: new Date(POST_CLOCK + next.seq * 1000).toISOString() },
    ]
    next = { ...next, ledger: [...next.ledger, ...entries], coinDelta: { ...next.coinDelta, [input.uid]: (next.coinDelta[input.uid] ?? 0) - input.coins, [to]: (next.coinDelta[to] ?? 0) + input.coins } }
  }
  const ref = `join-${next.seq}`
  return done({ ...next, receipts: record(state, input.requestId, ref) }, { ref, balanceAfter: xcoinBalance(world, next, input.uid) })
}

export interface ChallengeInput { requestId: string; postId: string; uid: string; text: string; photo: boolean; now?: number }
export interface ChallengeResult { ref: string; reward: { itemTypeId: ItemTypeId; amount: number; ranOut: boolean } | null; balanceAfter: number; unlocked?: boolean; milestone?: { current: number; target: number } }
/** UTC calendar buckets, independent of the reviewer's machine time zone. */
export function rewardPeriod(frequency: string, now: number): string {
  const d=new Date(now)
  if(frequency==='weekly'){d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)}
  return d.toISOString().slice(0,frequency==='monthly'?7:10)
}
export function canSubmitChallenge(world:SocialWorld,state:SocialState,post:Post,uid:string,now=POST_CLOCK):boolean {
  const entries=allReplies(world,state).filter(r=>r.postId===post.id&&r.entry&&r.authorUid===uid)
  if(!entries.length)return true
  const frequency=post.reward?.frequency??'once'
  if(frequency==='once')return false
  if(frequency==='always'||frequency==='max_amount')return true
  return !entries.some(r=>rewardPeriod(frequency,Date.parse(r.publishedAt))===rewardPeriod(frequency,now))
}
export const milestoneProgress=(state:SocialState,post:Post,world?:SocialWorld)=>({current:takenCountFor(state,post,world),target:post.milestone?.target??0,unlocked:state.unlockedMilestones.includes(post.id)})
function payReward(world:SocialWorld,state:SocialState,post:Post,uid:string,now:number):SocialState {
  const reward=post.reward
  if(!reward)return state
  const history=state.ledger.filter(e=>e.why==='reward'&&e.refId===post.id&&e.uid===uid)
  const frequency=reward.frequency??'once'
  if(frequency==='once'&&history.length)return state
  if(['daily','weekly','monthly'].includes(frequency)&&history.some(e=>rewardPeriod(frequency,Date.parse(e.publishedAt!))===rewardPeriod(frequency,now)))return state
  if(!state.paid[post.id]?.includes(uid)&&rewardLeft(state,post)===0)return state
  // Max per person caps the total for every frequency (December round). 'max_amount' stays readable for older posts.
  const remaining=reward.maxAmount!=null?reward.maxAmount-history.reduce((n,e)=>n+e.delta,0):reward.amountEach
  const amount=Math.min(reward.amountEach,remaining)
  if(amount<=0)return state
  const item=reward.itemTypeId,after=itemBalance(world,state,uid,item)+amount
  if(!Number.isSafeInteger(after))return state
  const entry:LedgerEntry={id:`l-${state.seq}-${state.ledger.length}`,uid,itemTypeId:item,delta:amount,balanceAfter:after,why:'reward',refType:'post',refId:post.id,otherUid:'nxtu',publishedAt:new Date(now).toISOString()}
  return {...state,paid:{...state.paid,[post.id]:[...new Set([...(state.paid[post.id]??[]),uid])]},ledger:[...state.ledger,entry],
    ...(item==='xcoin'?{coinDelta:{...state.coinDelta,[uid]:(state.coinDelta[uid]??0)+amount}}:{itemDelta:{...state.itemDelta,[uid]:{...state.itemDelta[uid],[item]:(state.itemDelta[uid]?.[item]??0)+amount}}})}
}
export function takeChallenge(world: SocialWorld, state: SocialState, input: ChallengeInput): Outcome<ChallengeResult> {
  const fingerprint=JSON.stringify([input.uid,input.postId,input.text,input.photo])
  const receipt=state.adminReceipts[`challenge:${input.requestId}`]
  if(receipt&&receipt.fingerprint!==fingerprint)return fail('request_key_reused','Use a new request for this submission.')
  const post = allPosts(world, state).find(item => item.id === input.postId)
  if (!post?.challenge) return fail('not_found', 'This challenge is gone.')
  if (!canReadPost(world, state, post, input.uid)) return fail('forbidden', 'You cannot see this post.')
  if (post.groupId && world.groups.some(g => g.id === post.groupId && isClosed(g))) return fail('closed', 'This group is closed and read only.')
  if(receipt)return done(state,{ref:receipt.ref,reward:null,balanceAfter:xcoinBalance(world,state,input.uid)},true)
  if(input.requestId in state.receipts)return fail('request_key_reused','Use a new request for this submission.')
  if (!canReadCommunity(world, input.uid)) return fail('forbidden', 'This account cannot submit.')
  const now=input.now??POST_CLOCK
  if(!Number.isFinite(now))return fail('validation_failed','Invalid demo time.')
  if(post.challenge.endsAt&&now>=Date.parse(post.challenge.endsAt))return fail('closed','This challenge has ended.')
  if(post.lock&&itemBalance(world,state,input.uid,post.lock.itemTypeId)<post.lock.amount)return fail('forbidden','Hold enough to open this challenge first.')
  if(!canSubmitChallenge(world,state,post,input.uid,now))return fail('validation_failed','You already took this challenge in this reward period.')
  const checks = challengeChecks(post.challenge, input.text, input.photo)
  if(input.text.length>MAX_REPLY_CHARS||!checks.met)return fail('validation_failed','Meet the photo and word requirements first.')
  const {reply:raw,seq}=makeReply(state,{postId:post.id,authorUid:input.uid,body:input.text.trim(),photos:input.photo?1:0,quotedReplyId:null,byThanked:false,entry:true})
  const reply={...raw,publishedAt:new Date(now).toISOString()}
  let next:SocialState={...state,replies:[...state.replies,reply],seq,counters:bump(state.counters,input.uid,'challengesTaken')}
  const milestone=post.milestone,wasUnlocked=state.unlockedMilestones.includes(post.id)
  const reached=!!milestone&&takenCountFor(next,post,world)>=milestone.target
  if(reached&&!wasUnlocked){
    next={...next,unlockedMilestones:[...next.unlockedMilestones,post.id]}
    if(milestone.action==='item'){
      const item=itemsFor(world,next).find(i=>i.id===milestone.itemTypeId)
      if(item)next={...next,itemTypes:{...next.itemTypes,[item.id]:{...item,showInTopBar:true}}}
    }else{
      const participants=[...new Set(allReplies(world,next).filter(r=>r.postId===post.id&&r.entry).map(r=>r.authorUid))]
      for(const participant of participants)next=payReward(world,next,post,participant,now)
    }
  }
  if(!milestone||milestone.action!=='reward'||wasUnlocked)next=payReward(world,next,post,input.uid,now)
  const paid=next.ledger.filter(e=>e.uid===input.uid&&e.refId===post.id&&e.why==='reward').reduce((n,e)=>n+e.delta,0)-state.ledger.filter(e=>e.uid===input.uid&&e.refId===post.id&&e.why==='reward').reduce((n,e)=>n+e.delta,0)
  const reward=post.reward?{itemTypeId:post.reward.itemTypeId,amount:paid,ranOut:paid===0}:null
  return done({...next,receipts:record(state,input.requestId,reply.id),adminReceipts:{...next.adminReceipts,[`challenge:${input.requestId}`]:{fingerprint,ref:reply.id}}},{ref:reply.id,reward,balanceAfter:reward?itemBalance(world,next,input.uid,reward.itemTypeId):xcoinBalance(world,next,input.uid),unlocked:reached&&!wasUnlocked,...(milestone?{milestone:{current:takenCountFor(next,post,world),target:milestone.target}}:{})})
}

/** A right trivia answer pays the optional item once, from NXTU. A wrong answer, or a second answer, pays nothing. */
/** How many people a trivia post has paid so far. */
export function triviaPaidCount(state: SocialState, postId: string): number { return new Set(state.ledger.filter(e => e.why === 'reward' && e.refType === 'post' && e.refId === postId).map(e => e.uid)).size }

export function answerTrivia(world: SocialWorld, state: SocialState, input: { uid: string; postId: string; option: number; now?: number }): { state: SocialState; paid: { itemTypeId: ItemTypeId; amount: number } | null; capped?: boolean } {
  const post = allPosts(world, state).find(item => item.id === input.postId)
  const poll = post?.poll
  if (!post || !poll || poll.promptType !== 'trivia' || !poll.reward || input.option !== poll.correctIndex) return { state, paid: null }
  if (state.ledger.some(e => e.why === 'reward' && e.refId === post.id && e.uid === input.uid)) return { state, paid: null }
  if (poll.reward.maxPeople != null && triviaPaidCount(state, post.id) >= poll.reward.maxPeople) return { state, paid: null, capped: true }
  const now = input.now ?? POST_CLOCK, item = poll.reward.itemTypeId, amount = poll.reward.amount
  const after = itemBalance(world, state, input.uid, item) + amount
  if (!Number.isSafeInteger(after)) return { state, paid: null }
  const entry: LedgerEntry = { id: `l-${state.seq}-${state.ledger.length}-t`, uid: input.uid, itemTypeId: item, delta: amount, balanceAfter: after, why: 'reward', refType: 'post', refId: post.id, otherUid: 'nxtu', publishedAt: new Date(now).toISOString() }
  return { state: { ...state, ledger: [...state.ledger, entry],
    ...(item === 'xcoin' ? { coinDelta: { ...state.coinDelta, [input.uid]: (state.coinDelta[input.uid] ?? 0) + amount } } : { itemDelta: { ...state.itemDelta, [input.uid]: { ...state.itemDelta[input.uid], [item]: (state.itemDelta[input.uid]?.[item] ?? 0) + amount } } }) }, paid: { itemTypeId: item, amount } }
}

/** Everything a post card needs from the social state, worked out once per card. */
export interface PostSocial {
  replyCount: number; thanks: (ThanksView & { coinGivers: number }) | null; thankedReply: Reply | null
  participantUids:string[]; milestone:{current:number;target:number;unlocked:boolean}|null; taken: boolean; canSubmit: boolean; takenCount: number; rewardLeft: number | null; autoCountLine: string | null
  triviaPaid: boolean; triviaLeft: number | null
}
/** Fictional closeness: shared groups and prior direct thanks/reply interactions. No external contacts. */
export function closestParticipants(world:SocialWorld,state:SocialState,post:Post,uid:string):string[]{
 const participants=[...new Set(visibleReplies(world,state,post,world.people?.find(p=>p.uid===uid) ?? { uid }).filter(r=>r.entry).map(r=>r.authorUid))]
 const score=(id:string)=>world.groups.filter(g=>g.memberUids.includes(uid)&&g.memberUids.includes(id)).length+allJoins(world,state).filter(j=>(j.uid===id&&allPosts(world,state).some(p=>p.id===j.postId&&p.thanks?.toUid===uid))).length
 return participants.sort((a,b)=>score(b)-score(a)||a.localeCompare(b))
}
export function postSocial(world: SocialWorld, state: SocialState, post: Post, viewer: Viewer, selections: readonly string[] | Record<string,number>): PostSocial {
  const thanks = thanksView(state, post)
  return {
    replyCount: replyCountFor(state, post, viewer),
    thanks: thanks && { ...thanks, coinGivers: thanksParticipants(world, state, post).filter(person => person.coins > 0).length },
    thankedReply: thankedReply(world, state, post),
    taken: hasTaken(world, state, post.id, viewer.uid), canSubmit: !!post.challenge && canSubmitChallenge(world, state, post, viewer.uid), takenCount: takenCountFor(state, post, world), participantUids:post.auto?.kind === 'challenge_closed' && canSeePost(world,post,viewer.uid) ? [...new Set(post.auto.participantUids ?? [])].filter(uid => world.people?.some(p => p.uid === uid)) : closestParticipants(world,state,post,viewer.uid), milestone:post.milestone?milestoneProgress(state,post,world):null, rewardLeft: rewardLeft(state, post),
    autoCountLine: autoCountLine(post, selections),
    triviaPaid: !!post.poll?.reward && state.ledger.some(e => e.why === 'reward' && e.refType === 'post' && e.refId === post.id && e.uid === viewer.uid),
    triviaLeft: post.poll?.reward?.maxPeople != null ? Math.max(0, post.poll.reward.maxPeople - triviaPaidCount(state, post.id)) : null,
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// The + composer (S05). createPost, scheduled posts and banners. Same Outcome shape as everything above.
// Every rule lives here, not in the sheet: the browser never decides who may post, lock or reward, or how many coins move.

export const MAX_POST_CHARS = 4000
export const MAX_PHOTOS = 10
export const MAX_TEMPLATE_CHARS = 300
export const MAX_POLL_LABEL = 60
export const MAX_WORDS = 500
export const MAX_REWARD_EACH = 10_000
export const MAX_REWARD_PEOPLE = 10_000
export const MAX_LOCK_AMOUNT = 100_000
export const MAX_BANNERS = 3
/** Posts made in the preview land just after the two queued posts, so "newest first" stays true. */
export const POST_CLOCK = Date.parse('2026-12-03T14:00:00Z')
const DAY = 86_400_000
const knownItem = (world: SocialWorld, state: SocialState, id: string) => itemsFor(world, state).some(item => item.id === id && (!item.endsAt || Date.parse(item.endsAt) > DEMO_NOW))

export interface ScheduledPost { post: Post; scheduledFor: string }
export type PollDuration = '1d' | '3d' | '1w'
export const POLL_DURATIONS: readonly { id: PollDuration; days: number; label: string }[] = [
  { id: '1d', days: 1, label: '1 day' }, { id: '3d', days: 3, label: '3 days' }, { id: '1w', days: 7, label: '1 week' },
]
/** When a poll with a preset length ends, counted from the moment it goes out. */
export const pollEndsAt = (duration: PollDuration, startMs: number): string => new Date(startMs + POLL_DURATIONS.find(item => item.id === duration)!.days * DAY).toISOString()
export function pollEndsLabel(endsAt: string, startMs: number): string {
  const days = (Date.parse(endsAt) - startMs) / DAY
  if (Math.abs(days - 1) < 1e-6) return 'Ends in 1 day'
  if (Math.abs(days - 3) < 1e-6) return 'Ends in 3 days'
  if (Math.abs(days - 7) < 1e-6) return 'Ends in 1 week'
  return `Ends ${formatUtc(endsAt)}`
}

export type AddOn =
  | { kind: 'none' }
  | { kind: 'thanks'; toUid: string; coins: number }
  | { kind: 'challenge'; template: string; photoRequired: boolean; minWords: number; maxWords: number | null; replies: 'public' | 'private'; endsAt: string | null
      reward: RewardConfig | null; milestone?: Milestone | null }
  | { kind: 'poll'; options: string[]; endsAt: string; promptType?: 'poll' | 'trivia'; correctIndex?: number; reward?: { itemTypeId: ItemTypeId; amount: number; maxPeople?: number | null } | null }

export interface PostInput {
  requestId: string; viewer: Viewer; groupId: string | null; body: string; photos: number; photoUrls?: string[]; gif?: GifItem; addOn: AddOn
  lock: Lock | null; putInBanner: boolean; scheduledFor: string | null
  /** Plain posts only: tag it as a question. */
  question?: boolean
}
export interface PostResult { ref: string; scheduled: boolean; balanceAfter: number }

const isWhole = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const isFuture = (iso: string | null, after: number): boolean => iso !== null && Number.isFinite(Date.parse(iso)) && Date.parse(iso) > after
const firstLine = (text: string, max: number): string => { const line = text.split('\n')[0].trim(); return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line }

/** createPost: a plain post, Thank, Challenge or Poll, now or scheduled. Admin extras are checked here, whatever the sheet showed. */
export function createPost(world: SocialWorld, state: SocialState, input: PostInput): Outcome<PostResult> {
  const uid = input.viewer.uid
  if (!canAccessCommunityData(input.viewer) || !canReadCommunity(world, uid)) return fail('forbidden', 'Your account cannot post on Feed.')
  if (input.requestId in state.receipts) {
    const ref = state.receipts[input.requestId]
    return done(state, { ref, scheduled: state.scheduled.some(item => item.post.id === ref), balanceAfter: xcoinBalance(world, state, uid) }, true)
  }
  const admin = isAdmin(world, input.viewer)
  const { addOn } = input
  const reward = addOn.kind === 'challenge' ? addOn.reward : addOn.kind === 'poll' ? addOn.reward ?? null : null
  if ((reward !== null || (addOn.kind==='challenge' && !!addOn.milestone) || input.lock !== null || input.putInBanner) && !admin) return fail('forbidden', 'Only admins can add a reward, lock a post or put it in the banner.')
  if (input.groupId !== null) {
    const group = world.groups.find(item => item.id === input.groupId)
    if (!group) return fail('not_found', 'This group is gone.')
    if (isClosed(group)) return fail('closed', 'This group is closed and read only.')
    if (!group.memberUids.includes(uid)) return fail('forbidden', 'Join the group to post in it.')
  }

  const body = input.body.trim()
  if (body.length > MAX_POST_CHARS) return fail('validation_failed', `Keep it under ${MAX_POST_CHARS} characters.`)
  if (!isWhole(input.photos, 0, MAX_PHOTOS)) return fail('validation_failed', `Add 0 to ${MAX_PHOTOS} photos.`)
  if (input.photoUrls && (!Array.isArray(input.photoUrls) || input.photoUrls.length !== input.photos || input.photoUrls.some(url=>typeof url!=='string'||!(galleryArtwork.includes(url)||(url.startsWith('data:image/')&&validBannerImage(url)))))) return fail('validation_failed','Use local raster photos only, one image per attachment.')
  if (input.gif !== undefined && !validGif(input.gif)) return fail('validation_failed', 'Choose a GIF from the picker.')
  const mediaCanStandAlone = (addOn.kind === 'none' && input.photos > 0) ||
    ((addOn.kind === 'none' || addOn.kind === 'thanks') && input.gif)
  if (body === '' && !mediaCanStandAlone) {
    return fail('validation_failed', addOn.kind === 'thanks' ? 'Write your line of thanks.' : addOn.kind === 'challenge' ? 'Write the challenge.' : addOn.kind === 'poll' ? 'Write the poll question.' : 'Write something or add a photo.')
  }

  if (input.scheduledFor !== null) {
    if (!isFuture(input.scheduledFor, POST_CLOCK)) return fail('validation_failed', 'Pick a time in the future.')
    if (addOn.kind === 'thanks') return fail('validation_failed', 'Thanks go out right away, because the coins move when they send.')
    if (input.putInBanner) return fail('validation_failed', 'The banner goes up when the post is live. Post it now to use the banner.')
  }
  if (input.putInBanner && !globalPostTarget(input)) return fail('forbidden', 'Only Feed posts can go in the banner.')
  const startMs = input.scheduledFor !== null ? Date.parse(input.scheduledFor) : POST_CLOCK

  if (input.lock !== null) {
    if (addOn.kind !== 'none' && addOn.kind !== 'challenge') return fail('validation_failed', 'Lock it works on plain posts and challenges.')
    if (!knownItem(world, state, input.lock.itemTypeId) || !isWhole(input.lock.amount, 1, MAX_LOCK_AMOUNT)) return fail('validation_failed', `Pick an item and a whole number from 1 to ${MAX_LOCK_AMOUNT.toLocaleString('en-US')}.`)
  }

  const held = xcoinBalance(world, state, uid)
  if (addOn.kind === 'thanks') {
    if (addOn.toUid === uid) return fail('validation_failed', 'You cannot thank yourself.')
    if (!Object.hasOwn(world.startingBalances, addOn.toUid)) return fail('not_found', 'Pick someone to thank.')
    if (body.length > MAX_THANKS_LINE) return fail('validation_failed', `Keep your line under ${MAX_THANKS_LINE} characters.`)
    if (!isWhole(addOn.coins, 0, Number.MAX_SAFE_INTEGER)) return fail('validation_failed', 'Coins must be a whole number, 0 or more.')
    if (addOn.coins > held) return fail('insufficient_balance', `You hold ${held.toLocaleString('en-US')} X-Coins.`)
  }
  if (addOn.kind === 'challenge') {
    const template = addOn.template.trim()
    if (template === '' || template.length > MAX_TEMPLATE_CHARS) return fail('validation_failed', `Write the reply template, up to ${MAX_TEMPLATE_CHARS} characters.`)
    if (!isWhole(addOn.minWords, 0, MAX_WORDS)) return fail('validation_failed', `The fewest words is a whole number from 0 to ${MAX_WORDS}.`)
    if (addOn.maxWords !== null && !isWhole(addOn.maxWords, Math.max(1, addOn.minWords), MAX_WORDS)) return fail('validation_failed', 'The most words must be at least the fewest, and at least 1.')
    if (addOn.endsAt !== null && !isFuture(addOn.endsAt, startMs)) return fail('validation_failed', 'The end date must be in the future.')
    if(addOn.milestone && (!isWhole(addOn.milestone.target,1,10000) || !['reward','item'].includes(addOn.milestone.action) || !knownItem(world,state,addOn.milestone.itemTypeId) || (addOn.milestone.action==='reward'&&!addOn.reward))) return fail('validation_failed','Choose a valid community goal and item; reward unlocks need a reward.')
    if(addOn.milestone && addOn.milestone.action==='reward' && addOn.reward && addOn.reward.maxPeople!==null && addOn.milestone.target>addOn.reward.maxPeople) return fail('validation_failed','The community goal can’t be bigger than Stop after.')
    if (addOn.reward) {
      if(!['once','daily','weekly','monthly','always','max_amount'].includes(addOn.reward.frequency??'once')) return fail('validation_failed','Choose a reward frequency.')
      if(addOn.reward.frequency==='max_amount'&&(!isWhole(addOn.reward.maxAmount??0,addOn.reward.amountEach,1000000))) return fail('validation_failed','The custom cap must cover at least one payout, up to 1,000,000 items.')
      if (!knownItem(world, state, addOn.reward.itemTypeId)) return fail('validation_failed', 'Pick an item that exists.')
      if (!isWhole(addOn.reward.amountEach, 1, MAX_REWARD_EACH)) return fail('validation_failed', `The reward is a whole number from 1 to ${MAX_REWARD_EACH.toLocaleString('en-US')} of the item each.`)
      if (addOn.reward.maxPeople !== null && !isWhole(addOn.reward.maxPeople, 1, MAX_REWARD_PEOPLE)) return fail('validation_failed', `Stop after a whole number of people, 1 to ${MAX_REWARD_PEOPLE.toLocaleString('en-US')}.`)
    }
  }
  const labels = addOn.kind === 'poll' ? addOn.options.map(option => option.trim()) : []
  if (addOn.kind === 'poll') {
    if(addOn.promptType && !['poll','trivia'].includes(addOn.promptType)) return fail('validation_failed','Choose a prompt type.')
    if(addOn.promptType==='trivia'&&!isWhole(addOn.correctIndex??-1,0,labels.length-1)) return fail('validation_failed','Choose the correct trivia option.')
    if(addOn.reward && (addOn.promptType!=='trivia' || !knownItem(world,state,addOn.reward.itemTypeId) || !isWhole(addOn.reward.amount,1,MAX_REWARD_EACH) || (addOn.reward.maxPeople!=null && !isWhole(addOn.reward.maxPeople,1,MAX_REWARD_PEOPLE)))) return fail('validation_failed','A trivia reward needs an item, a whole amount and a people limit.')
    if (labels.length < 2 || labels.length > 4) return fail('validation_failed', 'A poll has 2 to 4 options.')
    if (labels.some(label => label === '' || label.length > MAX_POLL_LABEL)) return fail('validation_failed', `Fill every option, up to ${MAX_POLL_LABEL} characters.`)
    if (new Set(labels.map(label => label.toLowerCase())).size !== labels.length) return fail('validation_failed', 'Each option needs to be different.')
    if (!isFuture(addOn.endsAt, startMs)) return fail('validation_failed', 'The poll must end in the future.')
  }

  const seq = state.seq + 1
  const id = `p-new-${seq}`
  const publishedAt = input.scheduledFor ?? new Date(POST_CLOCK + seq * 1000).toISOString()
  const post: Post = {
    id, type: addOn.kind === 'none' ? 'plain' : addOn.kind, authorUid: uid, groupId: input.groupId, body, publishedAt, edited: false, replyCount: 0,
    reactionCounts: { high_five: 0, heart: 0, check: 0 }, photos: input.photos, ...(input.photoUrls?{photoUrls:[...input.photoUrls]}:{}), linkPreview: null, ...(input.gif ? { gif: { ...input.gif } } : {}),
    ...(addOn.kind === 'thanks' ? { thanks: { toUid: addOn.toUid, coins: addOn.coins, joinerUids: [], joinCount: 0, totalCoins: addOn.coins, latestLines: [] } } : {}),
    ...(addOn.kind === 'challenge' ? { challenge: { template: addOn.template.trim(), photoRequired: addOn.photoRequired, minWords: addOn.minWords, maxWords: addOn.maxWords, replies: addOn.replies,
      endsAt: addOn.endsAt, endsLabel: addOn.endsAt ? `Ends ${formatDay(addOn.endsAt)}` : null, takenCount: 0 } } : {}),
    ...(addOn.kind === 'challenge' && addOn.reward ? { reward: { ...addOn.reward, paidCount: 0 } } : {}),
    ...(addOn.kind === 'challenge' && addOn.milestone ? {milestone:{...addOn.milestone}} : {}),
    ...(addOn.kind === 'none' && input.question ? { question: true } : {}),
    ...(addOn.kind === 'poll' ? { poll: { promptType:addOn.promptType??'poll', ...(addOn.promptType==='trivia'?{correctIndex:addOn.correctIndex,...(addOn.reward?{reward:{...addOn.reward}}:{})}:{}), options: labels.map(label => ({ label, votes: 0 })), endsAt: addOn.endsAt, endsLabel: pollEndsLabel(addOn.endsAt, startMs) } } : {}),
    ...(input.lock ? { lock: { itemTypeId: input.lock.itemTypeId, amount: input.lock.amount } } : {}),
  }

  if (input.scheduledFor !== null) {
    return done({ ...state, seq, scheduled: [...state.scheduled, { post, scheduledFor: input.scheduledFor }], receipts: record(state, input.requestId, id) }, { ref: id, scheduled: true, balanceAfter: held })
  }
  let next: SocialState = { ...state, seq, posts: [...state.posts, post], counters: bump(state.counters, uid, 'posts') }
  if (addOn.kind === 'thanks') {
    next = { ...next, counters: bump(bump(next.counters, uid, 'thanksGiven'), addOn.toUid, 'thanksReceived') }
    if (addOn.coins > 0) {
      const entries: LedgerEntry[] = [
        { id: `l-${seq}a`, uid, itemTypeId: 'xcoin', delta: -addOn.coins, balanceAfter: held - addOn.coins, why: 'thanks_sent', refType: 'post', refId: id, otherUid: addOn.toUid, publishedAt },
        { id: `l-${seq}b`, uid: addOn.toUid, itemTypeId: 'xcoin', delta: addOn.coins, balanceAfter: xcoinBalance(world, state, addOn.toUid) + addOn.coins, why: 'thanks_received', refType: 'post', refId: id, otherUid: uid, publishedAt },
      ]
      next = { ...next, ledger: [...next.ledger, ...entries], coinDelta: { ...next.coinDelta, [uid]: (next.coinDelta[uid] ?? 0) - addOn.coins, [addOn.toUid]: (next.coinDelta[addOn.toUid] ?? 0) + addOn.coins } }
    }
  }
  if (input.putInBanner) {
    const banner: Banner = { id: `b-new-${seq}`, order: 1, title: firstLine(body, 40) || 'New announcement', line: 'Just posted on Feed.', buttonText: 'See the post', buttonColor: 'white', tone: 'ink', dotTone: 'light',
      lastEditedByUid: uid, lastEditedAt: publishedAt, postId: id }
    next = { ...next, banners: [...next.banners, banner] }
  }
  return done({ ...next, receipts: record(state, input.requestId, id) }, { ref: id, scheduled: false, balanceAfter: xcoinBalance(world, next, uid) })
}

/** What this person has waiting, soonest first. Only the author ever sees these. */
export const scheduledFor = (state: SocialState, uid: string): ScheduledPost[] =>
  state.scheduled.filter(item => item.post.authorUid === uid).sort((a, b) => Date.parse(a.scheduledFor) - Date.parse(b.scheduledFor))

/** publishScheduled: Post now on a waiting post. Only its author can. A retry with the same request key does nothing. */
export function publishScheduled(state: SocialState, input: { requestId: string; uid: string; postId: string }): Outcome<{ ref: string }> {
  if (input.requestId in state.receipts) return done(state, { ref: state.receipts[input.requestId] }, true)
  const waiting = state.scheduled.find(item => item.post.id === input.postId)
  if (!waiting) return fail('not_found', 'This post is no longer waiting.')
  if (waiting.post.authorUid !== input.uid) return fail('forbidden', 'Only the author can post this.')
  const seq = state.seq + 1
  const post: Post = { ...waiting.post, publishedAt: new Date(POST_CLOCK + seq * 1000).toISOString() }
  return done({ ...state, seq, posts: [...state.posts, post], scheduled: state.scheduled.filter(item => item.post.id !== input.postId), counters: bump(state.counters, input.uid, 'posts'),
    receipts: record(state, input.requestId, post.id) }, { ref: post.id })
}
/** Change only a waiting post's instant; all content, rewards and privacy stay intact. */
export function reschedulePost(state: SocialState, input: { uid: string; postId: string; scheduledFor: string }): Outcome<{ ref: string }> {
  const waiting=state.scheduled.find(item=>item.post.id===input.postId)
  if(!waiting)return fail('not_found','This post is no longer waiting.')
  if(waiting.post.authorUid!==input.uid)return fail('forbidden','Only the author can reschedule this.')
  const at=Date.parse(input.scheduledFor)
  if(!Number.isFinite(at)||at<=POST_CLOCK)return fail('validation_failed','Choose a future date and time.')
  const end=waiting.post.challenge?.endsAt??waiting.post.poll?.endsAt
  if(end&&at>=Date.parse(end))return fail('validation_failed','Schedule this before its challenge or poll ends.')
  return done({...state,scheduled:state.scheduled.map(item=>item===waiting?{...item,scheduledFor:new Date(at).toISOString()}:item)},{ref:input.postId})
}
/** cancelScheduled: takes a waiting post away for good. Nothing was spent, so nothing is returned. */
export function cancelScheduled(state: SocialState, input: { uid: string; postId: string }): Outcome<{ ref: string }> {
  const waiting = state.scheduled.find(item => item.post.id === input.postId)
  if (!waiting) return fail('not_found', 'This post is no longer waiting.')
  if (waiting.post.authorUid !== input.uid) return fail('forbidden', 'Only the author can cancel this.')
  return done({ ...state, scheduled: state.scheduled.filter(item => item.post.id !== input.postId) }, { ref: input.postId })
}

/** Round-trip all composer fields without exposing unpublished content in the Feed. */
export function postContentInput(post: Post): Omit<PostInput, 'viewer' | 'requestId' | 'scheduledFor'> {
  const addOn: AddOn = post.thanks ? { kind:'thanks', toUid:post.thanks.toUid, coins:post.thanks.coins }
    : post.challenge ? { kind:'challenge', ...post.challenge, endsAt:post.challenge.endsAt ?? null, reward:post.reward ?? null, milestone:post.milestone ?? null }
    : post.poll ? { kind:'poll', options:post.poll.options.map(option=>option.label), endsAt:post.poll.endsAt!, promptType:post.poll.promptType, correctIndex:post.poll.correctIndex }
    : { kind:'none' }
  return { body:post.body, photos:post.photos, ...(post.photoUrls ? {photoUrls:[...post.photoUrls]} : {}), ...(post.gif ? { gif: { ...post.gif } } : {}), groupId:post.groupId, addOn, lock:post.lock ?? null, putInBanner:false }
}
export const draftsFor = (state: SocialState, uid: string): Post[] => state.drafts.filter(post=>post.authorUid===uid)

/** Reuse create validation in an isolated result; editing never publishes, pays or bumps counters. */
export function saveUnpublished(world: SocialWorld, state: SocialState, viewer: Viewer, postId: string, input: Omit<PostInput, 'viewer' | 'requestId'>, draft = false): Outcome<{ref:string}> {
  const waiting = draft ? state.drafts.find(post=>post.id===postId) : state.scheduled.find(item=>item.post.id===postId)?.post
  if (!waiting) return fail('not_found','This message is no longer waiting.')
  if (waiting.authorUid !== viewer.uid) return fail('forbidden','Only the author can edit this message.')
  if (!draft && input.scheduledFor === null) return fail('validation_failed','Keep a schedule, or save this message to drafts.')
  // Validation may calculate a send, but its state is deliberately discarded.
  const validated = createPost(world, {...state, receipts:{}}, {...input, putInBanner:false, scheduledFor:draft?null:input.scheduledFor, viewer, requestId:'validate-unpublished'})
  if (!validated.ok) return validated
  const generated = validated.data.scheduled ? validated.state.scheduled.at(-1)!.post : validated.state.posts.at(-1)!
  const post = {...generated, id:postId, edited:true, ...(draft?{publishedAt:''}:{})}
  return done(draft ? {...state, drafts:state.drafts.map(item=>item.id===postId?post:item)}
    : {...state, scheduled:state.scheduled.map(item=>item.post.id===postId?{post, scheduledFor:input.scheduledFor!}:item)}, {ref:postId})
}

/** Cancel the schedule without losing the complete message. No money has moved. */
export function scheduledToDraft(state: SocialState, input: {uid:string;postId:string}): Outcome<{ref:string}> {
  const waiting=state.scheduled.find(item=>item.post.id===input.postId)
  if (!waiting) return fail('not_found','This post is no longer waiting.')
  if (waiting.post.authorUid!==input.uid) return fail('forbidden','Only the author can save this message to drafts.')
  return done({...state, scheduled:state.scheduled.filter(item=>item!==waiting), drafts:[...state.drafts,{...waiting.post,publishedAt:''}]},{ref:input.postId})
}

/** Home's banners: the newest Put in the banner first, then the seeded ones. Three at most, so the last one steps down. */
export function bannerInventory(seeded: readonly Banner[], state: SocialState): Banner[] {
  const rows = [...[...state.banners].reverse(), ...[...seeded].sort((a, b) => a.order - b.order)]
    .filter(b => !state.removedBannerIds.includes(b.id)).map(b => state.bannerEdits[b.id] ?? b)
  // Newly promoted banners precede an explicit order; existing ones retain it.
  const ordered = [...rows.filter(b => !state.bannerOrder.includes(b.id)), ...state.bannerOrder.flatMap(id => rows.filter(b => b.id === id))]
  return ordered
}

export function bannerInWindow(banner: Banner) {
  return (!banner.startsAt || Date.parse(banner.startsAt) <= DEMO_NOW) && (!banner.endsAt || Date.parse(banner.endsAt) > DEMO_NOW)
}

function publicBannerDestination(b: Banner, world: SocialWorld, state: SocialState) {
  const target = b.target ?? (b.eventId ? {kind:'event', value:b.eventId} : {kind:'post', value:b.postId})
  if (target.kind === 'post') return allPosts(world, state).some(post => post.id === target.value && globalPostTarget(post))
  if (target.kind === 'event') return world.upNext?.some(event => event.id === target.value && globalEventTarget(event, world.groups))
  return true
}

export function bannersFor(seeded: readonly Banner[], state: SocialState, world?: SocialWorld): Banner[] {
  return bannerInventory(seeded, state)
    .filter(b => bannerInWindow(b) && !state.inactiveBannerIds?.includes(b.id) && (!world || publicBannerDestination(b, world, state)))
    .slice(0, MAX_BANNERS).map((b, i) => ({ ...b, order: i + 1 }))
}


// Connected Inbox / profile reads. All fixture content comes from mockData; live rows come from actions above.
export const profileCounters = (world: SocialWorld, state: SocialState, uid: string): Record<string, number> => {
  const base = world.counters?.[uid] ?? {}
  return Object.fromEntries(['thanksGiven', 'thanksReceived', 'challengesTaken', 'eventsAttended', 'posts', 'replies'].map(key => [key, (base[key] ?? 0) + (state.counters[uid]?.[key as CounterKey] ?? 0)]))
}
export const metricKey: Record<string, string> = { thanks_received: 'thanksReceived', thanks_given: 'thanksGiven', challenges_taken: 'challengesTaken', events_attended: 'eventsAttended', posts: 'posts', replies: 'replies' }
export const trophyProgress = (world: SocialWorld, state: SocialState, uid: string, trophy: Trophy): number =>
  profileCounters(world, state, uid)[metricKey[trophy.metric ?? '']] ?? 0
/** Called on a committed action, records the first unlock time once; retries and later actions cannot award twice. */
export function syncTrophyAwards(world: SocialWorld, state: SocialState): SocialState {
  const awards = [...state.earnedTrophies]
  for (const uid of Object.keys(world.startingBalances)) for (const trophy of world.trophies ?? []) {
    if (!((state.counters[uid]?.[metricKey[trophy.metric ?? ''] as CounterKey] ?? 0) > 0) || trophy.kind !== 'automatic' || trophy.threshold === null || trophyProgress(world, state, uid, trophy) < trophy.threshold) continue
    if ([...(world.seedTrophyAwards ?? []), ...awards].some(award => award.uid === uid && award.trophyId === trophy.id)) continue
    awards.push({ uid, trophyId: trophy.id, awardedAt: new Date(POST_CLOCK + state.seq * 1000).toISOString() })
  }
  return { ...state, earnedTrophies: awards }
}
export const awardsFor = (world: SocialWorld, state: SocialState, uid: string): TrophyAward[] =>
  [...(world.seedTrophyAwards ?? []), ...state.earnedTrophies].filter(award => award.uid === uid).sort((a, b) => b.awardedAt.localeCompare(a.awardedAt))
/** Private transaction history. The caller supplies the active viewer, never the viewed profile. */
export const ledgerFor = (state: SocialState, viewer: Viewer, ownerUid: string): LedgerEntry[] =>
  !canReadItems(viewer, ownerUid) ? [] : state.ledger.filter(entry => entry.uid === ownerUid).slice().reverse()
export const markInboxRead = (state: SocialState, uid: string, ids: string[]): SocialState =>
  ({ ...state, inboxRead: { ...state.inboxRead, [uid]: [...new Set([...(state.inboxRead[uid] ?? []), ...ids])] } })
export const markInboxDone = (state: SocialState, uid: string, ids: string[]): SocialState =>
  ({ ...markInboxRead(state, uid, ids), inboxDone: { ...state.inboxDone, [uid]: [...new Set([...(state.inboxDone[uid] ?? []), ...ids])] } })

/** Group reaction heads-ups per target. Removing your last emoji removes your contribution. */
export function recordReaction(world: SocialWorld, state: SocialState, viewer: Viewer, targetId: string, active: boolean): SocialState {
  const reply = allReplies(world, state).find(item => item.id === targetId)
  const post = allPosts(world, state).find(item => item.id === (reply?.postId ?? targetId))
  if (post?.groupId && world.groups.some(g => g.id === post.groupId && isClosed(g))) return state
  if (!post || !canReadPost(world, state, post, viewer.uid) || (reply && !canSeeReply(post, reply, viewer))) return state
  const owner = reply?.authorUid ?? post.authorUid
  if (owner === viewer.uid || owner === 'nxtu') return state
  const id = `reaction-${targetId}`
  const old = state.reactionNotices.find(item => item.id === id)
  const actors = new Set(old?.actorUids ?? [])
  if (active) actors.add(viewer.uid); else actors.delete(viewer.uid)
  const notice: InboxItem = { id, uid: owner, kind: 'reactions', actorUids: [...actors], postId: post.id, replyId: reply?.id,
    text: reply ? 'reacted to your reply.' : 'reacted to your post.', publishedAt: new Date(POST_CLOCK + state.seq * 1000).toISOString(), needsAction: false }
  return { ...state, seq: state.seq + 1, reactionNotices: [...state.reactionNotices.filter(item => item.id !== id), ...(actors.size ? [notice] : [])],
    inboxRead: { ...state.inboxRead, [owner]: (state.inboxRead[owner] ?? []).filter(key => key !== id) } }
}
/** A reward from a challenge with a community goal says so in the Inbox, so people who took it earlier learn the goal was reached. */
function goalReachedLine(post: Post | undefined): string | null {
  if (!post?.milestone || post.milestone.action !== 'reward') return null
  const title = (post.body.split('\n')[0] ?? '').replace(/@\{[^}]+\}/g, '').trim()
  return `The community goal was reached${title ? ` on “${title.length > 60 ? title.slice(0, 59) + '…' : title}”` : ''}. Your reward arrived.`
}

export function inboxFor(world: SocialWorld, state: SocialState, viewer: Viewer): InboxItem[] {
  if (!canAccessCommunityData(viewer) || !canReadCommunity(world, viewer.uid)) return []
  const posts = allPosts(world, state)
  const rows: InboxItem[] = [...(world.inbox ?? []), ...state.reactionNotices]
  const add = (row: InboxItem) => { if (row.uid !== row.actorUids[0]) rows.push(row) }
  for (const reply of state.replies) {
    const post = posts.find(item => item.id === reply.postId)
    if (!post) continue
    const quoted = allReplies(world, state).find(item => item.id === reply.quotedReplyId)
    const owners = new Set([post.authorUid, ...(quoted ? [quoted.authorUid] : [])])
    for (const uid of owners) if (uid !== 'nxtu') add({ id: `reply-${reply.id}-${uid}`, uid, kind: 'reply', actorUids: [reply.authorUid], postId: post.id, replyId: reply.id,
      text: `replied ${quoted?.authorUid === uid ? 'to your reply' : 'to your post'}: “${(reply.body || reply.gif?.title || '').slice(0, 110)}”`, publishedAt: reply.publishedAt, needsAction: true })
    for (const token of reply.body.matchAll(/@\{(demo-[^}]+)\}/g)) if (!owners.has(token[1])) add({ id: `mention-${reply.id}-${token[1]}`, uid: token[1], kind: 'mention', actorUids: [reply.authorUid], postId: post.id, replyId: reply.id, text: `mentioned you: “${reply.body.slice(0, 110)}”`, publishedAt: reply.publishedAt, needsAction: true })
  }
  for (const original of state.posts) {
    const post = state.postEdits?.[original.id] ?? original
    const group = world.groups.find(group => group.id === post.groupId)
    if (group) add({
      id: `group-${post.id}-${viewer.uid}`, uid: viewer.uid, kind:'group_post', actorUids:[post.authorUid],
      postId:post.id, text:`in ${group.name}: ${(post.body || post.gif?.title || '').slice(0,110)}`,
      publishedAt:post.publishedAt, needsAction:false,
    })
    if (post.thanks) add({ id: `thanks-${post.id}`, uid: post.thanks.toUid, kind: 'thanks', actorUids: [post.authorUid], postId: post.id,
      text: `thanked you: “${(post.body || post.gif?.title || '').slice(0, 110)}”`, delta: post.thanks.coins, itemTypeId: 'xcoin', publishedAt: post.publishedAt, needsAction: true })
    for (const token of post.body.matchAll(/@\{(demo-[^}]+)\}/g)) add({ id: `mention-${post.id}-${token[1]}`, uid: token[1], kind: 'mention', actorUids: [post.authorUid], postId: post.id, text: `mentioned you: “${post.body.slice(0, 110)}”`, publishedAt: post.publishedAt, needsAction: true })
  }
  for (const [i, join] of state.joins.entries()) {
    const post = posts.find(item => item.id === join.postId)
    if (post?.thanks) add({ id: `thanks-join-${i}`, uid: post.thanks.toUid, kind: 'thanks', actorUids: [join.uid], postId: post.id, text: `thanked you: “${join.line || join.gif?.title || ''}”`, delta: join.coins, itemTypeId: 'xcoin', publishedAt: join.publishedAt ?? new Date(POST_CLOCK + i * 1000).toISOString(), needsAction: true })
  }
  for (const entry of state.ledger) if (entry.why === 'reward' && !entry.historical) rows.push({ id: `reward-${entry.id}`, uid: entry.uid, kind: 'reward', actorUids: [], postId: entry.refId, text: entry.refId === 'welcome' ? 'Your arrival reward.' : goalReachedLine(posts.find(p => p.id === entry.refId)) ?? 'Your challenge reward arrived.', delta: entry.delta, itemTypeId: entry.itemTypeId, publishedAt: entry.publishedAt!, needsAction: false })
  const vault = state.vault
  for (const order of state.orders) {
    if (order.spaceId !== 'vault') continue
    if (order.giftUid) add({ id: `vault-gift-${order.id}`, uid: order.giftUid, kind: 'group_post', target: 'vault', actorUids: [order.uid], text: `sent you ${order.itemLabel} from the Vault. Add your shipping address so the Vault team can send it.`, publishedAt: order.placedAt, needsAction: true })
  }
  for (const order of vaultOrders(world, state)) {
    const update = vault?.orderStatus[order.id]
    if (order.spaceId !== 'vault' || !update?.at) continue
    const text = { packed: `Your ${order.itemLabel} is packed.`, shipped: `Your ${order.itemLabel} shipped. Tracking ${update.tracking ?? ''}.`, delivered: `Your ${order.itemLabel} was delivered.`,
      production: `The X-Starter made it. Your ${order.itemLabel} is in production.`, refunded: `The X-Starter for ${order.itemLabel} was called off. ${order.price.toLocaleString('en-US')} X-Coins are back in your balance.` }[update.status]
    if (text) rows.push({ id: `vault-${order.id}-${update.status}`, uid: order.uid, kind: 'group_post', target: 'vault', actorUids: [], text, publishedAt: update.at, needsAction: false })
  }
  for (const award of [...(world.seedTrophyAwards ?? []), ...state.earnedTrophies]) rows.push({ id: `trophy-${award.uid}-${award.trophyId}`, uid: award.uid, kind: 'trophy', actorUids: [], trophyId: award.trophyId, text: `You unlocked ${(world.trophies ?? []).find(trophy => trophy.id === award.trophyId)?.name ?? 'an achievement'}`, publishedAt: award.awardedAt, needsAction: false })
  return rows.filter(row => {
    if (row.uid !== viewer.uid) return false
    if (row.postId && world.groups.some(g => g.mutedUids?.includes(viewer.uid) && posts.some(p => p.id === row.postId && p.groupId === g.id))) return false
    if (row.eventId) {
      const event = world.upNext?.find(event => event.id === row.eventId)
      const person = world.people?.find(person => person.uid === viewer.uid)
      if (!event || !person || !canSeeEvent(event, world.groups, person)) return false
    }
    if (!row.postId) return true
    const post = posts.find(item => item.id === row.postId)
    if (!post || !canReadPost(world, state, post, viewer.uid)) return false
    const reply = row.replyId ? allReplies(world, state).find(item => item.id === row.replyId) : null
    return !reply || canSeeReply(post, reply, viewer)
  }).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).map(row => ({ ...row, needsAction: row.needsAction && !(state.inboxDone[viewer.uid] ?? []).includes(row.id) }))
}


// Mock Spaces boundary. No remote app is loaded. These operations become trusted Functions later.
const spaceAccount = (world: SocialWorld, viewer: Viewer) => world.people?.find(person => person.uid === viewer.uid)
function spaceAllowed(world: SocialWorld, viewer: Viewer, spaceId: string, permission: 'items' | 'whoIsLooking') {
  const account = spaceAccount(world, viewer)
  const space = world.spaces?.find(space => space.id === spaceId)
  return canAccessCommunityData(account) && canAccessCommunityData(viewer) && !!space?.available && space.reviewed && space.permissions[permission] && (!space.endsAt || Date.parse(space.endsAt) > DEMO_NOW)
}
export function whoIsLooking(world: SocialWorld, viewer: Viewer, spaceId: string) {
  if (!spaceAllowed(world, viewer, spaceId, 'whoIsLooking')) return null
  const person = spaceAccount(world, viewer)!
  return { uid: person.uid, displayName: person.displayName, avatarUrl: null, house: world.profiles?.find(profile => profile.uid === person.uid)?.house ?? '' }
}
export const spaceBalance = (world: SocialWorld, state: SocialState, viewer: Viewer, spaceId: string, item: ItemTypeId) =>
  spaceAllowed(world, viewer, spaceId, 'items') ? itemBalance(world, state, viewer.uid, item) : null
export const canSubmitSpace = (viewer: Viewer) => isAdministrator(viewer) || isSpaceMaker(viewer)
export function saveShipping(world: SocialWorld, state: SocialState, viewer: Viewer, details: ShippingDetails): Outcome<null> {
  if (!spaceAllowed(world, viewer, 'vault', 'items')) return fail('forbidden', 'Your account cannot save shipping details.')
  const checked = validateShipping(details)
  const error = Object.values(checked.errors)[0]
  if (error) return fail('validation_failed', error)
  return done({ ...state, shipping: { ...state.shipping, [viewer.uid]: checked.details } }, null)
}

export function santaShippingAccess(world: SocialWorld, viewer: Viewer) {
  const account = spaceAccount(world, viewer)
  if (!account || !canAccessCommunityData(account) || !canAccessCommunityData(viewer)) return null
  const { recipientUid, santaUid, organizerUid } = santaShippingAssignment
  if (account.uid === recipientUid) return { recipientUid, canEdit:true }
  if (account.uid === santaUid || (account.uid === organizerUid && isAdministrator(account))) {
    return { recipientUid, canEdit:false }
  }
  return null
}

export function saveSantaShipping(world: SocialWorld, state: SocialState, viewer: Viewer, details: ShippingDetails): Outcome<null> {
  const access = santaShippingAccess(world, viewer)
  if (!access?.canEdit) return fail('forbidden', 'Only the recipient can save these shipping details.')
  const checked = validateShipping(details)
  const error = Object.values(checked.errors)[0]
  if (error) return fail('validation_failed', error)
  return done({ ...state, santaShipping: { ...state.santaShipping, [access.recipientUid]: checked.details } }, null)
}

export function santaShippingFor(world: SocialWorld, state: SocialState, viewer: Viewer) {
  const access = santaShippingAccess(world, viewer)
  return access ? state.santaShipping[access.recipientUid] ?? null : null
}

export const shippingFor = (state: SocialState, viewer: Viewer, owner: string) => viewer.uid === owner ? state.shipping[owner] ?? null : null
export const vaultOrders = (world: SocialWorld, state: SocialState): SpaceOrder[] => [...(world.orders ?? []), ...(world.orders ? VAULT_SEED_ORDERS : []), ...state.orders]
export const ordersFor = (world: SocialWorld, state: SocialState, viewer: Viewer, owner: string) => canAccessCommunityData(viewer) && viewer.uid === owner ? vaultOrders(world, state).filter(order => order.uid === owner).reverse() : []
export interface SpaceSpendInput { viewer: Viewer; requestId: string; spaceId: string; itemId?: string; confirmed: boolean }
export interface SpaceResult { balanceAfter: number; ledgerEntryId: string; ref: string }
/** Confirmation belongs to NXTU. Price is resolved from trusted demo fixtures, never from the app's input. */
export function requestSpaceSpend(world: SocialWorld, state: SocialState, input: SpaceSpendInput): Outcome<SpaceResult> {
  const { viewer, requestId, spaceId } = input
  if (!spaceAllowed(world, viewer, spaceId, 'items')) return fail('forbidden', 'This Space cannot use your items.')
  if (!input.confirmed) return fail('validation_failed', 'Nothing spent. Confirm in NXTU first.')
  const fingerprint = JSON.stringify([viewer.uid, spaceId, input.itemId ?? null, 'spend'])
  const previous = state.spaceReceipts[requestId]
  if (previous) return previous.fingerprint === fingerprint ? done(state, { ref: previous.ref, balanceAfter: previous.balanceAfter, ledgerEntryId: previous.ledgerEntryId }, true) : fail('request_key_reused', 'This request key belongs to a different action.')
  if (!requestId.trim() || Object.hasOwn(state.receipts, requestId)) return fail('request_key_reused', 'Use a new request key for this action.')
  const item = spaceId === 'vault' ? world.storeItems?.find(item => item.id === input.itemId) : null
  if ((spaceId === 'vault' && !item) || (spaceId !== 'vault' && spaceId !== 'xforest') || (spaceId === 'xforest' && input.itemId)) return fail('validation_failed', 'Choose a demo item.')
  const price = item?.price ?? world.treePrice ?? 200
  if (!Number.isSafeInteger(price) || price <= 0) return fail('validation_failed', 'Invalid demo price.')
  if (item?.ships && !state.shipping[viewer.uid]) return fail('validation_failed', 'Add fictional shipping details first.')
  const held = xcoinBalance(world, state, viewer.uid)
  if (held < price) return fail('insufficient_balance', `You need ${price - held} more X-Coins.`)
  const seq = state.seq + 1, ref = `space-${seq}`, ledgerEntryId = `l-space-${seq}`, balanceAfter = held - price
  const publishedAt = new Date(DEMO_NOW + seq * 1000).toISOString()
  const entry: LedgerEntry = { id: ledgerEntryId, uid: viewer.uid, itemTypeId: 'xcoin', delta: -price, balanceAfter, why: 'space_spend', refType: 'space', refId: spaceId, otherUid: spaceId, publishedAt, orderId: item ? ref : undefined }
  const result = { ref, ledgerEntryId, balanceAfter }
  return done({ ...state, seq, coinDelta: { ...state.coinDelta, [viewer.uid]: (state.coinDelta[viewer.uid] ?? 0) - price }, ledger: [...state.ledger, entry], receipts: record(state, requestId, ref), spaceReceipts: { ...state.spaceReceipts, [requestId]: { ...result, fingerprint } },
    orders: item ? [...state.orders, { id: ref, uid: viewer.uid, spaceId, itemLabel: item.name, price, status: 'placed', placedAt: publishedAt }] : state.orders,
    plantings: item ? state.plantings : [...state.plantings, { id: ref, uid: viewer.uid, house: world.profiles?.find(profile => profile.uid === viewer.uid)?.house ?? 'No House' }],
  }, result)
}
/** Capability-gated grants, with a cumulative per-person cap across item types. The demo Spaces grant nothing. */
export function giveSpaceItem(world: SocialWorld, state: SocialState, input: { viewer: Viewer; spaceId: string; item: ItemTypeId; amount: number; requestId: string }): Outcome<SpaceResult> {
  const { viewer, spaceId, item, amount, requestId } = input
  if (!spaceAllowed(world, viewer, spaceId, 'items')) return fail('forbidden', 'This Space cannot give items.')
  if (!knownItem(world, state, item) || !Number.isSafeInteger(amount) || amount <= 0) return fail('validation_failed', 'Use a positive whole amount of a known item.')
  const fingerprint = JSON.stringify([viewer.uid, spaceId, item, amount, 'give']), previous = state.spaceReceipts[requestId]
  if (previous) return previous.fingerprint === fingerprint ? done(state, { ref: previous.ref, balanceAfter: previous.balanceAfter, ledgerEntryId: previous.ledgerEntryId }, true) : fail('request_key_reused', 'This request key belongs to a different action.')
  if (!requestId.trim() || Object.hasOwn(state.receipts, requestId)) return fail('request_key_reused', 'Use a new request key.')
  const given = state.ledger.filter(entry => entry.uid === viewer.uid && entry.why === 'space_give' && entry.refId === spaceId).reduce((sum, entry) => sum + entry.delta, 0)
  if (given + amount > world.spaces!.find(space => space.id === spaceId)!.givePerPersonMax) return fail('limit_reached', 'This Space reached its per-person give limit.')
  if (item === 'xcoin') return fail('forbidden', 'Only admins can issue X-Coins.')
  const balanceAfter = itemBalance(world, state, viewer.uid, item) + amount
  if (!Number.isSafeInteger(balanceAfter)) return fail('validation_failed', 'The balance would be too large.')
  const seq = state.seq + 1, result = { ref: `give-${seq}`, ledgerEntryId: `l-give-${seq}`, balanceAfter }
  return done({ ...state, seq,
    itemDelta: { ...state.itemDelta, [viewer.uid]: { ...state.itemDelta[viewer.uid], [item]: (state.itemDelta[viewer.uid]?.[item] ?? 0) + amount } },
    ledger: [...state.ledger, { id: result.ledgerEntryId, uid: viewer.uid, itemTypeId: item, delta: amount, balanceAfter, why: 'space_give', refType: 'space', refId: spaceId, otherUid: spaceId, publishedAt: new Date(DEMO_NOW + seq * 1000).toISOString() }],
    receipts: record(state, requestId, result.ref), spaceReceipts: { ...state.spaceReceipts, [requestId]: { ...result, fingerprint } },
  }, result)
}
export function submitSpace(world: SocialWorld, state: SocialState, viewer: Viewer, input: Omit<SpaceSubmission, 'id' | 'uid' | 'status'>, requestId: string, revisionId?: string): Outcome<{ ref: string }> {
  const account = spaceAccount(world, viewer)
  if (!canSubmitSpace(viewer) || !account || !canSubmitSpace(account)) return fail('forbidden', 'Only Space Makers and admins can submit a Space.')
  if (Object.hasOwn(state.receipts, requestId)) {
    const prior = state.submissions.find(submission => submission.id === state.receipts[requestId] && submission.uid === viewer.uid)
    return prior && Object.entries(input).every(([key, value]) => JSON.stringify(key === 'name' ? String(value).trim() : value) === JSON.stringify(prior[key as keyof SpaceSubmission])) ? done(state, { ref: prior.id }, true) : fail('request_key_reused', 'Use a new request key for a different submission.')
  }
  const isDemoUrl = (value: string) => { try { const url = new URL(value); return url.protocol === 'https:' && url.hostname.endsWith('.example') && !url.username && !url.password } catch { return false } }
  if (!requestId.trim() || !input.name.trim() || input.name.trim().length > 80 || !isDemoUrl(input.link) || !isDemoUrl(input.picture) || !['bars_on', 'bars_off'].includes(input.opensWith) || !Number.isSafeInteger(input.givePerPersonMax) || input.givePerPersonMax < 0 || input.givePerPersonMax > 100000 || (input.endsAt !== null && (!Number.isFinite(Date.parse(input.endsAt)) || Date.parse(input.endsAt) <= DEMO_NOW)) || input.permissions.postInHome) return fail('validation_failed', 'Use a name, fictional https:// links ending in .example, a future end date and a valid give limit. Posting in Feed is later.')
  if (revisionId && (!submissionsFor(world,state).some(row => row.uid===viewer.uid && row.id===revisionId) ||
      state.reviews[revisionId]?.status !== 'changes_requested')) return fail('forbidden','Only the submitter can revise a Space that was returned.')
  const id = revisionId ?? `submission-${state.seq + 1}`
  const submission = { ...input, permissions:{ ...input.permissions }, name:input.name.trim(), id, uid:viewer.uid, status:'pending_review' as const }
  const reviews = {...state.reviews}
  if (revisionId) delete reviews[revisionId]
  return done({ ...state, seq:state.seq+1, reviews, submissions:[...state.submissions.filter(row => row.id!==id),submission],
    receipts:record(state,requestId,id) }, {ref:id})
}


// Admin operations are memory-only trusted-service simulations. Never trust a caller's claimed role.
export const isAdmin = (world: SocialWorld, viewer: Viewer) => isAdministrator(viewer) && isAdministrator(spaceAccount(world, viewer))
export const itemsFor = (world: SocialWorld, state: SocialState): ItemDefinition[] => {
  const base = world.itemTypes ?? seedItems
  return [...base.map(item => state.itemTypes[item.id] ?? item), ...Object.values(state.itemTypes).filter(item => !base.some(b => b.id === item.id))]
}
export const submissionsFor = (world: SocialWorld, state: SocialState) =>
  [...new Map([...(world.spaceSubmissions ?? []), ...state.submissions].map(row => [row.id,row])).values()]
export const returnedSubmissions = (world:SocialWorld, state:SocialState, uid:string) =>
  submissionsFor(world,state).filter(row => row.uid===uid && state.reviews[row.id]?.status==='changes_requested')
    .map(submission => ({submission,note:state.reviews[submission.id].reason}))
export const directorySpaces = (world: SocialWorld, state: SocialState): SpaceDefinition[] => [
  ...(world.spaces ?? []), ...submissionsFor(world, state).filter(s => state.reviews[s.id]?.status === 'approved' && (!s.endsAt || Date.parse(s.endsAt) > DEMO_NOW)).map(s => ({
    id: `approved-${s.id}`, name: s.name, opensWith: s.opensWith, endsAt: s.endsAt, available: false, reviewed: false, fictionalSubmission: true,
    permissions: { whoIsLooking: false, items: false, postInHome: false }, givePerPersonMax: 0,
  })),
]
export type AdminAction =
 | { kind: 'add_reward'; postId: string; reward: RewardConfig; milestone: Milestone | null }
 | { kind: 'lock_post'; postId: string; lock: Lock | null }
 | { kind: 'banner_post'; postId: string }
 | { kind: 'save_item'; item: ItemDefinition; create: boolean }
 | { kind: 'adjust'; uid: string; itemId: string; delta: number; reason: string }
 | { kind: 'save_banner'; banner: Banner; create: boolean; stepDown?: boolean }
 | { kind: 'reorder'; ids: string[] }
 | { kind: 'remove_banner'; id: string }
 | { kind: 'review'; id: string; decision: 'approved' | 'changes_requested' | 'rejected'; reason: string }
export const demoImageUrl = (value: string) => { try { const u = new URL(value); return u.protocol === 'https:' && u.hostname.endsWith('.example') && !u.username && !u.password } catch { return false } }
const validIcon = (s: string) => ['preset:coin','preset:cane','preset:arena','preset:star','preset:badge','preset:key','preset:ticket','preset:shard','preset:stamp','preset:sticker'].includes(s) || (s.startsWith('emoji:') && s.slice(6).trim().length > 0 && s.slice(6).length <= 16) || (s.startsWith('badge:') && /^[A-Za-z0-9]{1,4}$/.test(s.slice(6))) || (s.startsWith('image:') && (demoImageUrl(s.slice(6)) || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.slice(6))))
/** Auth is checked before retries; each request key is bound to actor and exact intent. */
export function administer(world: SocialWorld, state: SocialState, viewer: Viewer, action: AdminAction, requestId: string): Outcome<{ ref: string }> {
  if (!isAdmin(world, viewer)) return fail('forbidden', 'Only the active Admin can use these tools.')
  const fingerprint = JSON.stringify([viewer.uid, action]), prior = state.adminReceipts[requestId]
  if (prior) return prior.fingerprint === fingerprint ? done(state, { ref: prior.ref }, true) : fail('request_key_reused', 'Use a new request key for a different action.')
  if (!requestId.trim() || Object.hasOwn(state.receipts, requestId)) return fail('request_key_reused', 'Use a new request key.')
  const seq = state.seq + 1, at = new Date(DEMO_NOW + seq * 1000).toISOString()
  let next = state, ref = '', reason = ''
  let issuance: XCoinIssuanceAudit | undefined
  if (action.kind === 'add_reward') {
    const post=allPosts(world,state).find(p=>p.id===action.postId), reward=action.reward, goal=action.milestone
    if(!post||!canReadPost(world,state,post,viewer.uid))return fail('not_found','This challenge is unavailable.')
    if(!post.challenge||post.reward)return fail('closed','Choose a challenge without an existing reward.')
    if(world.groups.some(g=>g.id===post.groupId&&isClosed(g))||(post.challenge.endsAt&&Date.parse(post.challenge.endsAt)<=DEMO_NOW))return fail('closed','This challenge is closed.')
    if(!knownItem(world,state,reward.itemTypeId)||!isWhole(reward.amountEach,1,MAX_REWARD_EACH)||(reward.maxPeople!==null&&!isWhole(reward.maxPeople,1,MAX_REWARD_PEOPLE))||!['once','daily','weekly','monthly','always','max_amount'].includes(reward.frequency??'once')||(reward.frequency==='max_amount'&&!isWhole(reward.maxAmount??0,reward.amountEach,1000000)))return fail('validation_failed','Choose an item, whole reward amount, frequency and valid caps.')
    if(goal&&(!isWhole(goal.target,1,10000)||!['reward','item'].includes(goal.action)||!knownItem(world,state,goal.itemTypeId)))return fail('validation_failed','Choose a valid community milestone and item.')
    if(goal&&goal.action==='reward'&&reward.maxPeople!==null&&goal.target>reward.maxPeople)return fail('validation_failed','The community goal can’t be bigger than Stop after.')
    ref=post.id
    next={...state,postEdits:{...state.postEdits,[post.id]:{...post,reward:{...reward,paidCount:0},milestone:goal??undefined}},posts:state.posts.map(p=>p.id===post.id?{...p,reward:{...reward,paidCount:0},milestone:goal??undefined}:p)}
  } else if (action.kind === 'lock_post') {
    const post=allPosts(world,state).find(p=>p.id===action.postId)
    if(!post||!canReadPost(world,state,post,viewer.uid))return fail('not_found','This post is unavailable.')
    if(action.lock===null){
      if(!post.lock)return fail('closed','This post is not locked.')
    }else{
      if(post.lock)return fail('closed','This post is already locked.')
      if(!knownItem(world,state,action.lock.itemTypeId)||!isWhole(action.lock.amount,1,MAX_LOCK_AMOUNT))return fail('validation_failed','Choose an item and how many it needs.')
    }
    ref=post.id
    const locked:Post=action.lock?{...post,lock:{...action.lock}}:(({lock:_drop,...rest})=>rest)(post)
    next={...state,postEdits:{...state.postEdits,[post.id]:locked},posts:state.posts.map(p=>p.id===post.id?locked:p)}
  } else if (action.kind === 'banner_post') {
    const post=allPosts(world,state).find(p=>p.id===action.postId)
    if(!post||!canReadPost(world,state,post,viewer.uid))return fail('not_found','This post is unavailable.')
    if(post.groupId!==null)return fail('forbidden','Only Feed posts can go in the banner.')
    if(state.banners.some(b=>b.postId===post.id))return fail('closed','This post is already in the banner.')
    ref=`b-post-${seq}`
    next={...state,banners:[...state.banners,{id:ref,order:1,title:firstLine(post.body,40)||'New announcement',line:'From the Feed.',buttonText:'See the post',buttonColor:'white',tone:'ink',dotTone:'light',lastEditedByUid:viewer.uid,lastEditedAt:at,postId:post.id}]}
  } else if (action.kind === 'save_item') {
    const item = action.item, exists = itemsFor(world, state).some(i => i.id === item.id)
    if (!/^[a-z][a-z0-9_-]{0,79}$/.test(item.id) || ['__proto__','constructor','prototype'].includes(item.id) || !item.name.trim() || item.name.trim().length > 60 || !validIcon(item.icon) || typeof item.showInTopBar !== 'boolean' || (action.create ? exists : !exists)) return fail('validation_failed', 'Use a unique item ID, a name up to 60 characters and a valid picture/icon.')
    if ((item.endsAt && (!Number.isFinite(Date.parse(item.endsAt)) || item.id === 'xcoin')) ||
      (item.type && !['coins','vault','collectibles'].includes(item.type))) return fail('validation_failed','Choose a supported item type and end date.')
    if (itemsFor(world,state).some(i => i.id !== item.id && i.name.toLowerCase() === item.name.trim().toLowerCase())) return fail('validation_failed', 'An item already uses that name.')
    ref = item.id
    next = { ...state, itemTypes: { ...state.itemTypes, [item.id]: { ...item, name: item.name.trim() } } }
  } else if (action.kind === 'adjust') {
    if (action.itemId === 'xcoin' && !canIssueXCoins(viewer)) return fail('forbidden', 'Only admins can issue X-Coins.')
    reason = action.reason.trim()
    if (!canAccessCommunityData(world.people?.find(p => p.uid === action.uid)) || !knownItem(world,state,action.itemId) || !Number.isSafeInteger(action.delta) || action.delta === 0 || Math.abs(action.delta) > 1000000 || !reason || reason.length > 200) return fail('validation_failed', 'Pick a fictional X-Teamer and item, a nonzero whole adjustment up to 1,000,000 and a reason.')
    const after = itemBalance(world,state,action.uid,action.itemId) + action.delta
    if (after < 0) return fail('insufficient_balance', 'An adjustment cannot make a balance negative.')
    if (!Number.isSafeInteger(after)) return fail('validation_failed', 'The balance would be too large.')
    if (action.itemId === 'xcoin' && action.delta > 0) {
      issuance = { actorUid: viewer.uid, recipientUid: action.uid, amount: action.delta, reason, requestId, at }
    }
    ref = `admin-ledger-${seq}`
    next = { ...state, coinDelta: action.itemId === 'xcoin' ? { ...state.coinDelta, [action.uid]: (state.coinDelta[action.uid] ?? 0) + action.delta } : state.coinDelta,
      itemDelta: action.itemId !== 'xcoin' ? { ...state.itemDelta, [action.uid]: { ...state.itemDelta[action.uid], [action.itemId]: (state.itemDelta[action.uid]?.[action.itemId] ?? 0) + action.delta } } : state.itemDelta,
      ledger: [...state.ledger, { id: ref, uid: action.uid, itemTypeId: action.itemId, delta: action.delta, balanceAfter: after, why: 'admin_correction', refType: 'admin', refId: ref, otherUid: viewer.uid, reason, publishedAt: at }],
    }
  } else if (action.kind === 'save_banner') {
    const b = action.banner, all = [...(world.banners ?? []), ...state.banners], current = bannersFor(world.banners ?? [], state, world)
    const target = b.target ?? (b.eventId ? { kind: 'event', value: b.eventId } : b.postId ? { kind: 'post', value: b.postId } : null)
    const targetOk = target && (target.kind === 'link' ? demoImageUrl(target.value) : target.kind === 'space' ? directorySpaces(world,state).some(s => s.id === target.value) : target.kind === 'post' ? allPosts(world,state).some(p => p.id === target.value && globalPostTarget(p)) : target.kind === 'event' && world.upNext?.some(e => e.id === target.value && globalEventTarget(e, world.groups)))
    if ([b.mobileFocal, b.desktopFocal].some(focal => focal != null && !validBannerFocal(focal))) {
      return fail('validation_failed', 'Choose a focal point within the image.')
    }
    if (!b.title.trim() || b.title.length > 80 || !b.line.trim() || b.line.length > 160 || !b.buttonText.trim() || b.buttonText.length > 30 || !['white','black','purple'].includes(b.buttonColor) || !['ink','gold','light'].includes(b.tone) || !targetOk || (b.image && !validBannerImage(b.image) && !demoImageUrl(b.image)) || (b.startsAt && !Number.isFinite(Date.parse(b.startsAt))) || (b.endsAt && (!Number.isFinite(Date.parse(b.endsAt)) || Date.parse(b.endsAt) <= Date.parse(b.startsAt ?? new Date(DEMO_NOW).toISOString())))) return fail('validation_failed', 'Complete the banner, use a valid destination and fictional image link, and set the end after the start.')
    if (action.create && !action.stepDown && bannerInWindow(b) && current.length >= MAX_BANNERS) return fail('limit_reached', 'Feed holds at most three banners. Take one down first.')
    if (action.create ? all.some(row => row.id === b.id) : !bannerInventory(world.banners ?? [],state).some(row => row.id === b.id)) return fail('not_found', 'This banner is unavailable.')
    const saved: Banner = { ...b, target: target!, title: b.title.trim(), line: b.line.trim(), buttonText: b.buttonText.trim(), lastEditedByUid: viewer.uid, lastEditedAt: at, eventId: undefined, postId: undefined }
    ref = b.id
    next = action.create ? { ...state, banners: [...state.banners, saved] } : { ...state, inactiveBannerIds: state.inactiveBannerIds?.filter(id => id !== b.id), bannerEdits: { ...state.bannerEdits, [b.id]: saved } }
  } else if (action.kind === 'reorder') {
    const rows = bannersFor(world.banners ?? [],state,world)
    if (action.ids.length !== rows.length || new Set(action.ids).size !== rows.length || action.ids.some(id => !rows.some(b => b.id === id))) return fail('validation_failed', 'Order every active banner exactly once.')
    const remainder = bannerInventory(world.banners ?? [], state).filter(b => !action.ids.includes(b.id))
    ref = 'banner-order'; next = { ...state, bannerOrder: [...action.ids, ...remainder.map(b => b.id)], bannerEdits: { ...state.bannerEdits, ...Object.fromEntries(rows.map(b => [b.id, { ...b, lastEditedByUid: viewer.uid, lastEditedAt: at }])) } }
  } else if (action.kind === 'remove_banner') {
    const rows = bannersFor(world.banners ?? [],state,world)
    const inventory = bannerInventory(world.banners ?? [],state)
    if (!inventory.some(b => b.id === action.id) || state.inactiveBannerIds?.includes(action.id)) return fail('not_found', 'This banner is already inactive or unavailable.')
    ref = action.id
    // Displaced banners stay off Feed after a takedown, but remain editable in Admin.
    const displaced = inventory.filter(b => bannerInWindow(b) && !rows.some(active => active.id === b.id))
    next = { ...state,
      inactiveBannerIds: [...new Set([...(state.inactiveBannerIds ?? []), ref, ...displaced.map(b => b.id)])] }
  } else {
    const row = submissionsFor(world,state).find(s => s.id === action.id)
    reason = action.reason.trim()
    if (!row || state.reviews[row.id]) return fail('closed', 'This submission has already been reviewed or is gone.')
    if (!['approved','changes_requested','rejected'].includes(action.decision) || !reason || reason.length > 200) return fail('validation_failed', 'Add a review reason up to 200 characters.')
    if (action.decision === 'approved' && row.endsAt && Date.parse(row.endsAt) <= DEMO_NOW) return fail('closed', 'This Space has expired.')
    ref = row.id; next = { ...state, reviews: { ...state.reviews, [row.id]: { status: action.decision, reason, byUid: viewer.uid } } }
  }
  return done({ ...next, seq, receipts: record(state,requestId,ref), adminReceipts: { ...state.adminReceipts, [requestId]: { fingerprint, ref } }, audit: [...state.audit, { id: `audit-${seq}`, actorUid: viewer.uid, action: action.kind, target: ref, reason, at, ...(issuance && { issuance }) }] }, { ref })
}
/** Dev tester: adjusts the active persona's actual session balance, with the same ledger accounting. */
export function testItemBalance(world: SocialWorld, state: SocialState, uid: string, itemId: string, amount: number): Outcome<null> {
  if (!canAccessCommunityData(world.people?.find(p => p.uid === uid)) || !knownItem(world,state,itemId) || !Number.isSafeInteger(amount) || amount < 0 || amount > 1000000) return fail('validation_failed','Use a whole test balance from 0 to 1,000,000.')
  const delta = amount - itemBalance(world,state,uid,itemId)
  if (!delta) return done(state,null)
  const seq = state.seq + 1
  return done({ ...state, seq, coinDelta: itemId === 'xcoin' ? { ...state.coinDelta, [uid]: (state.coinDelta[uid] ?? 0) + delta } : state.coinDelta,
    itemDelta: itemId !== 'xcoin' ? { ...state.itemDelta, [uid]: { ...state.itemDelta[uid], [itemId]: (state.itemDelta[uid]?.[itemId] ?? 0) + delta } } : state.itemDelta,
    ledger: [...state.ledger, { id: `test-${seq}`, uid, itemTypeId:itemId, delta, balanceAfter:amount, why:'admin_correction',refType:'admin',refId:`test-${seq}`,otherUid:uid,reason:'Dev bar balance test (fictional)',publishedAt:new Date(DEMO_NOW+seq*1000).toISOString() }],
  },null)
}

export type SensitiveProfileField = 'phone' | 'street' | 'taxId'
export type ProfileDetailsField = SensitiveProfileField | 'workEmail' | 'personalEmail' | 'location'
const privateDetailsSeed: Record<string, { personalEmail: string; phone: string; street: string; taxId: string; city: string; country: string }> = {
  'demo-lucia': { personalEmail: 'lucia.personal@members.example', phone: '+34 000 000 108',
    street: '8 Calle Ejemplo', taxId: '00000000X', city: 'Madrid', country: 'Spain' },
  'demo-nadia': { personalEmail: 'nadia.personal@members.example', phone: '+234 000 000 0142',
    street: '14 Example Street', taxId: '0000 0000 0001', city: 'Lagos', country: 'Nigeria' },
}
function profilePrivateRecord(state: SocialState, ownerUid: string) {
  const imported = privateDetailsSeed[ownerUid]
  const saved = state.shipping[ownerUid]
  return {
    workEmail: ownerUid.replace(/^demo-/, '') + '@x-team.example',
    personalEmail: state.privateEmail?.[ownerUid] ?? imported?.personalEmail ?? '',
    phone: saved?.phone ?? imported?.phone ?? '',
    street: saved ? [saved.addressLines, saved.number, saved.extras].filter(Boolean).join(', ') : imported?.street ?? '',
    taxId: saved?.taxId ?? imported?.taxId ?? '',
    location: [saved?.city ?? imported?.city, saved?.country ?? imported?.country].filter(Boolean).join(', '),
  }
}
/** The shipping form prefilled with what came over from XTU, until the person saves their own. */
export function importedShipping(state: SocialState, uid: string, name: string): ShippingDetails | undefined {
  if (state.shipping[uid]) return state.shipping[uid]
  const imported = privateDetailsSeed[uid]
  if (!imported) return undefined
  return { name, country: imported.country, postalCode: '', addressLines: imported.street, number: '', extras: '', neighborhood: '', city: imported.city, region: '', phone: imported.phone, taxId: imported.taxId }
}
export function ownPrivateDetails(world: SocialWorld, state: SocialState, viewer: Viewer) {
  const account = spaceAccount(world,viewer)
  return canAccessCommunityData(viewer) && canAccessCommunityData(account) ? profilePrivateRecord(state,viewer.uid) : null
}
export function savePersonalEmail(world: SocialWorld, state: SocialState, viewer: Viewer, email: string): Outcome<null> {
  if (!ownPrivateDetails(world,state,viewer)) return fail('forbidden','Sign in to manage private details.')
  const value = email.trim()
  if (value && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value.length > 200)) return fail('validation_failed','Enter a valid email address.')
  return done({...state,privateEmail:{...state.privateEmail,[viewer.uid]:value}},null)
}
function staffDetailsRole(world: SocialWorld, state: SocialState, viewer: Viewer, ownerUid: string) {
  const account = spaceAccount(world, viewer)
  if (!account || !world.people?.some(person => person.uid === ownerUid)) return 'none'
  const access = privateDetailsAccess(account, ownerUid)
  if (access !== privateDetailsAccess(viewer, ownerUid)) return 'none'
  if (access === 'fulfilment' && ![...(world.orders ?? []), ...state.orders].some(order => order.uid === ownerUid && ['placed', 'shipped'].includes(order.status))) return 'none'
  return access
}
export function maskedProfileDetails(world: SocialWorld, state: SocialState, viewer: Viewer, ownerUid: string) {
  const access = staffDetailsRole(world, state, viewer, ownerUid)
  if (access !== 'staff' && access !== 'fulfilment') return null
  const record = profilePrivateRecord(state, ownerUid)
  const country = state.shipping[ownerUid]?.country ?? privateDetailsSeed[ownerUid]?.country
  const labels: Record<ProfileDetailsField, string> = { workEmail: 'Work email', personalEmail: 'Personal email', location: 'City and country', phone: 'Phone', street: 'Address', taxId: shippingCountryCode(country ?? '') === 'ES' ? 'NIF' : country && shippingCountryCode(country) !== 'NG' ? taxIdLabel(shippingCountryCode(country)) : 'Tax ID' }
  const fields = (access === 'staff' ? ['workEmail', 'personalEmail', 'location', 'phone', 'street', 'taxId'] : ['location', 'phone', 'street', 'taxId']) as ProfileDetailsField[]
  return { access, rows: fields.map(field => {
    const value = record[field]
    const sensitive = field === 'phone' || field === 'street' || field === 'taxId'
    const masked = (sensitive || access === 'fulfilment') && !!value
    const phonePrefix = field === 'phone' && access === 'staff' ? value.match(/^(\+\d{1,3})[\s-]/)?.[1] : undefined
    const hidden = field === 'street'
      ? [access === 'staff' ? record.location : '', 'street hidden'].filter(Boolean).join(' · ')
      : `${phonePrefix ? phonePrefix + ' ••• •••' : field === 'taxId' ? '•••• ••••' : '••••'} ${value.slice(-4)}`
    return { field, label: labels[field], masked, value: !value ? 'Not saved' : masked ? hidden : value }
  }) }
}
export function showProfileDetail(world: SocialWorld, state: SocialState, viewer: Viewer, ownerUid: string, field: ProfileDetailsField, now = Date.now()): Outcome<string> {
  const row = maskedProfileDetails(world, state, viewer, ownerUid)?.rows.find(row => row.field === field && row.masked)
  if (!row) return fail('forbidden', 'This private detail is unavailable.')
  const seq = state.seq + 1
  return done({ ...state, seq, audit: [...state.audit, {
    id: `private-show-${seq}`, actorUid: viewer.uid, action: 'show_private_detail', target: ownerUid, reason: field, at: new Date(now).toISOString(),
  }] }, profilePrivateRecord(state, ownerUid)[field])
}

/* The Vault. NXTU confirms the spend; prices come from the Vault catalog in state, never from the screen. */
export const canManageVault = (viewer: Viewer) => isAdministrator(viewer) || canFulfillVaultOrders(viewer)
export function requestVaultCheckout(world: SocialWorld, state: SocialState, input: { viewer: Viewer; storefront: Storefront; requestId: string; confirmed: boolean }): Outcome<{ ref: string; orderIds: string[]; balanceAfter: number; preorderOnly: boolean }> {
  const { viewer, storefront, requestId } = input
  if (!spaceAllowed(world, viewer, 'vault', 'items')) return fail('forbidden', 'This Space cannot use your items.')
  if (!input.confirmed) return fail('validation_failed', 'Nothing spent. Confirm in NXTU first.')
  const vault = vaultOf(state), lines = vault.bags[bagKey(viewer.uid, storefront)] ?? []
  const fingerprint = JSON.stringify([viewer.uid, 'vault', storefront, lines, 'checkout'])
  const previous = state.spaceReceipts[requestId]
  if (previous) return previous.fingerprint === fingerprint || !lines.length ? done(state, { ref: previous.ref, orderIds: [], balanceAfter: previous.balanceAfter, preorderOnly: false }, true) : fail('request_key_reused', 'This request key belongs to a different action.')
  if (!requestId.trim() || Object.hasOwn(state.receipts, requestId)) return fail('request_key_reused', 'Use a new request key for this action.')
  if (!lines.length) return fail('validation_failed', 'Your cart is empty.')
  const counted: Record<string, number> = {}
  for (const line of lines) {
    const key = `${line.productId}:${line.style}`
    const problem = lineProblem(vault, storefront, line, counted[key] ?? 0)
    if (problem) return fail('validation_failed', `${lineInfo(vault, line)?.label ?? 'An item'}: ${problem}`)
    counted[key] = (counted[key] ?? 0) + qtyOf(line)
  }
  const infos = lines.map(line => lineInfo(vault, line)!)
  const total = infos.reduce((sum, info) => sum + info.total, 0)
  if (lines.some(line => !line.giftUid) && !state.shipping[viewer.uid]) return fail('validation_failed', 'Add your shipping details first.')
  if (lines.some(line => line.giftUid === viewer.uid)) return fail('validation_failed', 'A gift goes to someone else.')
  const held = xcoinBalance(world, state, viewer.uid)
  if (held < total) return fail('insufficient_balance', `You need ${total - held} more X-Coins.`)
  const seq = state.seq + 1, ref = `vault-${seq}`, ledgerEntryId = `l-vault-${seq}`, balanceAfter = held - total
  // Orders carry the real time they were placed, so Your orders shows today's date and sorts them correctly.
  const publishedAt = new Date(Math.max(Date.now(), DEMO_NOW + seq * 1000)).toISOString()
  const orders: SpaceOrder[] = lines.map((line, i) => {
    const info = infos[i], preorder = isPreorder(vault, line.productId)
    return { id: `${ref}-${i + 1}`, uid: viewer.uid, spaceId: 'vault', productId: line.productId, itemLabel: info.label, price: info.total, qty: info.qty > 1 ? info.qty : undefined, placedAt: publishedAt, storefront, art: info.photo, detail: [info.detail, info.qty > 1 ? `Qty ${info.qty}` : ''].filter(Boolean).join(' · '),
      status: preorder ? 'preordered' : 'placed', preorderOf: preorder ? line.productId : undefined, giftUid: line.giftUid }
  })
  const products = vault.products.map(product => ({ ...product, styles: product.styles.map(style => {
    const used = counted[`${product.id}:${style.name}`] ?? 0
    return used && style.stock !== null ? { ...style, stock: Math.max(0, style.stock - used) } : style
  }) }))
  const nextVault: VaultState = { ...vault, products, bags: { ...vault.bags, [bagKey(viewer.uid, storefront)]: [] } }
  const reason = infos.map(info => info.label).join(', ')
  const entry: LedgerEntry = { id: ledgerEntryId, uid: viewer.uid, itemTypeId: 'xcoin', delta: -total, balanceAfter, why: 'space_spend', title: 'Spent at the Vault', reason, refType: 'space', refId: 'vault', otherUid: 'vault', publishedAt, orderId: orders[0].id }
  return done({ ...state, seq, vault: nextVault, coinDelta: { ...state.coinDelta, [viewer.uid]: (state.coinDelta[viewer.uid] ?? 0) - total }, ledger: [...state.ledger, entry],
    receipts: record(state, requestId, ref), spaceReceipts: { ...state.spaceReceipts, [requestId]: { ref, ledgerEntryId, balanceAfter, fingerprint } }, orders: [...state.orders, ...orders],
  }, { ref, orderIds: orders.map(order => order.id), balanceAfter, preorderOnly: orders.every(order => order.preorderOf) })
}
/** A review after a delivered order. The first review of each item pays the Vault's review reward, once. */
export function submitVaultReview(world: SocialWorld, state: SocialState, viewer: Viewer, input: { productId: string; rating: number; fit?: -1 | 0 | 1; size?: string; quote: string }): Outcome<{ reward: number }> {
  if (!spaceAllowed(world, viewer, 'vault', 'items')) return fail('forbidden', 'This Space cannot use your items.')
  const vault = vaultOf(state)
  const product = vault.products.find(row => row.id === input.productId)
  if (!product) return fail('validation_failed', 'That item isn’t in the Vault anymore.')
  const order = reviewableOrder(vault, vaultOrders(world, state), viewer.uid, product.id)
  if (!order) return fail('validation_failed', 'You can review an item once it’s delivered to you.')
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) return fail('validation_failed', 'Pick 1 to 5 stars.')
  const quote = input.quote.trim()
  if (quote.length > 600) return fail('validation_failed', 'Keep it under 600 characters.')
  const seq = state.seq + 1, at = new Date(Math.max(Date.now(), DEMO_NOW + seq * 1000)).toISOString()
  const review: VaultUserReview = { id: `review-${seq}`, uid: viewer.uid, productId: product.id, key: reviewKeyOf(vault, product.id), rating: input.rating, fit: input.fit, size: input.size, quote, at }
  const nextVault: VaultState = { ...vault, reviews: [...(vault.reviews ?? []), review] }
  const reward = reviewRewardOf(vault)
  if (reward <= 0) return done({ ...state, seq, vault: nextVault }, { reward: 0 })
  const balanceAfter = xcoinBalance(world, state, viewer.uid) + reward
  const entry: LedgerEntry = { id: `l-review-${seq}`, uid: viewer.uid, itemTypeId: 'xcoin', delta: reward, balanceAfter, why: 'vault_review', title: 'Review reward', reason: `Your review of ${product.name}`, refType: 'space', refId: 'vault', otherUid: 'vault', publishedAt: at, orderId: order.id }
  return done({ ...state, seq, vault: nextVault, coinDelta: { ...state.coinDelta, [viewer.uid]: (state.coinDelta[viewer.uid] ?? 0) + reward }, ledger: [...state.ledger, entry] }, { reward })
}
/** Vault team: move an order along. Shipped needs a tracking code. */
export function setVaultOrderStatus(world: SocialWorld, state: SocialState, viewer: Viewer, orderId: string, status: string, tracking = ''): Outcome<null> {
  if (!canManageVault(viewer)) return fail('forbidden', 'Only admins and the Vault team can update orders.')
  const order = vaultOrders(world, state).find(order => order.id === orderId && order.spaceId === 'vault')
  if (!order) return fail('validation_failed', 'That order is gone.')
  if (!['placed', 'packed', 'shipped', 'delivered'].includes(status)) return fail('validation_failed', 'Pick a status.')
  if (status === 'shipped' && !tracking.trim()) return fail('validation_failed', 'Add a tracking code to mark it shipped.')
  const vault = vaultOf(state), seq = state.seq + 1
  return done({ ...state, seq, vault: { ...vault, orderStatus: { ...vault.orderStatus, [orderId]: { status, tracking: tracking.trim() || vault.orderStatus[orderId]?.tracking, at: new Date(DEMO_NOW + seq * 1000).toISOString() } } } }, null)
}
/** Vault team: close an X-Starter. Made moves every pre-order to production, and only once the goal is reached, because
 * shoppers are told a missed goal gives their X-Coins back. Called off refunds each one to the ledger. */
export function closeVaultStarter(world: SocialWorld, state: SocialState, viewer: Viewer, productId: string, outcome: 'made' | 'cancelled'): Outcome<{ refunded: number; people: number; count: number; refund: number }> {
  if (!canManageVault(viewer)) return fail('forbidden', 'Only admins and the Vault team can close an X-Starter.')
  const vault = vaultOf(state), campaign = vault.starter[productId]
  if (!campaign || campaign.status !== 'open') return fail('validation_failed', 'This X-Starter is already closed.')
  const { count, missing, refund } = starterTotals(vault, [...(world.orders ?? []), ...state.orders], productId)
  if (outcome === 'made' && missing > 0) return fail('validation_failed', `${missing} more ${missing === 1 ? 'pre-order' : 'pre-orders'} to reach the goal before you can make it.`)
  const preorders = state.orders.filter(order => order.preorderOf === productId && (vault.orderStatus[order.id]?.status ?? order.status) === 'preordered')
  const orderStatus = { ...vault.orderStatus }
  let next: SocialState = state, seq = state.seq
  const at = new Date(DEMO_NOW + (state.seq + 1) * 1000).toISOString()
  for (const order of preorders) {
    orderStatus[order.id] = { status: outcome === 'made' ? 'production' : 'refunded', at }
    if (outcome !== 'cancelled') continue
    seq += 1
    const balanceAfter = xcoinBalance(world, next, order.uid) + order.price
    next = { ...next, coinDelta: { ...next.coinDelta, [order.uid]: (next.coinDelta[order.uid] ?? 0) + order.price },
      ledger: [...next.ledger, { id: `l-refund-${seq}`, uid: order.uid, itemTypeId: 'xcoin', delta: order.price, balanceAfter, why: 'vault_refund', title: 'Vault refund', reason: `${order.itemLabel} · X-Starter called off`, refType: 'space', refId: 'vault', otherUid: 'vault', publishedAt: new Date(DEMO_NOW + seq * 1000).toISOString(), orderId: order.id }] }
  }
  return done({ ...next, seq, vault: { ...vault, orderStatus, starter: { ...vault.starter, [productId]: { ...campaign, status: outcome } } } },
    { refunded: outcome === 'cancelled' ? preorders.reduce((sum, order) => sum + order.price, 0) : 0, people: new Set(preorders.map(order => order.uid)).size, count, refund: outcome === 'cancelled' ? refund : 0 })
}
