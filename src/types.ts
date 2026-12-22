import type { GifItem } from './services/gifProvider.ts'

export type Theme = 'dark' | 'light'
export interface Preferences { buddyVolunteer: boolean; allEventsToGoogle: boolean; repliesAndMentions: boolean; thanksAndRewards: boolean; reactions: boolean; trophies: boolean }
export type PreferenceKey = keyof Preferences
export type PreviewRole = 'Public Visitor' | 'Member' | 'Newcomer' | 'Wizard' | 'Recruiter' | 'Space Maker' | 'Vault team' | 'Candidate' | 'Admin'
export type AccountType = 'visitor' | 'candidate' | 'member'
export type ScopedGrant =
  | { kind: 'admin'; superadmin?: boolean }
  | { kind: 'wizard'; spaceIds: readonly string[] }
  | { kind: 'recruiter' }
  | { kind: 'space_maker'; sandboxId: string }
  | { kind: 'vault_team' }

export interface AccountAccess {
  uid: string
  accountType: AccountType
  grants: readonly ScopedGrant[]
  status?: 'active' | 'disabled'
}

// Legacy preview fixtures and callers can still be read while accounts use accountType and grants.
export type LegacyAccountRole = 'member' | 'space_maker' | 'admin' | 'vault_team' | 'candidate' | 'guest'

export interface CandidateInvite {
  id: string
  codeHash: string
  candidateUid: string
  issuedByUid: string
  createdAt: string
  expiresAt: string
  state: { kind: 'active' } | { kind: 'redeemed'; at: string } | { kind: 'revoked'; at: string; byUid: string }
}

// One account-owned record across both account types. Graduation keeps the entire record under the same uid.
export interface OnboardingRecord {
  uid: string
  profile: Partial<Omit<Profile, 'uid'>> & Record<string, unknown>
  answers: Record<string, unknown>
  completedStepIds: string[]
}
export type CandidateLifecycle =
  | { uid: string; state: 'invited'; inviteId: string }
  | { uid: string; state: 'active'; redeemedInviteId: string }
  | { uid: string; state: 'graduated'; graduatedAt: string }

export interface XCoinIssuanceAudit {
  actorUid: string
  recipientUid: string
  amount: number
  reason: string
  requestId: string
  at: string
}
export type ItemTypeId = string
export type ItemCategory = 'coins' | 'vault' | 'collectibles'
export interface ItemDefinition { id: ItemTypeId; name: string; icon: string; showInTopBar: boolean; type?: ItemCategory; endsAt?: string | null; season?: string }
export interface Person extends AccountAccess { displayName: string; roles?: readonly LegacyAccountRole[]; newcomer: boolean; groupManager: boolean; avatarAssetId: string | null }
export interface Balance { [item: string]: number; xcoin: number; candy_cane: number; arena_token: number }
export interface Trophy { id: string; name: string; value: 'servant_heart' | 'grateful_mind' | 'kmf' | 'was_there'; kind: 'automatic' | 'given'; metric: string | null; threshold: number | null }

// Home feed (SPECS section 6). Every value is invented demo content.
export interface Profile { uid: string; roleTitle: string; clientName?: string; city: string; house: string; timeZone: string; xteamerSince: string; helpsWith: string[]; into: string[] }
export type PostType = 'plain' | 'thanks' | 'challenge' | 'poll' | 'auto'
export type AutoKind = 'new_member' | 'challenge_closed' | 'birthday' | 'group_goal'
export type PostFilter = 'All' | 'Challenges' | 'Prompts' | 'Polls' | 'Thanks' | 'Groups' | 'Questions'
export interface Lock { itemTypeId: ItemTypeId; amount: number }
export type RewardFrequency = 'once' | 'daily' | 'weekly' | 'monthly' | 'always' | 'max_amount'
export interface RewardConfig { itemTypeId: ItemTypeId; amountEach: number; maxPeople: number | null; frequency?: RewardFrequency; maxAmount?: number | null }
export interface Milestone { target: number; action: 'reward' | 'item'; itemTypeId: ItemTypeId }
export interface Post {
  id: string; type: PostType; authorUid: string; groupId: string | null; body: string
  /** The Space the post came from, when a Space posts in Home; the card reads “posted in <Space>”. */
  spaceId?: string
  publishedAt: string; edited: boolean; replyCount: number
  reactionCounts: Record<string, number>
  photos: number
  photoUrls?: string[]
  gif?: GifItem
  eventId?: string
  linkPreview: { title: string; site: string } | null
  thanks?: { toUid: string; coins: number; joinerUids: string[]; joinCount: number; totalCoins: number; latestLines: { uid: string; line: string }[] }
  challenge?: { template: string; photoRequired: boolean; minWords: number; maxWords: number | null; replies: 'public' | 'private'; endsLabel: string | null; endsAt?: string | null; takenCount: number }
  poll?: { promptType?: 'poll' | 'trivia'; correctIndex?: number; options: { label: string; votes: number }[]; endsLabel: string; endsAt?: string
    /** Trivia only: an optional item for a right answer, paid once by NXTU. */
    reward?: { itemTypeId: ItemTypeId; amount: number; maxPeople?: number | null } | null }
  /** A normal post tagged as a question. Feed has a Questions filter. */
  question?: boolean
  reward?: RewardConfig & { paidCount: number }
  milestone?: Milestone
  lock?: Lock
  auto?: { participantUids?: string[]; refId?: string; kind: AutoKind; headline: string; detail: string; buttonText: string; countLine: string | null
    /** New at X-Team posts made by onboarding carry the newcomer's card. */
    card?: { colour?: 'violet' | 'gold' | 'green' | 'coral' | 'blue'; house?: string; role?: string; blurb?: string; photo?: string } }
}
export interface Group { badge?: string; removed?: boolean; status?: 'open' | 'closed'; endsAt?: string | null; goal?: string; managerUids?: string[]; invitedUids?: string[]; mutedUids?: string[]; closedHow?: 'date' | 'goal' | 'manual'; picture?: string; removedPostIds?: string[]; tags?: string[]; id: string; name: string; about: string; access: 'open' | 'invite_only'; lifetime: 'forever' | 'until_date' | 'until_goal'; memberUids: string[]; managerUid: string; hasNewFor: string[] }
export interface BannerFocalPoint { x: number; y: number }
export interface Banner { mobileFocal?: BannerFocalPoint; desktopFocal?: BannerFocalPoint; image?: string; startsAt?: string | null; endsAt?: string | null; target?: { kind: 'space' | 'post' | 'link' | 'event'; value: string }; eventId?: string; id: string; order: number; title: string; line: string; buttonText: string; buttonColor: 'white' | 'black' | 'purple'; tone: 'ink' | 'gold' | 'light'; dotTone: 'light' | 'dark'; lastEditedByUid: string; lastEditedAt: string; /** Set when the banner points at a post (Put in the banner). */ postId?: string }
export interface CalendarEvent { invitedUids?: string[]; about?: string; endsAt?: string; creatorTimeZone?: string; link?: string; image?: string; groupId?: string | null; spaceId?: string | null; attendeeUids?: string[]; lastEditedByUid?: string; id: string; title: string; startsAt: string; kind: 'official' | 'group'; goingCount: number }

