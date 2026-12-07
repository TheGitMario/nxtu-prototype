import { publicAssetUrl } from '../services/publicAssetUrl'
import KmfMark from './KmfMark'
import ReactionBurst from './ReactionBurst'
import { useReactionBurst } from './useReactionBurst'
import EmojiPopover from './EmojiPopover'
import EmojiPicker, { EmojiGlyph } from './EmojiPicker'
import { createPortal } from 'react-dom'
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { FIXED_REACTIONS } from '../services/feedLogic.ts'
import { HighFiveIcon, PlusIcon } from './icons.tsx'
import { useDismiss } from './useDismiss.ts'

function spring(icon: HTMLElement | null) {
  icon?.getAnimations().forEach(animation => animation.cancel())
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) icon?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)', offset: .6 }, { transform: 'scale(1)' }], { duration: 200, easing: 'cubic-bezier(.3, 1.8, .5, 1)' })
}
type CoreReaction = 'high_five' | 'heart' | 'check'

const visualKey = (core?: CoreReaction) => core === 'check' ? 'kmf' : core

function CoreIcon({ core, playing }: { core: CoreReaction; playing: boolean }) {
  return <span className="core-reaction-icon" data-playing={playing || undefined}>
    {core === 'high_five' && <HighFiveIcon size={18} />}
    {core === 'heart' && <img src={publicAssetUrl('/art/pixel_heart.png')} alt="" width="18" height="18" />}
    {core === 'check' && <KmfMark />}
  </span>
}

function PostReactionEffect({ core, icon, stage }: {
  core: CoreReaction; icon: RefObject<HTMLSpanElement | null>; stage: HTMLSpanElement
}) {
  const effect = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const anchor = icon.current, layer = effect.current
    if (!anchor || !layer) return
    const scroller = anchor.closest('.reaction-scroll')
    const position = () => {
      const bounds = anchor.getBoundingClientRect(), origin = stage.getBoundingClientRect()
      layer.style.left = `${bounds.left - origin.left}px`
      layer.style.top = `${bounds.top - origin.top}px`
    }
    position()
    scroller?.addEventListener('scroll', position, { passive: true })
    const observer = new ResizeObserver(position)
    observer.observe(stage)
    return () => { observer.disconnect(); scroller?.removeEventListener('scroll', position) }
  }, [icon, stage])
  return createPortal(<span className="post-reaction-effect" ref={effect} data-burst-core={visualKey(core)}>
    <CoreIcon core={core} playing />
    <ReactionBurst post />
  </span>, stage)
}

function ReactionButton({ label, count, active, activation, core, onClick, children, stage }: {
  label: string; count: number; active: boolean; activation?: number; core?: CoreReaction; stage?: RefObject<HTMLSpanElement | null>; onClick(): void; children?: ReactNode
}) {
  const icon = useRef<HTMLSpanElement>(null)
  const played = useRef<number | undefined>(undefined)
  const { pulse, play, cancel } = useReactionBurst(320)
  useLayoutEffect(() => {
    const triggered = activation !== undefined && played.current !== activation
    played.current = activation
    // Update after an accepted reaction, preserving permission checks.
    if (!active) {
      icon.current?.getAnimations().forEach(animation => animation.cancel())
      if (pulse) cancel()
    } else if (triggered) {
      if (core) play()
      else spring(icon.current)
    }
  }, [active, activation, core, pulse, play, cancel])
  const animating = active && !!pulse
  const postStage = animating && core ? stage?.current : null
  return <button type="button" aria-pressed={active} aria-label={`${label}, ${count}${active ? ', you reacted' : ''}`}
    data-core-reaction={visualKey(core)} onClick={onClick}
    className={`reaction-pill inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border bg-line-soft px-2.5 text-sm ${count === 0 && !active ? 'reaction-empty' : ''} ${active ? 'border-purple text-accent' : 'border-line text-ink hover:border-ink'}`}>
    <span ref={icon} className="reaction-icon" data-animated-overlay={!!postStage || undefined}>
      {core ? <CoreIcon key={pulse} core={core} playing={animating && !postStage} /> : children}
      {animating && !postStage && <ReactionBurst key={`burst-${pulse}`} />}
    </span>
    {postStage && core && <PostReactionEffect key={`effect-${pulse}`} core={core} stage={postStage} icon={icon} />}
    {count > 0 && <span aria-hidden="true" className="font-label text-xs tabular-nums">{count}</span>}
  </button>
}

interface ReactionBarProps {
  counts: Record<string, number>; mine: string[]; onReact(key: string): void
  /** Where the emoji panel opens. Replies in a scrolling thread open it below. */
  panel?: 'above' | 'below'; hideEmpty?: boolean; celebratePost?: boolean
}
/** Fixed reaction icons remain available; zero counts are omitted. Other emoji appear once used. Used on posts and replies. */
export default function ReactionBar({ counts, mine, onReact, panel: _panel = 'above', hideEmpty = false, celebratePost = false }: ReactionBarProps) {
  const stage = useRef<HTMLSpanElement>(null)
  const [reactionActivation, setReactionActivation] = useState<{ key: string; id: number } | null>(null)
  const activationFor = (key: string) => reactionActivation?.key === key ? reactionActivation.id : undefined
  const react = (key: string) => {
    setReactionActivation(previous => ({ key, id: (previous?.id ?? 0) + 1 }))
    onReact(key)
  }
  const [emojiOpen, setEmojiOpen] = useState(false)
  const emojiRef = useDismiss(emojiOpen, () => setEmojiOpen(false))
  const count = (key: string) => counts[key] ?? 0
  const extras = Object.keys(counts).filter(key => !(FIXED_REACTIONS as readonly string[]).includes(key) && counts[key] > 0)
  return <div className="reaction-bar">
    {celebratePost && <span className="post-reaction-stage" ref={stage} aria-hidden="true" />}
    <div className="reaction-scroll no-scrollbar">
    {([{ key: 'high_five', label: 'High five' }, { key: 'heart', label: 'Heart' }, { key: 'check', label: 'KMF' }] as const)
      .filter(({ key }) => !hideEmpty || count(key) > 0)
      .map(({ key, label }) => <ReactionButton key={key} core={key} stage={celebratePost ? stage : undefined} label={label} count={count(key)}
        active={mine.includes(key)} activation={activationFor(key)} onClick={() => react(key)} />)}
    {extras.filter(key => !hideEmpty || count(key) > 0).map(key => <ReactionButton key={key} label={key} count={count(key)}
      active={mine.includes(key)} activation={activationFor(key)} onClick={() => react(key)}><span aria-hidden="true"><EmojiGlyph value={key}/></span></ReactionButton>)}
    </div>
    <div ref={emojiRef} className="relative">
      <button type="button" aria-label="Add an emoji" aria-expanded={emojiOpen} onClick={() => setEmojiOpen(open => !open)} className="reaction-add grid size-8 place-items-center rounded-full border border-line-soft bg-line-soft text-muted hover:border-ink hover:text-ink"><PlusIcon size={16} /></button>
      {emojiOpen && <EmojiPopover anchor={emojiRef}><EmojiPicker forReactions actionLabel="React with" onChoose={emoji=>{const key=emoji==='❤️'?'heart':emoji==='KMF'?'check':emoji;react(key);setEmojiOpen(false)}}/></EmojiPopover>}
    </div>
  </div>
}
