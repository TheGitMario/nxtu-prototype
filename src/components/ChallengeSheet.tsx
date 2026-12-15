import ReplyEditor from './ReplyEditor'
import ItemIcon from './ItemIcon'
import { useRef, useState } from 'react'
import type { Person, Post, Reply } from '../types.ts'
import { challengeChecks, mentionsToTokens, type ActionError, type ChallengeResult } from '../services/socialState.ts'
import { CheckIcon } from './icons.tsx'
import Sheet from './Sheet.tsx'
import PersonLink from './PersonLink.tsx'

interface ChallengeSheetProps {
  itemIcons:Record<string,string>; viewer:Person;canSubmit:boolean;replies:Reply[];onDiscuss(replyId?:string):void; post: Post; people: Person[]; itemNames: Record<string, string>; returnFocus: HTMLElement | null
  onClose(): void; onSend(text: string, photo: boolean, requestId: string): { ok: true; data: ChallengeResult } | { ok: false; error: ActionError }
  /** A paid challenge, or the community goal reached: the gold moment with a spinning coin takes over from the sheet. */
  onMoment?(result: ChallengeResult): void
}
const newRequestId = () => `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

function Check({ met,progress=false, children }: { met: boolean;progress?:boolean; children: string }) {
  return <li className={`rule-chip flex items-center gap-2 text-[13px] ${met ? 'font-semibold text-green' : progress?'rule-progress':'text-muted'}`}>
    <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center border-2 ${met ? 'border-green bg-green text-on-action' : 'border-line bg-card'}`}>{met && <CheckIcon size={12} />}</span>{children}
  </li>
}