// Threads, thanks joins and challenge entries (SPECS sections 6 to 8). Every value is invented demo content.
export interface Reply {
  id: string; postId: string; authorUid: string; body: string; photos: number; publishedAt: string
  gif?: GifItem
  quotedReplyId: string | null; byThanked: boolean; reactionCounts: Record<string, number>
  /** True when the reply is a challenge entry (it follows the challenge's public or private rule). */
  privateToUid?: string
  entry?: boolean
}
export interface ThanksJoin { postId: string; uid: string; line: string; coins: number; publishedAt?: string; gif?: GifItem }
export type LedgerWhy = 'thanks_sent' | 'thanks_received' | 'reward' | 'space_spend' | 'space_give' | 'admin_correction' | 'season_end' | 'vault_order' | 'vault_refund' | 'vault_review'
export interface LedgerEntry { id: string; uid: string; itemTypeId: ItemTypeId; delta: number; balanceAfter: number; why: LedgerWhy; reason?: string; title?: string; historical?: boolean; refType: 'post' | 'space' | 'admin'; refId: string; otherUid: string; publishedAt?: string; orderId?: string }

export interface InboxItem {
  id: string; uid: string; kind: 'reply' | 'mention' | 'thanks' | 'reactions' | 'reward' | 'trophy' | 'event' | 'group_post'
  target?: 'referral' | 'client' | 'moderation' | 'vault'; eventId?: string; actorUids: string[]; postId?: string; replyId?: string; trophyId?: string; text: string
  publishedAt: string; needsAction: boolean; delta?: number; itemTypeId?: ItemTypeId
}
export interface TrophyAward { uid: string; trophyId: string; awardedAt: string }

export interface SpaceDefinition {
  fictionalSubmission?: boolean; id: string; name: string; opensWith: 'bars_on' | 'bars_off'; available: boolean
  permissions: { whoIsLooking: boolean; items: boolean; postInHome: boolean }
  reviewed: boolean; givePerPersonMax: number; endsAt: string | null
}
export interface ShippingDetails {
  name: string; country: string; postalCode: string; addressLines: string; number: string; extras: string
  neighborhood: string; city: string; region: string; phone: string; taxId: string
}
export interface StoreItem { id: string; name: string; price: number; ships: boolean }
export interface SpaceOrder { id: string; uid: string; spaceId: string; itemLabel: string; price: number; status: string; placedAt: string; openingInventory?: boolean; statusLabel?: string
  /** Vault only: storefront, photo slug, chosen options, the X-Starter product it pre-orders, and who it is a gift for. */
  storefront?: string; art?: string; detail?: string; preorderOf?: string; giftUid?: string; qty?: number
  /** Vault only: the catalog item, so a delivered order can be reviewed. */
  productId?: string
  /** Vault only: where an order already on its way was sent. Without it the page shows the address saved now. */
  shipTo?: string[] }
export interface SpaceSubmission {
  id: string; uid: string; name: string; link: string; picture: string; opensWith: 'bars_on' | 'bars_off'; endsAt: string | null
  permissions: SpaceDefinition['permissions']; givePerPersonMax: number; status: 'pending_review'
}
export interface TreePlanting { id: string; uid: string; house: string }
