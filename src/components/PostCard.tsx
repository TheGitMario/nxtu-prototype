import { ReportNavigation } from './reportNavigation'
import { postUrl } from '../services/routes'
import { isAdministrator } from '../services/permissions'
import { publicAssetUrl } from '../services/publicAssetUrl'
import GifAttachment from './GifAttachment'
import PostMenu from './PostMenu'
import { PostAdminNavigation, RewardNavigation } from './adminNavigation'
import { galleryArtwork } from '../services/visualAssets.ts'
import { EventNavigation } from './eventNavigation'
import { isClosed } from '../services/community.ts'
import { GroupNavigation } from './groupNavigation.ts'
import { useContext, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import type { Balance, Group, Person, Post, Profile } from '../types.ts'
import { itemAmount, firstName, lockState, pollOpen, pollPercentages, relativeTime, thanksContributors } from '../services/feedLogic.ts'
import type { PostSocial } from '../services/socialState.ts'
import Body from './Body.tsx'
import Avatar from './Avatar'
import BrandMark from './BrandMark'
import ItemIcon from './ItemIcon'
import { XTeamerMini } from './XTeamerCard'
import PersonLink from './PersonLink.tsx'
import { DotsIcon, LockIcon, PollIcon, ChallengeIcon, FlagIcon, CloseIcon, LinkIcon, EditIcon, TrashIcon, GiftIcon, PhotoIcon, CheckIcon, HeartIcon } from './icons.tsx'
import ReactionBar from './Reactions.tsx'
import { useReactionBurst } from './useReactionBurst'
import { useDismiss } from './useDismiss.ts'

const later = 'Opens in a later build'
const tab = { thanks: 'bg-gold text-on-gold', challenge: 'bg-action text-on-action', poll: 'bg-purple text-on-purple', locked: 'bg-action text-on-action', question: 'question-tab' }

export interface PostCardProps {
  profiles?: Profile[]
  /** Name of the Space the post came from, shown as “posted in …”. */
  spaceName?: string
  post: Post; viewer: Person; people: Person[]; groups: Group[]; balance: Balance; canes: number; itemIcons?:Record<string,string>; itemNames: Record<string, string>
  mine: string[]; counts: Record<string, number>; pollVotes: number[]; vote: number | null; social: PostSocial
  onRemove?(): void
  onReaction(postId: string, key: string): void; onVote(postId: string, option: number): void; onHide(postId: string): void; onNotice(text: string): void
  /** Open the thread, or a sheet. The element that opened it gets focus back when it closes. */
  onOpenThread(postId: string, opener: HTMLElement | null): void
  onSayThanks(postId: string, opener: HTMLElement | null): void
  onTakeChallenge(postId: string, opener: HTMLElement | null): void
  onAutoAction(postId: string, opener: HTMLElement | null): void
}

function PhotoCarousel({ count,urls }: { count: number;urls?:string[] }) {
  const [index, setIndex] = useState(0)
  return <div className="relative mt-3">
    <div className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto" onScroll={event => setIndex(Math.round(event.currentTarget.scrollLeft / Math.max(1, event.currentTarget.clientWidth)))}>
      {Array.from({ length: count }, (_, i) => <div key={i} role="img" aria-label={`${urls?.[i]?.startsWith('data:')?'Attached photo':'Demo image'} ${i + 1} of ${count}`} style={{backgroundImage:`url(${publicAssetUrl(urls?.[i]??galleryArtwork[i % galleryArtwork.length])})`}} className="demo-art grid aspect-[4/3] w-full shrink-0 snap-center place-items-center bg-line-soft font-label text-[10px] uppercase tracking-wider text-muted">{!urls?.[i]?.startsWith('data:')&&<span className="rounded bg-black/70 px-2 py-1 text-white">Demo artwork {i + 1}</span>}</div>)}
    </div>
    {count > 1 && <span className="absolute right-2 top-2 bg-action px-2 py-0.5 font-label text-[10px] text-on-action">{index + 1} / {count}</span>}
  </div>
}

/** “20 X-Coins once each”, “Weekly, up to 100 each”. */
function rewardRule(reward: NonNullable<Post['reward']>): string {
  const frequency = reward.frequency === 'max_amount' ? 'always' : reward.frequency ?? 'once'
  const often = frequency === 'once' ? 'Once each.' : frequency === 'always' ? 'Every time.' : `${frequency[0].toUpperCase() + frequency.slice(1)}.`
  return reward.maxAmount != null && frequency !== 'once' ? `${often.slice(0, -1)}, up to ${reward.maxAmount} each.` : often
}

export default function PostCard(props: PostCardProps) {
  const { post, viewer, people, groups, balance, canes, itemNames, mine, counts, pollVotes, vote, social, onReaction, onVote, onHide, onNotice, onOpenThread, onSayThanks, onTakeChallenge, onAutoAction } = props
  const onReward = useContext(RewardNavigation)
  const postAdmin = useContext(PostAdminNavigation)
  const onEvent = useContext(EventNavigation)
  const onGroup = useContext(GroupNavigation)
  const nameOf = (uid: string) => uid === 'nxtu' ? 'NXTU' : people.find(person => person.uid === uid)?.displayName ?? 'Someone'
  const group = post.groupId ? groups.find(item => item.id === post.groupId) : undefined
  const readOnly = !!group && isClosed(group)
  const lock = post.lock ? lockState(post.lock, balance, canes) : null
  const locked = lock !== null && !lock.open
  const isAdmin = isAdministrator(viewer)
  const isOwn = post.authorUid === viewer.uid
  const bodyRef = useRef<HTMLParagraphElement>(null)
  const { pulse: votePulse, play: playVote } = useReactionBurst(320)
  const recentVote = useRef<{ uid: string; option: number } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [clamped, setClamped] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const replyRef = useRef<HTMLButtonElement>(null)
  const menuRef = useDismiss(menuOpen, () => setMenuOpen(false))
  const thanks = post.thanks && social.thanks ? { recipient: post.thanks.toUid, view: social.thanks } : null
  const sharedThanks = !!thanks?.view.joinCount
  const showBody = post.body !== '' && !locked
  const canSubmitAgain = !!post.reward && post.reward.frequency !== undefined && post.reward.frequency !== 'once' && social.canSubmit !== false

  useEffect(() => {
    const el = bodyRef.current
    if (!el || expanded) return
    const check = () => setClamped(el.scrollHeight > el.clientHeight + 1)
    check()
    const observer = new ResizeObserver(check)
    observer.observe(el)
    return () => observer.disconnect()
  }, [expanded, showBody, post.body, sharedThanks])

  const kind = post.lock ? 'locked' : post.type === 'thanks' || post.type === 'challenge' || post.type === 'poll' ? post.type : post.question ? 'question' : null
  const frame = post.lock ? (locked ? 'border-2 border-frame striped' : 'border-2 border-frame bg-card')
    : post.type === 'thanks' ? 'border-2 border-gold bg-gold-bg'
    : post.type === 'challenge' ? 'border-2 border-frame bg-card'
    : post.type === 'poll' ? 'border-2 border-purple bg-card' : 'border border-line bg-card'
  const tabLabel = post.lock ? (locked ? 'Locked' : 'Unlocked') : post.poll?.promptType==='trivia'?'trivia':kind==='question'?'Question':post.type
  const itemName = post.lock ? itemNames[post.lock.itemTypeId]?.toLowerCase() ?? 'items' : ''

  const copyLink = async () => {
    setMenuOpen(false)
    try { await navigator.clipboard.writeText(postUrl(window.location.origin, import.meta.env.BASE_URL, post.id)); onNotice('Link copied.') }
    catch { onNotice('Could not copy here. The link would be a demo link anyway.') }
  }
  const reportPost = useContext(ReportNavigation)
  const menuItems: { label: string; run?: () => void }[] = [
    { label: 'Copy link', run: copyLink },
    { label: 'Hide this post', run: () => { setMenuOpen(false); onHide(post.id); onNotice('Post hidden from your feed. Reset demo brings it back.') } },
    { label: 'Report...', run: () => { setMenuOpen(false); reportPost(post, menuRef.current?.querySelector('button') ?? document.activeElement as HTMLElement) } },
    ...(group && props.onRemove && (isAdmin || [group.managerUid,...(group.managerUids??[])].includes(viewer.uid)) ? [{ label: 'Remove from group', run: () => { setMenuOpen(false); props.onRemove?.() } }] : []),
    ...(isOwn ? [{ label: 'Edit' }, { label: 'Delete' }] : []),
    ...(isAdmin ? [...(post.type === 'challenge' && !post.reward ? [{ label: 'Add a reward', run: onReward?()=>{setMenuOpen(false);onReward(post.id,document.querySelector<HTMLButtonElement>(`[data-post-menu="${post.id}"]`)??document.activeElement as HTMLElement)}:undefined }] : []), ...(post.lock ? [{ label: 'Unlock', run: postAdmin ? () => { setMenuOpen(false); postAdmin.unlock(post.id) } : undefined }] : [{ label: 'Lock it', run: postAdmin ? () => { setMenuOpen(false); postAdmin.lock(post.id, menuRef.current?.querySelector('button') ?? null) } : undefined }]), ...(post.groupId === null ? [{ label: 'Put in the banner', run: postAdmin ? () => { setMenuOpen(false); postAdmin.banner(post.id, menuRef.current?.querySelector('button') ?? null) } : undefined }] : []), { label: 'Remove post' }] : []),
  ]

  const isRecipient = thanks?.recipient === viewer.uid
  const viewerJoined = !!thanks?.view.joinerUids.includes(viewer.uid)
  const starter = firstName(nameOf(post.authorUid))
  const recipient = thanks ? firstName(nameOf(thanks.recipient)) : ''
  const thanksTime = relativeTime(post.publishedAt)
  const contributors = thanks && thanksContributors(starter, thanks.view.joinerUids.map(uid => firstName(nameOf(uid))), thanks.view.joinCount, viewerJoined)
  const faces = thanks && [...new Set([post.authorUid, ...(viewerJoined ? [viewer.uid] : []), ...thanks.view.joinerUids])].slice(0, 3)
  const authorCity = props.profiles?.find(profile => profile.uid === post.authorUid)?.city
  const thanksHeader = thanks && <header className="post-author thanks-author">
    <div className={sharedThanks ? 'thanks-avatar-stack' : 'thanks-author-avatar'}>
      {(sharedThanks ? faces ?? [] : [post.authorUid]).map(uid => <PersonLink key={uid} uid={uid} label={`View ${nameOf(uid)}’s profile`}>
        <Avatar uid={uid} name={nameOf(uid)} size={sharedThanks ? 34 : 40} />
      </PersonLink>)}
    </div>
    <div className="post-author-copy">
      <p className="thanks-heading">
        {sharedThanks ? <><strong>{contributors?.named}</strong>{contributors?.remaining}</> : <PersonLink uid={post.authorUid}>{nameOf(post.authorUid)}</PersonLink>}
        {' thanked '}<PersonLink uid={thanks.recipient}>{recipient}</PersonLink>
      </p>
      <p className="post-author-meta">
        {sharedThanks ? `Started by ${starter} · ` : authorCity ? `${authorCity} · ` : ''}
        {thanksTime === '1d' ? 'yesterday' : thanksTime}{post.edited ? ' · edited' : ''}
      </p>
    </div>
  </header>
  const thanksTail = thanks && <div className="thanks-conversation">
    {!locked && social.thankedReply && <div className="thanks-inner-card thanks-recipient-reply">
      <Avatar uid={thanks.recipient} name={nameOf(thanks.recipient)} size={28} />
      <div><p><PersonLink uid={thanks.recipient}>{recipient} replied:</PersonLink> <Body text={social.thankedReply.body} people={people} /></p>{social.thankedReply.gif && <GifAttachment key={social.thankedReply.id} item={social.thankedReply.gif} />}</div>
    </div>}
    <div className="thanks-inner-card thanks-coin-summary">
      {sharedThanks ? <div className="thanks-coin-recipients">
        <Avatar uid={thanks.recipient} name={nameOf(thanks.recipient)} size={26} /><span>{recipient} got</span>
      </div> : <div className="thanks-coin-recipients" role="img" aria-label={`${starter} to ${recipient}`}>
        <Avatar uid={post.authorUid} name={nameOf(post.authorUid)} size={26} /><span aria-hidden="true">→</span><Avatar uid={thanks.recipient} name={nameOf(thanks.recipient)} size={26} />
      </div>}
      <div className="thanks-coin-credit">
        <ItemIcon icon="preset:coin" size={19} still />
        <strong className="thanks-total tabular-nums">{thanks.view.totalCoins > 0 ? '+' : ''}{thanks.view.totalCoins.toLocaleString('en-US')}<span className="sr-only"> X-Coins</span></strong>
        <span>{sharedThanks ? `from ${thanks.view.coinGivers} ${thanks.view.coinGivers === 1 ? 'person' : 'people'}` : `from ${starter}`}</span>
      </div>
    </div>
  </div>
  const thanksActions = thanks && <div className="thanks-actions">
    {isRecipient ? <button ref={replyRef} type="button" onClick={openThread} className="post-reply tactile-black">Reply</button>
      : isOwn || viewerJoined ? <span className="thanks-joined">✓ {viewerJoined ? 'You joined in' : 'You said thanks'}</span>
      : <button type="button" disabled={readOnly} onClick={event => onSayThanks(post.id, event.currentTarget)} className="thanks-primary tactile-black">Say thanks too</button>}
    <div className="thanks-action-meta">
      {!viewerJoined && !isRecipient && sharedThanks && <span>{thanks.view.joinCount} joined in</span>}
      <button ref={isRecipient ? undefined : replyRef} type="button" onClick={openThread} className="thanks-replies">
        {social.replyCount} {social.replyCount === 1 ? 'reply' : 'replies'} <span aria-hidden="true">›</span>
      </button>
    </div>
  </div>

  const postBody = <>
    <p ref={bodyRef} className={`mt-3 whitespace-pre-line ${post.type==='challenge'?'challenge-title text-xl font-extrabold leading-7':'post-message text-[15px] leading-6'} ${expanded ? '' : 'line-clamp-6'}`}>
      {sharedThanks && <><PersonLink uid={post.authorUid} className="font-bold">{starter}:</PersonLink>{' '}</>}
      <Body text={post.body} people={people} />
    </p>
    {!expanded && clamped && <button type="button" onClick={() => setExpanded(true)} className="mt-1 text-[13px] font-semibold text-muted underline">See more</button>}
  </>

  const challengeBlock = post.challenge && <div className="mt-3">
    {post.reward ? <div className="reward challenge-reward mt-3 flex items-center gap-3 rounded-2xl p-4">
      <ItemIcon icon={props.itemIcons?.[post.reward.itemTypeId]??(post.reward.itemTypeId==='xcoin'?'preset:coin':post.reward.itemTypeId==='candy_cane'?'preset:cane':post.reward.itemTypeId==='arena_token'?'preset:arena':`badge:${(itemNames[post.reward.itemTypeId]??'Item').slice(0,2)}`)} size={42}/>
      <div className="min-w-0"><p className="text-base font-extrabold">Earn {post.reward.amountEach} {itemNames[post.reward.itemTypeId]??'items'}</p><p className="mt-1 text-xs leading-5 text-[#c3c3cc]">{post.challenge.photoRequired?'Add a photo. ':''}{post.challenge.minWords>0?`Reply in ${post.challenge.minWords}${post.challenge.maxWords?` to ${post.challenge.maxWords} words`:' words or more'}. `:'Reply to take part. '}{rewardRule(post.reward)}</p></div>
    </div>:<p className="mt-2 text-sm text-muted">{post.challenge.template}</p>}
    <p className="mt-2 text-xs text-muted">{post.challenge.replies==='private'?'Private replies':'Public replies'}{post.challenge.endsLabel?` · ${post.challenge.endsLabel}`:''}{social.rewardLeft!==null?` · ${social.rewardLeft} rewards left`:''}</p>
    {social.milestone&&<div className="mt-3 rounded-xl bg-line-soft p-3" aria-live="polite"><p className="text-sm font-semibold">{social.milestone.unlocked?'Community goal reached':'Community goal'} · {Math.min(social.milestone.current,social.milestone.target)} / {social.milestone.target}</p><progress aria-label="Community goal progress" value={Math.min(social.milestone.current,social.milestone.target)} max={social.milestone.target} className="my-2 h-2 w-full accent-purple"/><p className="text-xs text-muted">{social.milestone.unlocked?'Everyone who took it got the reward.':`When ${social.milestone.target} people take it, everyone who took it gets the reward.`}</p></div>}

  </div>

  const challengeActions = post.challenge && (
    <div className="challenge-bottom mt-4 flex items-center justify-between gap-2">
      <button type="button" onClick={event=>onTakeChallenge(post.id,event.currentTarget)} className="min-h-11 border border-ink bg-action px-3.5 py-2 text-[13px] font-bold text-on-action">{social.taken&&!canSubmitAgain?'You took it · View submissions':social.taken?'Take it again':'Take the challenge'}</button>
      <button type="button" aria-label={`${social.takenCount} challenge participants; view submissions`} onClick={event=>onTakeChallenge(post.id,event.currentTarget)} className="flex min-h-11 items-center pl-2 text-sm text-muted"><span className="flex -space-x-2">{social.participantUids.slice(0,3).map(id=><Avatar key={id} uid={id} name={nameOf(id)} size={32} title={nameOf(id)} className="border-2 border-card" />)}</span>{social.takenCount>Math.min(3,social.participantUids.length)&&<span className="ml-2">+{social.takenCount-Math.min(3,social.participantUids.length)}</span>}{social.takenCount===0&&<span>Be the first</span>}</button>
    </div>
  )

  const pollBlock = post.poll && (() => {
    const percents = pollPercentages(post.poll.options, pollVotes)
    const ended = !pollOpen(post.poll)
    const showResults = vote !== null
    const trivia = post.poll.promptType === 'trivia', answered = trivia && vote !== null
    return <div className="mt-3">
      <ul className="flex flex-col gap-2">{post.poll.options.map((option, index) => {
        const selected = vote === index
        const confirming = selected && !!votePulse && recentVote.current?.uid === viewer.uid && recentVote.current.option === index
        return <li key={option.label}>
          <button type="button" aria-pressed={selected} disabled={ended || answered} onClick={() => {
            if (!selected) {
              recentVote.current = { uid: viewer.uid, option: index }
              playVote()
            }
            onVote(post.id, index)
          }} className="poll-option">
            <span aria-hidden="true" className="poll-track">
              <span className="poll-fill" style={{ '--poll-result': showResults ? percents[index] / 100 : 0 } as CSSProperties} />
            </span>
            <span className="poll-label">{option.label}</span>
            <span className="poll-result">
              {selected && <span key={confirming ? votePulse : 0} className="poll-check" data-confirming={confirming || undefined} aria-hidden="true"><CheckIcon size={14} /></span>}
              <span className="poll-percent font-label text-xs tabular-nums" hidden={!showResults}>{percents[index]}%</span>
            </span>
          </button>
        </li>
      })}</ul>
      {post.poll.promptType==='trivia'&&vote!==null&&<p className={`trivia-verdict my-2 text-sm font-semibold ${vote===post.poll.correctIndex?'text-green':''}`}>{vote===post.poll.correctIndex?<>Correct!{post.poll.reward?(social.triviaPaid?` ${itemAmount(post.poll.reward.amount, itemNames[post.poll.reward.itemTypeId])} for you.`:' No payout this time: the cap was reached.'):''}</>:`Not quite. Answer: ${post.poll.options[post.poll.correctIndex??0]?.label}`}</p>}
      {post.poll.promptType==='trivia'&&vote===null&&post.poll.reward&&!ended&&<p className="mt-2 text-xs font-semibold">{social.triviaLeft===0?'The rewards are all taken. You can still answer.':<>Get it right for {itemAmount(post.poll.reward.amount, itemNames[post.poll.reward.itemTypeId])}.{social.triviaLeft!==null?` ${social.triviaLeft} rewards left.`:''}</>}</p>}
      <p className="mt-2 text-xs text-muted">{ended ? 'Poll ended' : post.poll.endsLabel} · Votes are anonymous{ended ? '.' : vote === null ? '. Results show after you vote.' : answered ? '. One answer each.' : '. You can change yours until it ends.'}</p>
    </div>
  })()

  const autoLabel = { new_member: 'New at X-Team', challenge_closed: 'Challenge closed', birthday: 'Birthday', group_goal: 'Goal reached' }
  const autoPerson = post.auto && (people.find(person=>person.uid===post.auto?.refId)??people.find(person=>post.auto!.headline.startsWith(person.displayName)))
  const autoBlock = post.auto && <div className="auto-post-content">
    <div className="auto-post-label"><BrandMark/><span>{autoLabel[post.auto.kind]}</span><time className="sr-only" dateTime={post.publishedAt}>{relativeTime(post.publishedAt)}</time></div>
    {post.auto.kind === 'new_member' && post.auto.card && autoPerson ? <div className="auto-newmember"><XTeamerMini data={{uid:autoPerson.uid,photo:post.auto.card.photo,name:autoPerson.displayName,role:post.auto.card.role,house:post.auto.card.house}} colour={post.auto.card.colour}/>
      <div className="min-w-0"><p className="auto-newmember-title"><PersonLink uid={autoPerson.uid}>{autoPerson.displayName}</PersonLink> joined X-Team</p><p className="auto-detail">{post.auto.detail}</p>{post.auto.card.blurb && <p className="auto-newmember-blurb">{post.auto.card.blurb}</p>}</div></div>
    : <div className="auto-person-row">{autoPerson&&<PersonLink uid={autoPerson.uid} className="shrink-0"><Avatar uid={autoPerson.uid} name={autoPerson.displayName}/></PersonLink>}<div><p className="auto-headline">{autoPerson?<><PersonLink uid={autoPerson.uid}>{autoPerson.displayName}</PersonLink>{post.auto.headline.startsWith(autoPerson.displayName)?post.auto.headline.slice(autoPerson.displayName.length):` ${post.auto.headline}`}</>:post.auto.headline}</p>{post.auto.kind !== 'challenge_closed' && <p className="auto-detail">{post.auto.detail}</p>}</div></div>}
    {post.auto.kind === 'challenge_closed' && social.participantUids.length > 0 && <div className="closed-participants" aria-label="Challenge participants">{social.participantUids.slice(0,5).map(uid => <PersonLink key={uid} uid={uid} label={`View ${nameOf(uid)}’s profile`}><Avatar uid={uid} name={nameOf(uid)} size={38} title={nameOf(uid)} className="border-2 border-card" /></PersonLink>)}</div>}
  </div>
  const autoActions = post.auto && <div className="auto-actions"><button type="button" onClick={event=>post.auto?.kind==='group_goal'?onGroup(post.groupId ?? post.auto.refId ?? ''):onAutoAction(post.id,event.currentTarget)} className="post-reply tactile-black">{post.auto.kind === 'birthday' ? 'Wish him well' : post.auto.buttonText}</button>{social.autoCountLine ? <span>{social.autoCountLine}</span> : post.auto.kind === 'challenge_closed' ? <span>{post.auto.detail}</span> : null}</div>

  const lockedMessage = lock && !lock.open ? `Needs ${lock.needed} ${itemName} to open. You have ${lock.held}.` : ''
  function openThread(event: MouseEvent<HTMLButtonElement>) {
    if (locked) { onNotice(lockedMessage); return }
    onOpenThread(post.id, event.currentTarget)
  }
  // A click on the post itself opens its thread. Buttons, links and open menus keep their own jobs.
  const onCardClick = (event: MouseEvent<HTMLElement>) => {
    if (locked || (event.target as HTMLElement).closest('button, a, input, textarea, [role="menu"], [role="dialog"]')) return
    if (window.getSelection()?.toString()) return
    onOpenThread(post.id, replyRef.current)
  }
  const postMenu = <div ref={menuRef} className={`post-menu ${post.auto?.kind === 'birthday' ? 'birthday-post-actions' : 'absolute right-3 top-3 z-20'}`}>
      <button type="button" data-post-menu={post.id} aria-label="More actions" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)} className={post.auto?.kind === 'birthday' ? 'birthday-menu-link' : 'grid size-10 place-items-center text-muted hover:text-ink'}>{post.auto?.kind === 'birthday' ? 'Post actions' : <DotsIcon size={24}/>}</button>
      {menuOpen&&<PostMenu anchor={menuRef} onClose={()=>setMenuOpen(false)}>
       {menuItems.map(item=>{const adminItem=['Add a reward','Lock it','Unlock','Put in the banner','Remove post'].includes(item.label);const Icon=item.label==='Copy link'?LinkIcon:item.label==='Report...'?FlagIcon:item.label==='Edit'?EditIcon:item.label==='Delete'?TrashIcon:item.label==='Add a reward'?GiftIcon:item.label==='Put in the banner'?PhotoIcon:item.label==='Hide this post'||item.label==='Remove post'?CloseIcon:LockIcon;const subtitle=item.label==='Copy link'?'Paste it in Slack or anywhere':item.label==='Hide this post'?'Gone from your feed only':item.label==='Report...'?'Only admins see reports':item.label==='Add a reward'?'Goes to everyone who takes part':item.label==='Lock it'?'Needs an item to open':item.label==='Unlock'?'Everyone can open it again':item.label==='Put in the banner'?'Opens the banner editor, filled in':item.run?'Manage this group post':'Available in a later build';return <div key={item.label} className={`post-menu-section ${item.label==='Report...'?'report-section':''}`}>{adminItem&&item.label===menuItems.find(i=>['Add a reward','Lock it','Unlock','Put in the banner','Remove post'].includes(i.label))?.label&&<p className="admin-menu-label">Admins only</p>}<button role="menuitem" type="button" aria-disabled={!item.run||undefined} title={!item.run?later:undefined} onClick={item.run} className={`post-menu-item flex min-h-14 w-full items-start gap-3 p-3 text-left ${item.label==='Report...'||item.label==='Remove post'?'text-red':!item.run?'text-muted':'text-ink'}`}><Icon size={18} className="mt-0.5 shrink-0"/><span><strong className="block text-sm font-semibold">{item.label}</strong>{item.label!=='Remove post'&&<span className="mt-0.5 block text-xs text-muted">{subtitle}</span>}</span></button></div>})}
      </PostMenu>}
    </div>
  return <article aria-label={`${post.type} post by ${nameOf(post.authorUid)}`} onClick={onCardClick} data-post-id={post.id} data-auto-kind={post.auto?.kind} className={`post ${post.lock?'f-lock':post.type==='thanks'?'f-thx':post.type==='challenge'?'f-chal':post.type==='poll'?'f-poll':post.auto?'f-auto':''} feed-card relative p-4 ${frame} ${locked ? '' : 'cursor-pointer'}`}>
    {kind && <span className={`post-type-tab absolute right-4 top-16 rounded-full px-2.5 py-1 font-label text-[10px] uppercase tracking-wider ${tab[kind]}`}>{post.type==='challenge'&&<ChallengeIcon size={17} className="mr-1 inline"/>}{post.type==='poll'&&<PollIcon size={13} className="mr-1 inline"/>}{post.type==='thanks'&&<HeartIcon size={14} className="mr-1 inline"/>}{tabLabel}</span>}
    {post.auto?.kind !== 'birthday' && postMenu}
    {group&&<div className="post-group-header"><button type="button" onClick={()=>onGroup(group.id)}><span className={`group-badge group-badge-${Math.max(0,groups.findIndex(g=>g.id===group.id))%3}`}>{group.name.startsWith('Lisbon')?'LX':group.name.split(/\s+/).slice(0,2).map(word=>word[0]).join('')}</span><strong>{group.name}</strong></button><span>· {relativeTime(post.publishedAt)}</span></div>}
    {!post.auto&&(post.thanks?thanksHeader:<header className="post-author">
      <PersonLink uid={post.authorUid} label={`View ${nameOf(post.authorUid)}’s profile`} className="shrink-0"><Avatar uid={post.authorUid} name={nameOf(post.authorUid)}/></PersonLink>
      <div className="post-author-copy"><p className="post-author-name"><PersonLink uid={post.authorUid}>{nameOf(post.authorUid)}</PersonLink>{post.type==='challenge'&&<span>posted a challenge</span>}{post.type==='plain'&&!group&&<span>{props.spaceName?<>posted in <strong className="post-space-name">{props.spaceName}</strong></>:'posted'}</span>}{post.type==='poll'&&<span>posted a {post.poll?.promptType==='trivia'?'trivia':'poll'}</span>}</p><p className="post-author-meta">{group?(props.profiles?.find(profile=>profile.uid===post.authorUid)?.city??'Group post'):`${post.type==='challenge'?'Everyone':props.profiles?.find(profile=>profile.uid===post.authorUid)?.city??'Everyone'} · ${relativeTime(post.publishedAt)}`}{post.edited?' · edited':''}</p></div>
    </header>)}
    {post.auto&&autoBlock}
    {lock && !lock.open && <div className="mt-3 border-2 border-ink bg-card p-3">
      <p className="flex items-center gap-2 text-sm font-semibold"><LockIcon size={18} /><span aria-live="polite">Needs {lock.needed} {itemName} to open. You have {lock.held}.</span></p>
      <p className="mt-1 text-xs text-muted">Holding enough opens it. Nothing is spent.</p>
    </div>}
    {lock && !locked && <p aria-live="polite" className="mt-3 bg-green-bg px-2.5 py-1.5 font-label text-[10px] uppercase tracking-wide text-green">Open. You hold {lock.held} {itemName}. Nothing was spent.</p>}
    {showBody && (sharedThanks ? <div className="thanks-original-message">
      <Avatar uid={post.authorUid} name={nameOf(post.authorUid)} size={26} />
      <div className="min-w-0">{postBody}</div>
    </div> : postBody)}
    {post.gif && !locked && <GifAttachment item={post.gif} />}
    {post.photos > 0 && !locked && <PhotoCarousel count={post.photos} urls={post.photoUrls}/>}
    {post.linkPreview && !locked && <button type="button" onClick={() => onNotice('Link previews open the page. It is simulated here.')} className="mt-3 block w-full border border-line bg-page p-3 text-left"><span className="block text-sm font-semibold">{post.linkPreview.title}</span><span className="block font-label text-[10px] uppercase tracking-wide text-muted">{post.linkPreview.site}</span></button>}
    {post.eventId&&<button type="button" onClick={()=>onEvent(post.eventId!)} className="my-2 min-h-11 text-sm font-semibold text-accent">View event details</button>}
    <fieldset disabled={readOnly} className={readOnly ? 'opacity-60' : ''}>{thanksTail}{!locked && challengeBlock}{pollBlock}</fieldset>

    <footer className="post-footer mt-4 flex flex-wrap items-center gap-2 border-t border-line-soft pt-3">
      {post.eventId&&<button type="button" onClick={()=>onEvent(post.eventId!)} className="my-2 min-h-11 text-sm font-semibold text-accent">View event details</button>}
    <fieldset className="post-reactions" disabled={readOnly}><ReactionBar celebratePost counts={counts} mine={mine} onReact={key => onReaction(post.id, key)} /></fieldset>
      {!post.thanks&&!post.auto&&<div className={`post-reply-row ${post.challenge?'challenge-reply-row':''}`}>
        <button ref={replyRef} type="button" onClick={openThread} className={post.challenge?'challenge-reply':'post-reply tactile-black'}>Reply{post.challenge&&` ${social.replyCount}`}</button>{!post.challenge&&<span className="text-[13px] font-semibold text-muted">{social.replyCount} {social.replyCount === 1 ? 'reply' : 'replies'}</span>}

      </div>}{thanksActions}{post.auto?.kind === 'birthday' ? <div className="birthday-footer">{autoActions}{postMenu}</div> : autoActions}
    </footer>
    <fieldset disabled={readOnly}>{challengeActions}</fieldset>
  </article>
}