/** S29 Take the challenge: the prompt, only what this challenge asks for, live checks, Send grey until they are met, then the coin moment. */
export default function ChallengeSheet({ itemIcons,viewer,canSubmit,replies,onDiscuss,post, people, itemNames, returnFocus, onClose, onSend, onMoment }: ChallengeSheetProps) {
  const challenge = post.challenge!
  const [text, setText] = useState('')
  const [photo, setPhoto] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<ChallengeResult | null>(null)
  const requestId = useRef(newRequestId())
  const checks = challengeChecks(challenge, mentionsToTokens(text,people), photo)
  const postSocialUnlocked=!post.milestone||post.challenge!.takenCount+new Set(replies.filter(r=>r.entry).map(r=>r.authorUid)).size>=post.milestone.target
  const author = people.find(person => person.uid === post.authorUid)?.displayName ?? 'the author'
  const send = () => {
    if (!canSubmit || !checks.met || result) return
    const outcome = onSend(mentionsToTokens(text,people), photo, requestId.current)
    if (!outcome.ok) { setError(outcome.error.message); return }
    const paid = !!outcome.data.reward && !outcome.data.reward.ranOut
    if (onMoment && (paid || outcome.data.unlocked)) { onMoment(outcome.data); return }
    setResult(outcome.data)
  }

  if (result) {
    const reward = result.reward
    return <Sheet floating title="You took it" onClose={onClose} returnFocus={returnFocus}>
      <div className="reward-content pb-4 text-center" aria-live="polite">
        {reward && !reward.ranOut ? <>
          <div className="reward-stage" aria-hidden="true">
            <span className="reward-icon"><ItemIcon still icon={itemIcons[reward.itemTypeId]} size={104} /></span>
          </div>
          <p className="mt-3 font-title text-5xl uppercase">+{reward.amount} {itemNames[reward.itemTypeId] ?? 'items'}</p>
          <p className="mt-2 text-sm text-muted">{post.body.match(/Door \d+/i)?.[0]??'Challenge'} done. You have {result.balanceAfter.toLocaleString('en-US')} now.</p>
        </> : <>
          <span className="mx-auto grid size-14 place-items-center bg-green text-on-action"><CheckIcon size={28} /></span>
          <p className="mt-3 font-title text-4xl uppercase">Your reply is in</p>
          <p className="mt-2 text-sm text-muted">{reward?.ranOut ? post.milestone&&!postSocialUnlocked?`Counts toward the community goal${result.milestone?`: ${Math.min(result.milestone.current,result.milestone.target)} of ${result.milestone.target}`:''}. The reward unlocks when the goal is reached.`:'No payout this time: the cap was reached.' : 'Find it in the replies.'}</p>
        </>}
      </div>
      <button type="button" onClick={onClose} data-initial-focus className="reward-nice">Nice</button>
    </Sheet>
  }

  return <Sheet className="challenge-sheet" title="Take the challenge" onClose={onClose} returnFocus={returnFocus} footer={canSubmit?(<div className="flex justify-end gap-2">
      <button type="button" onClick={onClose} className="h-10 border-2 border-line bg-card px-4 text-sm font-bold">Not now</button>
      <button type="button" disabled={!canSubmit||!checks.met} data-disabled-reason={[checks.photoNeeded && !checks.photoOk ? 'Add a photo.' : '', !checks.wordsOk || checks.words === 0 ? checks.tooLong ? `Use no more than ${checks.maxWords} words.` : `Write at least ${Math.max(1, checks.minWords)} words.` : ''].filter(Boolean).join(' ')} onClick={send}
        className="participation-send h-10 border-2 border-purple bg-purple px-4 text-sm font-bold text-on-purple shadow-[2px_2px_0_var(--color-shadow)] disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-hint disabled:shadow-none">Send</button>
    </div>):undefined}>
    <div className="challenge-brief">
      <p className="font-label text-[10px] uppercase tracking-wider text-muted"><PersonLink uid={post.authorUid}>{author}</PersonLink></p>
      <p className="mt-1 text-[15px] font-semibold leading-snug">{post.body}</p>
    </div>
    {canSubmit&&<>
    <ul className="rule-status mt-3 flex flex-wrap gap-1.5" aria-label="What this challenge needs">
      {checks.photoNeeded && <Check met={checks.photoOk}>{checks.photoOk ? 'Photo added' : 'Photo needed'}</Check>}
      <Check met={checks.wordsOk && checks.words > 0} progress={checks.words>0}>{checks.tooLong ? `${checks.words} words. The most is ${checks.maxWords}.` : checks.minWords > 0 ? `${checks.words} of ${checks.minWords} words` : `${checks.words} words`}</Check>
      <li className="rule-chip rule-neutral">{challenge.replies === 'public' ? 'Public replies' : `Private replies: only ${author} and admins see yours`}</li>
    </ul>
    <label htmlFor="challenge-reply" className="mt-4 block font-label text-[10px] uppercase tracking-wider text-muted">Your reply</label>
    <ReplyEditor id="challenge-reply" text={text} onChange={value=>{setText(value);setError('')}} people={people} viewerUid={viewer.uid} placeholder={challenge.template} photo={photo} onPhoto={()=>setPhoto(value=>!value)}/>
    <p className="mt-2 text-xs text-muted">{checks.met?'Ready to send.':`Send turns on when the requirements are met.`} Photos use bundled demo artwork.</p>

    {error && <p role="alert" className="mt-3 bg-red/10 px-3 py-2 text-[13px] font-semibold text-red">{error}</p>}
    {post.reward && <p className="mt-3 bg-action px-3 py-2 font-label text-[11px] uppercase tracking-wide text-on-action">Reward · {post.reward.amountEach} {itemNames[post.reward.itemTypeId] ?? 'items'} · {post.reward.frequency==='max_amount'?'always':post.reward.frequency??'once'}{post.reward.maxAmount!=null&&post.reward.frequency!=='once'?` · up to ${post.reward.maxAmount} per person`:''}{post.milestone?' · counts toward the community goal':''} · paid by NXTU</p>}

    </>}
    {!canSubmit&&<p className="my-3 text-sm text-muted">You’ve submitted for this period. You can still explore submissions and comment.</p>}
    <details className="challenge-submissions" open={!canSubmit||undefined}><summary>View submissions · {replies.filter(r=>r.entry).length}</summary><section aria-label="Challenge submissions"><p className="my-3 text-xs text-muted">{challenge.replies==='private'?'Private entries: only entries you may review are shown.':'Read what others tried and join the conversation.'}</p><ul className="space-y-3">{replies.filter(r=>r.entry).map(r=><li key={r.id} className="rounded-xl border border-line bg-page p-3"><p className="text-sm font-semibold"><PersonLink uid={r.authorUid}>{people.find(p=>p.uid===r.authorUid)?.displayName}</PersonLink>{r.authorUid===viewer.uid?' (you)':''}</p><p className="mt-2 whitespace-pre-wrap text-sm">{r.body}</p>{r.photos>0&&<p className="mt-2 text-xs text-muted">Demo photo attached</p>}<button type="button" onClick={()=>onDiscuss(r.id)} className="mt-2 min-h-11 text-sm font-semibold text-accent">Comment on submission</button></li>)}</ul>{!replies.some(r=>r.entry)&&<p className="py-4 text-sm text-muted">No submissions you can view yet.</p>}<button type="button" onClick={()=>onDiscuss()} className="mt-3 min-h-11 text-sm text-accent">Open conversation</button></section></details>
  </Sheet>
}
