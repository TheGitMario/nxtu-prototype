import { gifProvider, rememberSentGif, type GifItem } from './services/gifProvider'
import { BannerLikes } from './components/bannerLikesContext'
import MobileComposeKey from './components/MobileComposeKey'
import { eventInvitations } from './services/block6Presentation'
import { inboxAttentionCount } from './services/inboxBadge'
import { scheduledProfileExample } from './mock/audit7Data'
import { EmojiLibraryProvider } from './components/EmojiLibrary'
import { Activity, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { originalScrollAnchor } from './components/useScrollLock'
import { useMotionFeedback } from './components/useMotionFeedback'
import Toast from './components/Toast'
import { clearBannerCrops, readBannerCrops, restoreBannerCrop, saveBannerCrop } from './services/bannerCropStorage'
import RewardSheet from './components/RewardSheet'
import ThanksMoment from './components/ThanksMoment'
import Admin, { BannerForm, type AdminTab } from './components/Admin'
import { AdminNavigation, BannerNavigation, RewardNavigation } from './components/adminNavigation'
import { administer, directorySpaces, itemsFor, testItemBalance, isAdmin, type AdminAction } from './services/socialState'
import { mockData, previewPersonas, type DemoData } from './mock/mockData'
import { loadDemoData, type DataSource } from './services/dataService'
import { castPollVote, sharedReactionCounts, DEMO_NOW, firstName, toggleKey } from './services/feedLogic'
import { saveSantaShipping, saveUnpublished, scheduledToDraft, draftsFor, inboxFor, markInboxRead, markInboxDone, recordReaction, syncTrophyAwards, canReadPost, globalEventTarget, canSeePost, mentionsToTokens, allPosts, balanceFor, bannersFor, cancelScheduled, reschedulePost, createPost, createReply, emptySocial, joinThanks, publishScheduled, replyCountFor, sayHiPrefill, scheduledFor, takeChallenge, thanksParticipants, thanksView, visibleReplies, type ActionError, type ChallengeResult, type PostInput, type SocialState, type SocialWorld } from './services/socialState'
import { attendanceCounts, isGoing, toggleAttendance, toggleCalendar, type Attendance } from './services/attendance'
import { EventNavigation } from './components/eventNavigation'
import { GroupNavigation } from './components/groupNavigation'
import { GroupsDirectory, GroupDetail, GroupForm } from './components/Groups'
import { CalendarView, EventList } from './components/Calendar'
import PostCard from './components/PostCard'
import { canReadGroup, canSeeEvent, changeGroup, createEvent, eventAnnouncement, eventLocal, emptyCommunity, isClosed, liveGroups, saveGroup, type GroupAction, type GroupDraft, type EventDraft } from './services/community'
import { postSocial, canSubmitChallenge } from './services/socialState'
import Hub from './components/Hub'
import SantaShippingSheet from './components/SantaShippingSheet'
import Space, { OrdersSheet } from './components/Space'
import { requestSpaceSpend, saveShipping, submitSpace } from './services/socialState'
import Search from './components/Search'
import Sheet from './components/Sheet'
import { searchDemo, rememberSearch, type SearchKind, type SearchResult } from './services/search'
import Settings from './components/Settings'
import { readTheme, saveTheme, visibleNotifications } from './services/preferences'
import Inbox from './components/Inbox'
import Profile from './components/Profile'
import Ledger from './components/Ledger'
import { ProfileNavigation } from './components/profileNavigation'
import type { Post, ShippingDetails, SpaceSubmission, InboxItem, PreviewRole, Preferences, PreferenceKey, Theme } from './types'
import DevBar from './components/DevBar'
import usePreviewViewport from './components/usePreviewViewport'
import LandingPage from './components/landing/LandingPage'
import ChallengeSheet from './components/ChallengeSheet'
import Composer, { type ComposerDraft } from './components/Composer'
import Home from './components/Home'
import { useMobileBars } from './components/useMobileBars'
import { BottomNav, SideNav, type Screen } from './components/Navigation'
import ScheduledSheet from './components/ScheduledSheet'
import ThanksSheet from './components/ThanksSheet'
import Thread from './components/Thread'
import TopBar, { type HeldItem, type PanelId } from './components/TopBar'
import UpNext from './components/UpNext'

const initialPreviewState = () => ({ ...emptySocial(), scheduled: [{post:scheduledProfileExample, scheduledFor:scheduledProfileExample.publishedAt}] })

type UtilityScreen = 'calendar' | 'inbox'
const isUtilityScreen = (screen: Screen): screen is UtilityScreen => screen === 'calendar' || screen === 'inbox'

interface SearchReturn { anchor: string; overlay: boolean; screen: Screen; depth: number; scroll: number; opener: HTMLElement | null; query: string; kind: SearchKind; previous: SearchReturn | null }

const base = import.meta.env.BASE_URL.replace(/\/+$/, '')
const atLanding = () => window.location.pathname.replace(/\/+$/, '') === base

export default function App() {
  const [landing, setLanding] = useState(atLanding)
  useEffect(() => {
    const restoreRoute = () => setLanding(atLanding())
    window.addEventListener('popstate', restoreRoute)
    return () => window.removeEventListener('popstate', restoreRoute)
  }, [])
  const [previewView, setPreviewView] = usePreviewViewport()
  const [seedData, setData] = useState<DemoData>(mockData)
  const [community, setCommunity] = useState(emptyCommunity)
  const communityRef = useRef(community)
  const saveCommunity = (next: typeof community) => { communityRef.current = next; setCommunity(next) }
  const [selectedEventId, setSelectedEventId] = useState<string | undefined>()
  const [groupId, setGroupId] = useState<string | null>(null)
  const [groupForm, setGroupForm] = useState<{ id?: string; opener: HTMLElement | null } | null>(null)
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const [theme, setTheme] = useState<Theme>(() => { try { return readTheme(window.localStorage) } catch { return 'dark' } })
  const [attendance, setAttendance] = useState<Attendance>({})
  const [preferenceOverrides, setPreferenceOverrides] = useState<Record<string, Preferences>>({})
  useLayoutEffect(() => {
    const pageTheme = landing ? 'dark' : theme
    document.documentElement.dataset.theme = pageTheme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', pageTheme === 'dark' ? '#0B0B0C' : '#F6F5F1')
  }, [landing, theme])
  useEffect(() => {
    try { saveTheme(theme, window.localStorage) } catch { /* Appearance still works for this session. */ }
  }, [theme])
  const [source, setSource] = useState<DataSource>('memory')
  const [role, setRole] = useState<PreviewRole>('Member')
  const [adminTab,setAdminTab] = useState<AdminTab>('Items')
  const [inlineBannerId,setInlineBannerId] = useState<string|null>(null)
  const [adminBannerId,setAdminBannerId] = useState<string|null>(null)
  const [screen, setScreen] = useState<Screen>('home')
  const [utilityOrigin, setUtilityOrigin] = useState<ReturnType<typeof captureUtilityOrigin> | null>(null)
  const returnScroll = useRef<number | null>(null)
  const [activeSpace, setActiveSpace] = useState<{ id: string; opener: HTMLElement | null; scroll: number } | null>(null)
  const [barsOff, setBarsOff] = useState(false)
  const [barsNotice, setBarsNotice] = useState(false)
  const [ordersOpen, setOrdersOpen] = useState<{ opener: HTMLElement | null } | null>(null)
  const [standin, setStandin] = useState<{ id: string; name: string; opener: HTMLElement } | null>(null)
  const [searchDepth, setSearchDepth] = useState(0)
  const [query, setQuery] = useState('')
  const [searchKind, setSearchKind] = useState<SearchKind>('All')
  const [searchOverlay, setSearchOverlay] = useState(false)
  const [recent, setRecent] = useState<Record<string,string[]>>({[previewPersonas.Member]: ['mentoring', 'Secret Santa', 'Rafa Alves']})
  const [, setDestination] = useState<{ result: SearchResult; opener: HTMLElement } | null>(null)
  const searchReturn = useRef<SearchReturn | null>(null)
  const [panel, setPanel] = useState<PanelId | null>(null)
  // Preview state only: in memory, per persona, never written anywhere (survives a persona switch, not a refresh).
  const [reactions, setReactions] = useState<Record<string, Record<string, string[]>>>({})
  const reactionsRef = useRef(reactions)
  const [votes, setVotes] = useState<Record<string, Record<string, number>>>({})
  const [hidden, setHidden] = useState<Record<string, string[]>>({})
  const [incomingShown, setIncomingShown] = useState(false)
  const showIncoming = useCallback(() => setIncomingShown(true), [])
  const [newcomerOpen, setNewcomerOpen] = useState(true)
  const [bannerLikes, setBannerLikes] = useState<Record<string, string[]>>({})
  const [resetKey, setResetKey] = useState(0)
  // Replies, thanks joins, challenge entries and coin moves. Memory only, shared by every persona, cleared by Reset demo.
  const [social, setSocial] = useState<SocialState>(initialPreviewState)
  const socialRef = useRef(social)
  const [restoredCrops, setRestoredCrops] = useState(readBannerCrops)
  const data = useMemo(() => ({ ...seedData, banners: seedData.banners.map(banner => restoreBannerCrop(banner, restoredCrops)), posts:seedData.posts.map(p=>social.postEdits?.[p.id]??p), incomingPosts:seedData.incomingPosts.map(p=>social.postEdits?.[p.id]??p), itemTypes: itemsFor(seedData,social), spaces: directorySpaces(seedData,social), groups: liveGroups(seedData.groups, community), upNext: [...seedData.upNext, ...community.events] }), [seedData, restoredCrops, community, social])
  const [thread, setThread] = useState<{ postId: string; prefill: string; quoteId?:string; opener: HTMLElement | null; n: number } | null>(null)
  const [sheet, setSheet] = useState<{ kind: 'thanks' | 'challenge' | 'reward'; postId: string; opener: HTMLElement | null } | null>(null)
  const [composer, setComposer] = useState<{ opener: HTMLElement | null; initialThanksUid?: string; initialGroupId?: string; editingId?:string; draftId?:string; draftKey?: string; draft?: ComposerDraft; rememberDraft?(draft: ComposerDraft): void } | null>(null)
  const composerDrafts = useRef(new Map<string, ComposerDraft>())
  const [scheduledOpen, setScheduledOpen] = useState<{ opener: HTMLElement | null; tab?:'scheduled'|'drafts' } | null>(null)
  const [postedTick, setPostedTick] = useState(0)
  const [detailStack, setDetailStack] = useState<{ kind: 'profile' | 'ledger' | 'settings'; uid: string; opener: HTMLElement | null; trophies?: boolean; sourceScroll?: number }[]>([])
  const [detailSuspended, setDetailSuspended] = useState(false)
  const openProfile = (personUid: string, opener: HTMLElement | null, trophies = false) => {
    if (data.people.some(person => person.uid === personUid)) { setPanel(null); setDetailSuspended(false); setDetailStack(stack => [...stack, { kind: 'profile', uid: personUid, opener, trophies, sourceScroll: scrollRef.current?.scrollTop ?? 0 }]) }
  }
  const openLedger = (opener: HTMLElement | null) => { setPanel(null); setDetailSuspended(false); setDetailStack(stack => [...stack, { kind: 'ledger', uid, opener }]) }
  const openSettings = (opener: HTMLElement | null) => { opener?.focus({ preventScroll: true }); setPanel(null); setDetailSuspended(false); setDetailStack(stack => [...stack, { kind: 'settings', uid, opener }]) }
  const [thanksMoment,setThanksMoment]=useState<string|null>(null)
  const [toastState, setToastState] = useState({ text: '', id: 0 })
  const toast = toastState.text
  const setToast = useCallback((text: string) => setToastState(previous => ({ text, id: previous.id + 1 })), [])
  useMotionFeedback(setToast)
  const shellRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const spaceChromeRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const greetingAnchor = useRef<{node:HTMLElement;top:number}|null>(null)
  useLayoutEffect(() => {
    const anchor = greetingAnchor.current, scroller = scrollRef.current
    if(anchor?.node.isConnected && scroller) scroller.scrollTop += anchor.node.getBoundingClientRect().top - anchor.top
    if(!thread) greetingAnchor.current = null
  }, [thread])

  useEffect(() => {
    if (!import.meta.env.DEV) return
    let active = true
    void loadDemoData().then(result => { if (active) { setData(result.data); setSource(result.source) } })
    return () => { active = false }
  }, [])

  useEffect(() => { if (!toastState.text) return; const timer = setTimeout(() => setToast(''), 3400); return () => clearTimeout(timer) }, [toastState, setToast])

  const uid = previewPersonas[role]
  const openFreshComposer = (opener: HTMLElement | null, context: {initialGroupId?: string; initialThanksUid?: string} = {}) => {
    const draftKey = JSON.stringify([uid, context.initialGroupId ?? null, context.initialThanksUid ?? null])
    setComposer({opener, ...context, draftKey, draft:composerDrafts.current.get(draftKey),
      rememberDraft: draft => { composerDrafts.current.set(draftKey, draft) }})
  }
  const viewer = data.people.find(person => person.uid === uid)!
  const world: SocialWorld = useMemo(() => ({ itemTypes: data.itemTypes, spaceSubmissions: data.spaceSubmissions, banners: data.banners, upNext: data.upNext, people: data.people, profiles: data.profiles, spaces: data.spaces, storeItems: data.storeItems, orders: data.orders, treePrice: data.treePrice, posts: [...data.posts, ...data.incomingPosts], groups: data.groups, replies: data.replies, thanksJoins: data.thanksJoins, startingBalances: data.startingBalances, inbox: data.inbox, trophies: data.trophies, seedTrophyAwards: data.seedTrophyAwards, counters: data.counters }), [data])
  const preferences = preferenceOverrides[uid] ?? data.seededPreferences?.[uid] ?? data.defaultPreferences
  const changePreference = (key: PreferenceKey, value: boolean) => setPreferenceOverrides(previous => ({ ...previous, [uid]: { ...(previous[uid] ?? data.seededPreferences?.[uid] ?? data.defaultPreferences), [key]: value } }))
  const accessibleEvents = data.upNext.filter(e => canSeeEvent(e, data.groups, viewer) && Date.parse(e.endsAt ?? e.startsAt) > DEMO_NOW).sort((a,b) => a.startsAt.localeCompare(b.startsAt))
  const going = Object.fromEntries(accessibleEvents.map(e => [e.id, isGoing(e, attendance, uid)]))
  const feedEvents = accessibleEvents.filter(event => event.kind === 'official' || going[event.id]).slice(0, 3)
  const eventCounts = attendanceCounts(data.upNext, attendance)
  const toggleEvent = (id: string) => {
    const event = accessibleEvents.find(e => e.id === id)
    if (!event || (event.groupId && data.groups.some(g => g.id === event.groupId && isClosed(g)))) { setToast('This event is unavailable or its group is read only.'); return }
    setAttendance(previous => toggleAttendance(data.upNext, previous, uid, id, preferences.allEventsToGoogle))
  }
  const addCalendar = (id: string) => {
    const event = accessibleEvents.find(e => e.id === id); if (!event) return
    setAttendance(previous => toggleCalendar(data.upNext, previous, uid, id))
    setToast(attendance[uid]?.[id]?.addedToCalendar ? 'Removed from your calendar (simulated). No invitation sent.' : 'Added to your calendar (simulated). No invitation sent.')
  }
  const balance = balanceFor(world, social, uid)
  const canes = balance.candy_cane
  const itemNames = Object.fromEntries(data.itemTypes.map(item => [item.id, item.name]))
  const items: HeldItem[] = data.itemTypes.map(item => ({ ...item, held: balance[item.id] ?? 0 }))

  const beginSearch = (text = '', kind: SearchKind = 'All', opener: HTMLElement | null = document.activeElement as HTMLElement, overlay = kind !== 'People') => {
    setSearchOverlay(overlay)
    setUtilityOrigin(null)
    setActiveSpace(null); setBarsOff(false)
    if (screen !== 'search' || detailStack.length > (searchReturn.current?.depth ?? 0)) searchReturn.current = { anchor: scrollRef.current ? originalScrollAnchor(scrollRef.current) : '', overlay: searchOverlay, screen, depth: detailStack.length, scroll: scrollRef.current?.scrollTop ?? 0, opener, query, kind: searchKind, previous: searchReturn.current }
    setSearchDepth(searchReturn.current?.depth ?? 0); setQuery(text); setSearchKind(kind); setScreen('search'); setPanel(null); setThread(null)
  }
  const backSearch = () => {
    const previous = searchReturn.current, scroller = scrollRef.current
    if (scroller) scroller.style.setProperty('overflow-anchor', 'none')
    setSearchOverlay(previous?.overlay ?? false)
    setScreen(previous?.screen ?? 'home'); setDetailStack(stack => stack.slice(0, previous?.depth ?? 0)); searchReturn.current = previous?.previous ?? null; setSearchDepth(previous?.previous?.depth ?? 0); setQuery(previous?.query ?? ''); setSearchKind(previous?.kind ?? 'All')
    requestAnimationFrame(() => { scroller?.scrollTo({ top: previous?.scroll ?? 0 }); previous?.opener?.focus({ preventScroll: true }); requestAnimationFrame(() => { scroller?.scrollTo({ top: previous?.scroll ?? 0 }); if (scroller) scroller.style.setProperty('overflow-anchor', previous?.anchor ?? '') }) })
  }
  const captureUtilityOrigin = () => ({
    screen, activeSpace, barsOff, barsNotice, ordersOpen, standin, groupId, inlineBannerId,
    detailStack, detailSuspended, thread, searchDepth, query, searchKind, searchOverlay,
    searchReturn: searchReturn.current, adminBannerId, selectedEventId,
    content: pageContent, threadContent, top: scrollRef.current?.scrollTop ?? 0,
  })
  const navigate = (next: Screen) => {
    greetingAnchor.current = null
    if(next === 'admin' && (role !== 'Admin' || !isAdmin(world,viewer)))return
    if (isUtilityScreen(next)) {
      // Keep the origin mounted so its tabs, filters and other local view state survive.
      if (!isUtilityScreen(screen)) setUtilityOrigin(captureUtilityOrigin())
    } else {
      setUtilityOrigin(null)
    }
    if(next !== 'admin')setAdminBannerId(null)
    setSelectedEventId(undefined); setGroupForm(null); setActiveSpace(null); setBarsOff(false); setOrdersOpen(null); setStandin(null); searchReturn.current = null; setSearchDepth(0); setDestination(null); setScreen(next); setDetailStack([]); setPanel(null); setThread(null); setSheet(null); setComposer(null); setScheduledOpen(null); scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' }); if (next === 'calendar') requestAnimationFrame(() => {
      if (!document.querySelector('.sheet-layer:not([hidden])')) document.getElementById('main')?.focus({preventScroll:true})
    }) }
  const toggleUtility = (next: UtilityScreen) => {
    if (screen !== next) { navigate(next); return }
    if (!utilityOrigin) { navigate('home'); return }

    const origin = utilityOrigin
    closeAll()
    setScreen(origin.screen)
    setActiveSpace(origin.activeSpace)
    setBarsOff(origin.barsOff)
    setBarsNotice(origin.barsNotice)
    setOrdersOpen(origin.ordersOpen)
    setStandin(origin.standin)
    setGroupId(origin.groupId)
    setDetailStack(origin.detailStack)
    setDetailSuspended(origin.detailSuspended)
    setThread(origin.thread)
    setSearchDepth(origin.searchDepth)
    setQuery(origin.query)
    setSearchKind(origin.searchKind)
    setSearchOverlay(origin.searchOverlay)
    searchReturn.current = origin.searchReturn
    setAdminBannerId(origin.adminBannerId)
    setInlineBannerId(origin.inlineBannerId)
    setSelectedEventId(origin.selectedEventId)
    setPanel(null)
    returnScroll.current = origin.top
    setUtilityOrigin(null)
  }
  const mineFor = (postId: string) => reactions[uid]?.[postId] ?? data.seedReactions[uid]?.[postId] ?? []
  const countsFor = (item: Pick<Post,'id'|'reactionCounts'>) => sharedReactionCounts(item, data.seedReactions, reactions)
  const pollVotesFor = (id: string) => Object.values(votes).flatMap(person => person[id] === undefined ? [] : [person[id]])
  const seedMineFor = (postId: string) => data.seedReactions[uid]?.[postId] ?? []
  const commit = (next: SocialState) => { const synced = syncTrophyAwards(world, next); socialRef.current = synced; setSocial(synced) }
  const closeAll = () => { greetingAnchor.current = null; setInlineBannerId(null); setSelectedEventId(undefined); setGroupForm(null); setOrdersOpen(null); setSearchDepth(0); setDetailSuspended(false); setDetailStack([]); setThread(null); setSheet(null); setComposer(null); setScheduledOpen(null); setThanksMoment(null) }
  const adminAction = (action: AdminAction, key: string) => {
    if(role !== 'Admin')return 'Switch to Admin in the dev bar.'
    const result = administer(world,socialRef.current,viewer,action,key)
    if(!result.ok)return result.error.message
    if (action.kind === 'save_banner' && !result.duplicate && !saveBannerCrop(seedData.banners, action.banner)) {
      setToast('Crop saved for this session. Browser storage is unavailable.')
    }
    commit(result.state)
    return null
  }
  const reset = () => {
    setUtilityOrigin(null)
    const clearedCrops = clearBannerCrops()
    setRestoredCrops({})
    composerDrafts.current.clear()
    setBannerLikes({})
    reactionsRef.current = {}
    saveCommunity(emptyCommunity()); setGroupId(null); setGroupForm(null); setActiveSpace(null); setBarsOff(false); setStandin(null); searchReturn.current = null; setDestination(null); setQuery(''); setSearchKind('All'); setRecent({}); setAttendance({}); setPreferenceOverrides({}); setAdminBannerId(null); setAdminTab('Items'); setRole('Member'); setScreen('home'); setPanel(null); setReactions({}); setVotes({}); setHidden({})
    gifProvider.clearMockRecents()
    setIncomingShown(false); setNewcomerOpen(true); setResetKey(key => key + 1); commit(initialPreviewState()); closeAll(); setToast(clearedCrops ? '' : 'Browser storage could not be cleared.')
  }
  // Works for posts and replies alike: reply ids never clash with post ids.
  const writablePost = (id: string) => { const post = allPosts(world, socialRef.current).find(p => p.id === id || visibleReplies(world, socialRef.current, p, viewer).some(r => r.id === id)); return !!post && canReadPost(world, socialRef.current, post, uid) && !world.groups.some(g => g.id === post.groupId && isClosed(g)) }
  const toggleReaction = (id: string, key: string) => {
    if (!writablePost(id)) { setToast('This group is read only or unavailable.'); return }
    const previous = reactionsRef.current
    const next = toggleKey(previous[uid]?.[id] ?? seedMineFor(id), key)
    reactionsRef.current = { ...previous, [uid]: { ...previous[uid], [id]: next } }
    setReactions(reactionsRef.current)
    commit(recordReaction(world, socialRef.current, viewer, id, next.length > 0))
  }
  const openThread = (postId: string, opener: HTMLElement | null, prefill = '', quoteId?:string) => {
    const post = allPosts(world, socialRef.current).find(item => item.id === postId)
    if (!post || !canReadPost(world, socialRef.current, post, uid)) {
      setToast(post?.lock && canSeePost(world, post, uid) ? `Needs ${post.lock.amount} ${itemNames[post.lock.itemTypeId]} to open.` : 'This post is unavailable.')
      return false
    }
    greetingAnchor.current = null
    setSheet(null); setThread(previous => previous?.postId === postId && previous.quoteId === quoteId && previous.prefill === prefill ? previous : ({ postId, prefill, quoteId, opener, n: (previous?.n ?? 0) + 1 })); return true }
  const openSheet = (kind: 'thanks' | 'challenge') => (postId: string, opener: HTMLElement | null) => setSheet({ kind, postId, opener })
  // Say hi and Wish well add their emoji and open the thread. Say hi arrives with "Welcome, {first name}!" in the box. Challenge closed opens the replies.
  const autoAction = (postId: string, opener: HTMLElement | null) => {
    const post = allPosts(world, socialRef.current).find(item => item.id === postId)
    if (!post?.auto) return
    const key = post.auto.kind === 'new_member' ? '👋' : post.auto.kind === 'birthday' ? '🎂' : null
    if (key && !mineFor(postId).includes(key)) toggleReaction(postId, key)
    openThread(postId, opener, post.auto.kind === 'new_member' ? sayHiPrefill(post) : '')
    if(opener && ['new_member','birthday'].includes(post.auto.kind)) greetingAnchor.current = {node:opener,top:opener.getBoundingClientRect().top}
  }
  const posts = allPosts(world, social)
  const threadPost = thread ? posts.find(post => post.id === thread.postId && canReadPost(world,social,post,uid)) : undefined
  const sheetPost = sheet ? posts.find(post => post.id === sheet.postId && canReadPost(world,social,post,uid)) : undefined
  // Close invalidated overlays so restoring access cannot reopen them.
  if (thread && !threadPost) {
    setThread(null)
    setDetailSuspended(false)
  }
  if (sheet && !sheetPost) setSheet(null)
  const sendReply = (body: string, photos: number, quotedReplyId: string | null, requestId: string, gif?: GifItem): ActionError | null => {
    if (!thread) return null
    const result = createReply(world, socialRef.current, { requestId, postId: thread.postId, viewer, body, photos, quotedReplyId, gif })
    if (!result.ok) return result.error
    if (!result.duplicate) rememberSentGif(gif, uid)
    commit(markInboxDone(result.state, uid, inboxFor(world, result.state, viewer).filter(row => row.postId === thread.postId && row.needsAction).map(row => row.id))); return null
  }
  const sendThanks = (line: string, coins: number, requestId: string, gif?: GifItem): ActionError | null => {
    if (!sheet || !sheetPost?.thanks) return null
    const result = joinThanks(world, socialRef.current, { requestId, postId: sheet.postId, uid, line, coins, gif })
    if (!result.ok) return result.error
    if (!result.duplicate) rememberSentGif(gif, uid)
    commit(result.state); setSheet(null)
    const to = firstName(data.people.find(person => person.uid === sheetPost.thanks!.toUid)?.displayName ?? 'them')
    setThanksMoment(to)
    setToast(coins > 0 ? `You said thanks. ${coins} X-Coins went to ${to}.` : 'You said thanks.')
    return null
  }
  // The + composer. The service checks everything again (role, balance, limits, request key); the sheet only asks.
  const sendPost = (input: Omit<PostInput, 'requestId' | 'viewer'>, requestId: string): ActionError | null => {
    if (composer?.editingId) {
      const result=saveUnpublished(world,socialRef.current,viewer,composer.editingId,input)
      if(!result.ok)return result.error
      commit(result.state);setComposer(null);setScheduledOpen({opener:composer.opener});setToast('Scheduled post updated.');return null
    }
    const result = createPost(world, socialRef.current, { ...input, requestId, viewer })
    if (!result.ok) return result.error
    if (composer?.draftKey) composerDrafts.current.delete(composer.draftKey)
    if (!result.duplicate && !result.data.scheduled) rememberSentGif(input.gif, uid)
    if (!result.data.scheduled && input.groupId) {
      const group=liveGroups(seedData.groups,communityRef.current).find(g=>g.id===input.groupId)
      if(group)saveCommunity({...communityRef.current,groups:{...communityRef.current.groups,[group.id]:{...group,hasNewFor:[...new Set([...group.hasNewFor,...group.memberUids.filter(id=>id!==uid&&!group.mutedUids?.includes(id))])]}}})
    }
    commit(composer?.draftId ? {...result.state,drafts:result.state.drafts.filter(post=>post.id!==composer.draftId)} : result.state); searchReturn.current = null; setSearchDepth(0); setDetailStack([]); setScreen(composer?.initialGroupId && input.groupId === composer.initialGroupId ? 'group' : 'home'); setComposer(null); setPostedTick(tick => tick + 1); scrollRef.current?.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    const thanked = input.addOn.kind === 'thanks' ? firstName(data.people.find(person => person.uid === (input.addOn as { toUid: string }).toUid)?.displayName ?? 'them') : ''
    if(input.addOn.kind==='thanks')setThanksMoment(thanked)
    setToast(result.data.scheduled ? 'Scheduled. Find it in Your menu, Scheduled posts.' : input.addOn.kind === 'thanks' && input.addOn.coins > 0 ? `Thanks sent. ${input.addOn.coins} X-Coins went to ${thanked}.` : 'Posted.')
    return null
  }
  const postScheduledNow = (postId: string, requestId: string): ActionError | null => {
    const waiting = socialRef.current.scheduled.find(p=>p.post.id===postId)
    if(waiting?.post.groupId && !world.groups.some(g=>g.id===waiting.post.groupId && g.memberUids.includes(uid) && !isClosed(g)))return { code:'closed',message:'Join an open group before publishing this scheduled post.',retryable:false }
    const result = publishScheduled(socialRef.current, { requestId, uid, postId })
    if (!result.ok) return result.error
    if (!result.duplicate) rememberSentGif(waiting?.post.gif, uid)
    commit(result.state); navigate('home'); setIncomingShown(true); setPostedTick(tick => tick + 1); setToast('Posted.'); return null
  }
  const cancelScheduledPost = (postId: string): ActionError | null => {
    const result = cancelScheduled(socialRef.current, { uid, postId })
    if (!result.ok) return result.error
    commit(result.state); setToast('Scheduled post deleted.'); return null
  }
  const sendChallenge = (text: string, photo: boolean, requestId: string): { ok: true; data: ChallengeResult } | { ok: false; error: ActionError } => {
    if (!sheet) return { ok: false, error: { code: 'not_found', message: 'This challenge is gone.', retryable: false } }
    const result = takeChallenge(world, socialRef.current, { requestId, postId: sheet.postId, uid, text, photo })
    if (!result.ok) return result
    commit(result.state); return { ok: true, data: result.data }
  }

  const enterSpace = (id: string, opener: HTMLElement | null) => {
    const space = data.spaces.find(space => space.id === id)
    if (!space) return
    if (!space.available) { if (opener) setStandin({ id, name: space.name, opener }); return }
    const scroll = screen === 'hub' ? scrollRef.current?.scrollTop ?? 0 : 0
    setBarsNotice(false); setToast(''); setPanel(null); setDestination(null); setDetailStack([]); setThread(null); setActiveSpace({ id, opener, scroll }); setBarsOff(space.opensWith === 'bars_off')
    requestAnimationFrame(() => { scrollRef.current?.scrollTo({ top: 0 }); document.getElementById('main')?.focus({ preventScroll: true }) })
  }
  const leaveSpace = () => {
    const previous = activeSpace
    navigate('hub')
    requestAnimationFrame(() => { scrollRef.current?.scrollTo({ top: previous?.scroll ?? 0 }); if (previous?.opener?.isConnected) previous.opener.focus({ preventScroll: true }); else document.getElementById('main')?.focus({ preventScroll: true }) })
  }
  const saveDetails = (details: ShippingDetails) => {
    const result = saveShipping(world, socialRef.current, viewer, details)
    if (!result.ok) return result.error.message
    commit(result.state); return null
  }
  const sendSpace = (input: Omit<SpaceSubmission, 'id' | 'uid' | 'status'>, requestId: string) => {
    const result = submitSpace(world, socialRef.current, viewer, input, requestId)
    if (!result.ok) return result.error.message
    commit(result.state); setToast('Submission saved for engineer review (simulated). No app connected.'); return null
  }
  const eventRows: InboxItem[] = accessibleEvents.filter(e => going[e.id] && Date.parse(e.startsAt)-3600000 <= DEMO_NOW).map(e => ({ id: `event-${e.id}-${uid}`, uid, kind: 'event', actorUids: [], eventId: e.id, text: `${e.title} · You’re in. Starts ${new Intl.DateTimeFormat('en',{ timeZone:zone, dateStyle:'medium',timeStyle:'short' }).format(new Date(e.startsAt))} (${zone}).`, publishedAt: new Date(Date.parse(e.startsAt)-3600000).toISOString(), needsAction:false }))
  const invitations = eventInvitations(accessibleEvents, data.groups, viewer, going, social.inboxDone[uid] ?? [], zone)
  const inboxRows = visibleNotifications([...inboxFor(world, social, viewer), ...eventRows, ...invitations], preferences).sort((a,b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  const unreadCount = inboxAttentionCount(inboxRows, social.inboxRead[uid] ?? [])
  const openInboxItem = (row: InboxItem, opener: HTMLElement) => {
    commit(markInboxRead(socialRef.current, uid, [row.id]))
    if (row.kind === 'event') { navigate('calendar');setSelectedEventId(row.eventId) }
    else if (row.kind === 'reward') openLedger(opener)
    else if (row.kind === 'trophy') openProfile(uid, opener, true)
    else if (row.postId) openThread(row.postId, opener)
  }
  const replyInbox = (row: InboxItem, body: string, requestId: string, gif?: GifItem): string | null => {
    if (!row.postId) return 'This post is unavailable.'
    const result = createReply(world, socialRef.current, { requestId, postId: row.postId, viewer, body: mentionsToTokens(body, data.people), photos: 0, quotedReplyId: row.replyId ?? null, gif })
    if (!result.ok) return result.error.message
    if (!result.duplicate) rememberSentGif(gif, uid)
    commit(markInboxDone(result.state, uid, [row.id])); return null
  }
  const searchResults = searchDemo(data, world, social, uid, query, { ...balance, candy_cane: canes })
  const openResult = (result: SearchResult, opener: HTMLElement) => {
    setRecent(previous => ({...previous, [uid]: rememberSearch(previous[uid] ?? [], query)}))
    if (result.kind === 'People') openProfile(result.id, opener)
    else if (result.kind === 'Posts') { if (result.title === 'Say hi') autoAction(result.id, opener); else openThread(result.id, opener) }
    else if (result.kind === 'Groups') openGroup(result.id)
    else if (result.kind === 'Events') { navigate('calendar');setSelectedEventId(result.id) }
    else if (result.kind === 'Spaces') enterSpace(result.id, opener)
    else setDestination({ result, opener })
  }
  const profileIndex = detailStack.findLastIndex((d, i) => d.kind === 'profile' && (screen !== 'search' || i >= searchDepth))
  const profilePage = profileIndex >= 0
  useLayoutEffect(() => {
    if (screen === 'group') scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [screen, groupId])
  useLayoutEffect(() => {
    const top = returnScroll.current
    if (top === null) return
    returnScroll.current = null
    scrollRef.current?.scrollTo({ top, behavior: 'instant' })
  }, [utilityOrigin])
  useMobileBars({ shell:shellRef, scroller:scrollRef, header:headerRef, bottom:bottomRef, space:spaceChromeRef,
    pageKey:`${landing}:${screen}:${activeSpace?.id ?? ''}:${barsOff}:${role}:${resetKey}:${detailStack.length}:${ordersOpen !== null}:${searchOverlay}` })
  const detailActive = (index: number) => !detailSuspended && index === detailStack.length - 1 && (screen !== 'search' || index >= searchDepth)
  const detailPost = (postId: string, opener: HTMLElement) => { if (openThread(postId, opener)) setDetailSuspended(true) }

  const activeGroup = data.groups.find(g => g.id === groupId)
  const openGroup = (id: string) => {
    const group = data.groups.find(g => g.id === id); if (!group) return
    const read = changeGroup(data.people,group,uid,'read')
    if (typeof read !== 'string') saveCommunity({ ...communityRef.current, groups: { ...communityRef.current.groups, [id]: read } })
    navigate('group'); setGroupId(id)
  }
  const groupAction = (group: typeof data.groups[number], action: GroupAction, target?: string) => {
    const latest = liveGroups(seedData.groups,communityRef.current).find(g=>g.id===group.id); if(!latest)return
    const next = changeGroup(data.people,latest,uid,action,target)
    if (typeof next === 'string') { setToast(next); return }
    saveCommunity({ ...communityRef.current, groups: { ...communityRef.current.groups, [group.id]: next } })
    if (action === 'goal' && !isClosed(latest)) {
      const id=`goal-${group.id}`
      commit({ ...socialRef.current, posts: [...socialRef.current.posts, { id, type:'auto', authorUid:'nxtu', groupId:group.access === 'invite_only' ? group.id : null, body:'', publishedAt:new Date(DEMO_NOW+1000).toISOString(), edited:false,replyCount:0,reactionCounts:{high_five:0,heart:0,check:0},photos:0,linkPreview:null, auto:{kind:'group_goal',refId:group.id,headline:`${group.name} reached its goal`,detail:group.goal??'',buttonText:'See the group',countLine:null} }] })
    }
    if(action==='remove')navigate('groups')
    if(action!=='read')setToast(action === 'invite' ? 'Invitation saved (simulated). Switch to that persona to join.' : action==='remove_post' ? 'Group post removed for this session.' : 'Group updated.')
  }
  const saveGroupDraft = (draft: GroupDraft) => {
    const existing=groupForm?.id ? liveGroups(seedData.groups,communityRef.current).find(g=>g.id===groupForm.id) : undefined
    const group=saveGroup(data.people,uid,draft,`g-live-${crypto.randomUUID()}`,existing)
    if(typeof group==='string')return group
    saveCommunity({ ...communityRef.current, groups:{ ...communityRef.current.groups,[group.id]:group } });setGroupForm(null);navigate('group');setGroupId(group.id);return null
  }
  const addEvent = (draft: EventDraft, banner: boolean, announcement?:string|null) => {
    const event=createEvent(data.people,data.groups,uid,draft,`e-live-${crypto.randomUUID()}`)
    if(typeof event==='string')return event
    const currentBanners=bannersFor(data.banners,socialRef.current,world)
    if (banner && !globalEventTarget(event, data.groups)) return 'Private group events stay in their group.'
    if(banner && !viewer.roles.includes('admin'))return 'Only admins can add a banner.'
    let nextSocial=socialRef.current
    if(announcement!==null&&announcement!==undefined){
      const error=eventAnnouncement(data.people,data.groups,uid,event,announcement)
      if(error)return error
      const result=createPost(world,nextSocial,{requestId:`event-announcement-${event.id}`,viewer,groupId:announcement||null,body:`${event.title}\n${draft.about}\n${eventLocal(event.startsAt,zone)} (${zone})`,photos:0,addOn:{kind:'none'},lock:null,putInBanner:false,scheduledFor:null})
      if(!result.ok)return result.error.message
      nextSocial={...result.state,posts:result.state.posts.map(p=>p.id===result.data.ref?{...p,eventId:event.id}:p)}
    }
    saveCommunity({ ...communityRef.current,events:[...communityRef.current.events,event] })
    if(nextSocial!==socialRef.current){commit(nextSocial);setPostedTick(t=>t+1)}
    if(banner)commit({...socialRef.current,banners:[...socialRef.current.banners,{id:`banner-${event.id}`,order:currentBanners.length+1,image:event.image,title:event.title,line:event.about??'',buttonText:'See the event',buttonColor:'purple',tone:'light',dotTone:'dark',lastEditedByUid:uid,lastEditedAt:new Date(DEMO_NOW).toISOString(),eventId:event.id}]})
    setToast('Fictional event created for this session.');return null
  }
  const feedBanners = bannersFor(data.banners, social, world)
  const eventProps = { events:accessibleEvents,groups:data.groups,viewer,people:data.people,profiles:data.profiles,attendance,counts:eventCounts,zone,onToggle:toggleEvent,onAddCalendar:addCalendar,onSpace:enterSpace }
  const hidePost = (id:string) => setHidden(previous=>({...previous,[uid]:[...(previous[uid]??[]),id]}))
  const votePost = (id: string, option: number) => {
    const post = posts.find(post => post.id === id)
    if (!post || !writablePost(id)) { setToast('This poll is unavailable or read only.'); return }
    setVotes(previous => castPollVote(previous, post, uid, option))
  }
  const groupFeed = activeGroup && canReadGroup(activeGroup,viewer) ? posts.filter(p=>p.groupId===activeGroup.id && canSeePost(world,p,uid) && !(hidden[uid]??[]).includes(p.id)).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)) : []
  const devBar = <DevBar source={source} theme={theme} onTheme={setTheme} view={previewView} onView={setPreviewView} role={role} items={items} onRole={next => { setUtilityOrigin(null); setToast(''); setRole(next); setQuery(''); setSearchKind('All'); if(screen === 'admin')setScreen('home'); setAdminBannerId(null); setActiveSpace(null); setBarsOff(false); setStandin(null); searchReturn.current = null; setDestination(null); closeAll() }} onBalance={(id,value)=>{const result=testItemBalance(world,socialRef.current,uid,id,value);if(result.ok)commit(result.state);else setToast(result.error.message)}} onReset={reset} />
  if (landing) return <LandingPage view={previewView} prototypeBar={devBar} onSignIn={() => {
    window.history.pushState(null, '', `${base}/feed`)
    navigate('home')
    setLanding(false)
    window.scrollTo(0, 0)
  }} />
  const suspendedPage = isUtilityScreen(screen) && !activeSpace && !profilePage && !ordersOpen ? utilityOrigin : null
  const threadContent = thread && threadPost && <Thread readOnly={!!threadPost.groupId && data.groups.some(g=>g.id===threadPost.groupId&&isClosed(g))} key={`${thread.postId}-${thread.n}`} post={threadPost} viewer={viewer} people={data.people}
      replies={visibleReplies(world, social, threadPost, viewer)} replyTotal={replyCountFor(social, threadPost, viewer)}
      participants={thanksParticipants(world, social, threadPost)} thanksTotal={thanksView(social, threadPost)?.totalCoins ?? 0}
      initialQuoteId={thread.quoteId} prefill={thread.prefill} returnFocus={thread.opener} mineFor={mineFor} countsFor={countsFor} onReaction={toggleReaction} onClose={() => { setThread(null); setDetailSuspended(false) }} onSend={sendReply} />
  const pageContent = <>
    {detailStack.map((detail, index) => detail.kind === 'profile' ? <div key={`${index}-${detail.uid}`} hidden={index !== profileIndex || !!ordersOpen}><Profile sourceScroll={detail.sourceScroll} active={detailActive(index)} key={`${index}-${detail.uid}`} data={data} world={world} state={social} person={data.people.find(person => person.uid === detail.uid)!} viewer={viewer} items={items} opener={detail.opener} startTrophies={detail.trophies}
      onClose={() => setDetailStack(stack => stack.slice(0, -1))} onSettings={openSettings} onLedger={openLedger} onPost={detailPost} onNotice={setToast} onSearch={(text, opener) => beginSearch(text, 'All', opener)}
      onThank={(toUid, opener) => { setDetailStack(stack => screen === 'search' ? stack.slice(0, searchDepth) : []); openFreshComposer(opener, {initialThanksUid:toUid}) }} /></div> : null)}
    {ordersOpen && <OrdersSheet key={uid} data={data} world={world} state={social} viewer={viewer} opener={ordersOpen.opener} onClose={() => setOrdersOpen(null)} onSave={saveDetails} />}
<div hidden={profilePage || !!ordersOpen}>
          {activeSpace && <Space key={`${activeSpace.id}-${uid}-${resetKey}`} id={activeSpace.id} data={data} world={world} state={social} viewer={viewer} held={balance.xcoin} onSave={saveDetails} onLedger={openLedger} onOrders={opener => setOrdersOpen({ opener })} onSpend={(itemId, requestId) => {
            const result = requestSpaceSpend(world, socialRef.current, { viewer, spaceId: activeSpace.id, itemId, requestId, confirmed: true })
            if (!result.ok) return { ok: false, message: result.error.message }
            commit(result.state); return { ok: true, data: result.data }
          }} />}
          <div hidden={!!activeSpace}>
          {screen === 'admin' && role === 'Admin' && isAdmin(world,viewer) && <Admin key={`${uid}-${resetKey}`} world={world} state={social} viewer={viewer} tab={adminTab} onTab={setAdminTab} onAction={adminAction} initialBannerId={adminBannerId} onClearBanner={()=>setAdminBannerId(null)}/>}
          {screen === 'groups' && <GroupsDirectory groups={data.groups} viewer={viewer} onOpen={openGroup} onAction={groupAction} onStart={opener=>setGroupForm({opener})} onBack={()=>navigate('hub')} />}
          {screen === 'group' && activeGroup && <GroupDetail key={`${groupId}-${uid}`} group={activeGroup} viewer={viewer} people={data.people} onBack={()=>navigate('groups')} onAction={(action,target)=>groupAction(activeGroup,action,target)} onEdit={opener=>setGroupForm({id:activeGroup.id,opener})} onNotice={setToast} onCompose={opener=>openFreshComposer(opener, {initialGroupId:activeGroup.id})} events={<EventList {...eventProps} events={accessibleEvents.filter(e=>e.groupId===activeGroup.id)} />}>
            <ul className="flex flex-col gap-4" aria-label="Group feed">{groupFeed.map(post=><li key={post.id}><PostCard profiles={data.profiles} itemIcons={Object.fromEntries(data.itemTypes.map(i=>[i.id,i.icon]))} post={post} viewer={viewer} people={data.people} groups={data.groups} balance={balance} canes={canes} itemNames={itemNames} mine={mineFor(post.id)} counts={countsFor(post)} pollVotes={pollVotesFor(post.id)} vote={votes[uid]?.[post.id]??null} social={postSocial(world,social,post,viewer,countsFor(post))} onReaction={toggleReaction} onVote={votePost} onHide={hidePost} onNotice={setToast} onOpenThread={openThread} onSayThanks={openSheet('thanks')} onTakeChallenge={openSheet('challenge')} onAutoAction={autoAction} onRemove={()=>groupAction(activeGroup,'remove_post',post.id)} /></li>)}</ul>{!groupFeed.length&&<p className="rounded-2xl border border-line bg-card p-5 text-sm text-muted">No posts yet. Start the conversation.</p>}
          </GroupDetail>}
          {screen === 'search' && <Search overlay={searchOverlay} onNotice={setToast} data={data} query={query} kind={searchKind} results={searchResults} recent={recent[uid] ?? []} onDismissRecent={term => setRecent(previous => ({...previous, [uid]: (previous[uid] ?? []).filter(value => value !== term)}))} onQuery={value => { setQuery(value); if (!value.trim() && searchOverlay) setSearchKind('All') }} onKind={setSearchKind} onOpen={openResult} onBack={backSearch} />}
          <div hidden={screen !== 'home'}><Home active={screen === 'home' && !activeSpace && !profilePage && !ordersOpen} key={resetKey} data={data} viewer={viewer} balance={balance} canes={canes} itemNames={itemNames} hidden={hidden[uid] ?? []} votes={votes[uid] ?? {}}
            incomingShown={incomingShown} newcomerOpen={newcomerOpen} scrollRef={scrollRef} pollVotesFor={pollVotesFor} mineFor={mineFor} countsFor={countsFor}
            world={world} social={social} onOpenThread={(postId, opener) => openThread(postId, opener)} onSayThanks={openSheet('thanks')} onTakeChallenge={openSheet('challenge')} onAutoAction={autoAction}
            onReaction={toggleReaction}
            onVote={votePost}
            onHide={postId => setHidden(previous => ({ ...previous, [uid]: [...(previous[uid] ?? []), postId] }))}
            onShowIncoming={showIncoming} onToggleNewcomer={() => setNewcomerOpen(open => !open)}
            banners={feedBanners} postedTick={postedTick} bannerEditor={inlineBannerId && role==='Admin' && feedBanners.some(b=>b.id===inlineBannerId) ? <BannerForm inline key={inlineBannerId} banner={feedBanners.find(b=>b.id===inlineBannerId)!} create={false} opener={null} world={world} state={social} onClose={()=>setInlineBannerId(null)} onSave={banner=>{const error=adminAction({kind:'save_banner',banner,create:false},crypto.randomUUID());if(!error)setInlineBannerId(null);return error}}/> : null} onCompose={opener => { setThread(null); setSheet(null); openFreshComposer(opener) }} /></div>
          <div hidden={screen !== 'hub'}><Hub active={screen === 'hub' && !activeSpace} key={`${uid}-${resetKey}`} data={data} viewer={viewer} state={social} onSpace={enterSpace} onPeople={() => beginSearch('', 'People')} onGroups={() => navigate('groups')} onTrophies={opener => openProfile(uid, opener, true)} onNotice={setToast} onSubmit={sendSpace} /></div>
          </div>
        </div>
  </>

  return <EmojiLibraryProvider key={resetKey} isAdmin={viewer.roles.includes('admin')}><RewardNavigation.Provider value={role==='Admin'?(postId,opener)=>{setThread(null);setSheet({kind:'reward',postId,opener})}:null}><AdminNavigation.Provider value={role === 'Admin' ? id=>{if(id){setInlineBannerId(id)}else{setInlineBannerId(null);navigate('admin');setAdminTab('Banners');setAdminBannerId(null)}} : null}><BannerNavigation.Provider value={(banner,opener)=>{
    const t=banner.target ?? (banner.eventId ? {kind:'event',value:banner.eventId} : banner.postId ? {kind:'post',value:banner.postId} : null)
    if(t?.kind==='event'){navigate('calendar');setSelectedEventId(t.value)}
    else if(t?.kind==='post')openThread(t.value,opener)
    else if(t?.kind==='space')enterSpace(t.value,opener)
    else if(t?.kind==='link')setToast(`Opens ${t.value} (simulated). No external page loaded.`)
  }}><EventNavigation.Provider value={id=>{navigate('calendar');setSelectedEventId(id)}}><GroupNavigation.Provider value={openGroup}><ProfileNavigation.Provider value={(personUid, opener) => openProfile(personUid, opener)}><BannerLikes.Provider value={{
    uid, likes: bannerLikes,
    toggle: id => setBannerLikes(previous => ({ ...previous, [id]: toggleKey(previous[id] ?? [], uid) })),
  }}><div className="preview-workspace"><div className={`app-viewport ${previewView==='mobile'?'phone-frame':''}`}><div ref={shellRef} className="app-shell flex flex-col bg-page text-ink" data-ui data-search-overlay={screen === 'search' && searchOverlay && !profilePage && !ordersOpen}>
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-action focus:px-3 focus:py-2 focus:text-on-action">Skip to content</a>
    <div ref={headerRef} className="shell-header-slot" hidden={!!activeSpace && barsOff}><TopBar onSignOut={() => window.location.replace(import.meta.env.BASE_URL)} draftCount={draftsFor(social,uid).length} onDrafts={opener=>setScheduledOpen({opener,tab:'drafts'})} onVault={opener => enterSpace('vault', opener)} onOrders={opener => { setPanel(null); setOrdersOpen({ opener }) }} query={query} onSearch={text => beginSearch(text, screen === 'search' ? searchKind : 'All', undefined, true)} onSettings={openSettings} unreadCount={unreadCount} onProfile={opener => openProfile(uid, opener)} onLedger={openLedger} person={viewer} items={items} screen={screen} panel={panel} onPanel={setPanel} onNavigate={navigate} onToggleUtility={toggleUtility}
      scheduledCount={scheduledFor(social, uid).length} onScheduled={opener => setScheduledOpen({ opener })} /></div>
    {activeSpace && !ordersOpen && <div ref={spaceChromeRef} className="space-chrome-slot">
      <div className={`space-bar ${barsOff ? 'space-bar-compact' : ''}`}>
        <button type="button" onClick={leaveSpace} aria-label={`Back to Hub from ${data.spaces.find(space => space.id === activeSpace.id)?.name}`} className="space-back">‹ {data.spaces.find(space => space.id === activeSpace.id)?.name}</button>
        <button type="button" aria-label={barsOff ? 'Show NXTU bars' : 'Hide NXTU bars'} onClick={() => { setBarsOff(value => !value); setBarsNotice(barsOff) }} className="space-bars-toggle">{barsOff ? 'X · Bars on' : 'Bars off'}</button>
      </div>
      {barsNotice && !barsOff && <p role="status" className="space-bars-notice">Bars are back. Tap Bars off to hide them, or ‹ to leave.</p>}
    </div>}
    <div className="shell-content flex min-h-0 flex-1">
    <div ref={scrollRef} data-scroll-screen={activeSpace?.id ?? screen} className="app-scroll min-h-0 min-w-0 flex-1 overflow-y-auto">
      <div className={`app-layout mx-auto flex w-full max-w-[1280px] gap-6 px-4 py-4 lg:px-6 lg:py-5 ${screen==='calendar'&&!activeSpace?'calendar-layout':screen==='home'&&!activeSpace&&!profilePage&&!ordersOpen?'feed-layout':''}`}>
        {(!activeSpace || ordersOpen) && <SideNav
          profileActive={profilePage || !!ordersOpen}
          trophiesActive={profilePage && !ordersOpen && !!detailStack[profileIndex]?.trophies}
          peopleActive={screen === 'search' && !searchOverlay && searchKind === 'People'}
          onPeople={opener => beginSearch('', 'People', opener)}
          onTrophies={opener => {
            if (!profilePage || !detailStack[profileIndex]?.trophies || ordersOpen) {
              setOrdersOpen(null)
              openProfile(uid, opener, true)
            }
          }}
          screen={screen} onNavigate={navigate} groups={data.groups} uid={uid} quickLinks={data.quickLinks} onGroup={openGroup} />}
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
          <Activity mode={suspendedPage ? 'hidden' : 'visible'}>{suspendedPage?.content ?? pageContent}</Activity>
          {screen === 'calendar' && !profilePage && !ordersOpen && !activeSpace && <CalendarView scheduled={scheduledFor(social,uid)} onScheduled={()=>setScheduledOpen({opener:document.activeElement as HTMLElement})} key={`${uid}-${selectedEventId??'calendar'}`} initialEventId={selectedEventId} {...eventProps} preferences={preferences} onPreference={value=>changePreference('allEventsToGoogle',value)} onCreate={addEvent} />}
          <div hidden={screen !== 'inbox' || !!activeSpace || profilePage || !!ordersOpen}><Inbox viewerUid={uid} key={`${uid}-${resetKey}`} balances={balance} eventCounts={eventCounts} eventGoing={going} rows={inboxRows} done={social.inboxDone[uid] ?? []} read={social.inboxRead[uid] ?? []} people={data.people} itemNames={itemNames} onRead={ids => commit(markInboxRead(socialRef.current, uid, ids))} onLedger={openLedger} onOpen={openInboxItem} onReply={replyInbox} onRespond={(row,wantsGoing) => { if (row.eventId && !!going[row.eventId] !== wantsGoing) toggleEvent(row.eventId); commit(markInboxDone(socialRef.current,uid,[row.id])) }} /></div>
        </main>
        {feedEvents.length > 0 && <aside aria-label="Up next" hidden={!!(activeSpace || thread || profilePage || ordersOpen || screen !== 'home')} className="feed-rail sticky top-0 shrink-0 self-start"><UpNext timeZone={zone} events={feedEvents} going={going} eventCounts={eventCounts} onToggle={toggleEvent} onOpenCalendar={() => navigate('calendar')} /></aside>}
      </div>
    </div>
    <Activity mode={suspendedPage && !thread ? 'hidden' : 'visible'}>
      {suspendedPage && !thread ? suspendedPage.threadContent : threadContent}
    </Activity>
    </div>
    {sheet && sheetPost && sheet.kind === 'thanks' && <ThanksSheet viewer={viewer} post={sheetPost} people={data.people} held={balance.xcoin} returnFocus={sheet.opener} onClose={() => setSheet(null)} onSend={sendThanks} />}
    {sheet && sheetPost && sheet.kind === 'reward' && role==='Admin' && <RewardSheet post={sheetPost} items={data.itemTypes} opener={sheet.opener} onClose={()=>setSheet(null)} onSave={adminAction}/>}
    {sheet && sheetPost && sheet.kind === 'challenge' && <ChallengeSheet itemIcons={Object.fromEntries(data.itemTypes.map(i=>[i.id,i.icon]))} viewer={viewer} canSubmit={canSubmitChallenge(world,social,sheetPost,uid)} replies={visibleReplies(world,social,sheetPost,viewer)} onDiscuss={replyId=>openThread(sheetPost.id,sheet.opener,'',replyId)} post={sheetPost} people={data.people} itemNames={itemNames} returnFocus={sheet.opener} onClose={() => setSheet(null)} onSend={sendChallenge} />}
    {groupForm && <GroupForm group={data.groups.find(g=>g.id===groupForm.id)} tags={[...new Set(data.profiles.flatMap(p=>p.into))]} opener={groupForm.opener} onClose={()=>setGroupForm(null)} onSave={saveGroupDraft} />}
    {composer && <Composer draft={composer.draft} onDraftChange={composer.rememberDraft} onSaveDraft={composer.draftId ? input=>{const result=saveUnpublished(world,socialRef.current,viewer,composer.draftId!,input,true);if(!result.ok)return result.error;commit(result.state);setComposer(null);setScheduledOpen({opener:composer.opener,tab:'drafts'});setToast('Saved to drafts.');return null} : undefined} initialPost={composer.editingId ? social.scheduled.find(item=>item.post.id===composer.editingId)?.post : social.drafts.find(post=>post.id===composer.draftId)} initialSchedule={social.scheduled.find(item=>item.post.id===composer.editingId)?.scheduledFor} editingScheduled={!!composer.editingId} initialGroupId={composer.initialGroupId} initialThanksUid={composer.initialThanksUid} viewer={viewer} people={data.people} profiles={data.profiles} groups={data.groups} items={data.itemTypes.map(item => ({ id: item.id, name: item.name }))} held={balance.xcoin}
      returnFocus={composer.opener} onClose={() => setComposer(null)} onSend={sendPost} />}
    {scheduledOpen && <ScheduledSheet initialTab={scheduledOpen.tab} drafts={draftsFor(social,uid)} onEdit={(postId,draft)=>{setScheduledOpen(null);setComposer({opener:scheduledOpen.opener,...(draft?{draftId:postId}:{editingId:postId})})}}
      onSaveDraft={postId=>{const result=scheduledToDraft(socialRef.current,{uid,postId});if(!result.ok)return result.error;commit(result.state);setToast('Saved to drafts.');return null}}
      onReschedule={(postId,scheduledFor)=>{const result=reschedulePost(socialRef.current,{uid,postId,scheduledFor});if(!result.ok)return result.error;commit(result.state);setToast('Post rescheduled.');return null}}
      items={scheduledFor(social, uid)} people={data.people} returnFocus={scheduledOpen.opener} onClose={() => setScheduledOpen(null)} onPostNow={postScheduledNow} onDelete={cancelScheduledPost} />}

    {detailStack.map((detail, index) => detail.kind === 'profile' ? null : detail.kind === 'ledger' ? <Ledger active={detailActive(index)} key={`${index}-ledger`} people={data.people} state={social} viewer={viewer} ownerUid={uid} itemNames={itemNames} opener={detail.opener} onClose={() => setDetailStack(stack => stack.slice(0, -1))} onPost={detailPost} /> : <Settings key={`${index}-settings`} active={detailActive(index)} theme={theme} preferences={preferences} opener={detail.opener} onClose={() => setDetailStack(stack => stack.slice(0, -1))} onTheme={setTheme} onPreference={changePreference} />)}
    {standin?.id === 'standin-1' && <SantaShippingSheet key={uid} world={world} state={social} viewer={viewer} opener={standin.opener} onClose={() => setStandin(null)}
      onSave={details => {
        const result = saveSantaShipping(world,socialRef.current,viewer,details)
        if (!result.ok) return result.error.message
        commit(result.state)
        return null
      }} />}
    {standin && standin.id !== 'standin-1' && <Sheet title={standin.name} returnFocus={standin.opener} onClose={() => setStandin(null)}><p className="text-sm leading-6">{data.spaces.find(s=>s.name===standin.name)?.fictionalSubmission ? `${standin.name} is an approved fictional preview. No app is connected and no data access is granted.` : `${standin.name} is a real X-Team Space. It isn’t part of this prototype.`}</p></Sheet>}
    {thanksMoment&&<ThanksMoment name={thanksMoment} onClose={()=>setThanksMoment(null)}/>}
    {screen==='home' && !activeSpace && !profilePage && !ordersOpen && !detailStack.length && <MobileComposeKey onCompose={opener => openFreshComposer(opener)} />}
    {toast && <Toast key={toastState.id} message={toast} />}
    <div ref={bottomRef} className="shell-bottom-slot" hidden={(!!activeSpace && barsOff) || (screen === 'search' && searchOverlay && !profilePage && !ordersOpen)}><BottomNav unreadCount={unreadCount} screen={profilePage && detailStack[profileIndex]?.trophies ? 'hub' : screen === 'groups' || screen === 'group' || (screen === 'search' && !searchOverlay) ? 'hub' : screen} onNavigate={next => next === 'inbox' ? toggleUtility(next) : navigate(next)} /></div>
  </div></div>
    {devBar}
  </div></BannerLikes.Provider></ProfileNavigation.Provider></GroupNavigation.Provider></EventNavigation.Provider></BannerNavigation.Provider></AdminNavigation.Provider></RewardNavigation.Provider></EmojiLibraryProvider>
}
