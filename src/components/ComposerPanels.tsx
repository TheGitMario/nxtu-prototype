import { useState, type ReactNode } from 'react'
import type { ItemTypeId, Person, Profile, RewardFrequency } from '../types.ts'
import Avatar from './Avatar'
import { MAX_BANNERS, MAX_LOCK_AMOUNT, MAX_POLL_LABEL, MAX_REWARD_EACH, MAX_REWARD_PEOPLE, MAX_TEMPLATE_CHARS, MAX_WORDS, POLL_DURATIONS, THANKS_SHORTCUTS, type PollDuration } from '../services/socialState.ts'
import { CoinIcon, CloseIcon, ChevronIcon } from './icons.tsx'
import ItemSelect from './ItemSelect.tsx'
import NumberField from './NumberField.tsx'

// The add-on panels under the text box. Each one is plain state in, patch out, so the Composer owns every value.
export interface ThanksState { toUid: string | null; coins: number; query: string }
export interface ChallengeState {
  template: string; photoRequired: boolean; minWords: number; maxWords: number | null; replies: 'public' | 'private'
  hasEnd: boolean; endAt: string; rewardOn: boolean; rewardItem: ItemTypeId; rewardEach: number; rewardMax: number | null; frequency: RewardFrequency; maxAmount: number; maxAmountOn?: boolean; milestoneOn: boolean; milestoneTarget: number; milestoneAction: 'reward' | 'item'; milestoneItem: string
}
export interface PollState { options: string[]; duration: PollDuration | 'date'; endAt: string; promptType: 'poll' | 'trivia'; correctIndex: number; rewardMax?: number | null; rewardOn?: boolean; rewardItem?: ItemTypeId; rewardAmount?: number }
export interface AdminState { lockOn: boolean; lockItem: ItemTypeId; lockAmount: number; banner: boolean }

const label = 'font-label text-[10px] uppercase tracking-wider text-muted'
const pill = (on: boolean) => `motion-chip h-9 border-2 px-3 font-label text-xs ${on ? 'border-ink bg-action text-on-action' : 'border-line bg-card text-ink hover:border-ink'} disabled:cursor-not-allowed disabled:text-hint disabled:hover:border-line`

function Toggle({ on, onChange, disabled, children }: { on: boolean; onChange(next: boolean): void; disabled?: boolean; children: ReactNode }) {
  return <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}
    className="composer-toggle flex w-full items-center justify-between gap-3 py-1.5 text-left text-sm disabled:cursor-not-allowed disabled:text-hint">
    <span>{children}</span>
    <span aria-hidden="true" className={`flex h-6 w-11 shrink-0 items-center border-2 border-ink px-0.5 ${on ? 'justify-end bg-action' : 'justify-start bg-card'}`}><span className={`size-4 ${on ? 'bg-card' : 'bg-action'}`} /></span>
  </button>
}

interface ThankProps { state: ThanksState; onChange(patch: Partial<ThanksState>): void; people: Person[]; profiles: Profile[]; viewerUid: string; held: number }
/** Thank: one person, optional coins from your own balance. The shortcuts above your balance are off and the exact box stops at what you hold. */
export function ThankPanel({ state, onChange, people, profiles, viewerUid, held }: ThankProps) {
  const query = state.query.trim().toLowerCase()
  const options = people.filter(person => person.uid !== viewerUid && (query === '' || person.displayName.toLowerCase().includes(query)))
  const chosen = people.find(person => person.uid === state.toUid)
  const clamp = (value: number) => Number.isFinite(value) ? Math.min(held, Math.max(0, Math.floor(value))) : 0
  return <section aria-label="Thank someone" className="mt-3 border-2 border-gold bg-gold-bg p-3">
    <p className={label}>Who are you thanking?</p>
    {chosen
      ? <p className="mt-2 flex items-center justify-between gap-2 border border-gold bg-card px-3 py-2 text-sm font-semibold">{chosen.displayName}
          <button type="button" onClick={() => onChange({ toUid: null })} className="text-xs font-bold underline">Change</button></p>
      : <>
        <input type="search" aria-label="Find someone to thank" placeholder="Find someone" value={state.query} onChange={event => onChange({ query: event.target.value })} className="mt-2 h-10 w-full border-2 border-line bg-card px-3 text-sm" />
        <ul aria-label="People" className="mt-2 max-h-40 overflow-y-auto border border-line bg-card">
          {options.map(person => { const profile = profiles.find(item => item.uid === person.uid)
            return <li key={person.uid}><button type="button" onClick={() => onChange({ toUid: person.uid, query: '' })} className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-line-soft">
              <Avatar uid={person.uid} name={person.displayName} size={28} />
              <span className="min-w-0"><span className="block text-sm font-semibold">{person.displayName}</span><span className="block truncate text-xs text-muted">{profile ? `${profile.roleTitle} · ${profile.city}` : 'X-Teamer'}</span></span></button></li> })}
          {options.length === 0 && <li className="px-3 py-2 text-sm text-muted">No one matches.</li>}
        </ul></>}
    <fieldset className="mt-3">
      <legend className={label}>Add X-Coins, optional</legend>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {[0, ...THANKS_SHORTCUTS].map(amount => <button key={amount} type="button" disabled={amount > held} aria-pressed={state.coins === amount} onClick={() => onChange({ coins: amount })} className={pill(state.coins === amount)}>{amount === 0 ? 'None' : amount}</button>)}
        <label className="ml-auto flex items-center gap-2 text-xs text-muted">Exact
          <input type="number" min={0} max={held} step={1} value={state.coins} aria-label="Exact X-Coins" onChange={event => onChange({ coins: clamp(event.target.valueAsNumber) })} className="h-9 w-20 border-2 border-line bg-card px-2 text-sm text-ink" /></label>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><CoinIcon size={14} />You hold {held.toLocaleString('en-US')} X-Coins. You can never give more than that.{state.coins > 0 && ` You will have ${(held - state.coins).toLocaleString('en-US')} left.`}</p>
    </fieldset>
  </section>
}

interface ChallengeProps { state: ChallengeState; onChange(patch: Partial<ChallengeState>): void; endMin: string; isAdmin: boolean; items: { id: ItemTypeId; name: string }[] }
/** Challenge: Cleo's reply template, photo, words, public or private, end date. Admins can add a reward right here. */
export function ChallengePanel({ state, onChange, endMin }: ChallengeProps) {
  return <section aria-label="Challenge" className="mt-3 border-2 border-ink bg-card p-3 shadow-[3px_3px_0_var(--color-shadow)]">
    <label htmlFor="challenge-template" className={label}>Reply template</label>
    <textarea id="challenge-template" rows={2} maxLength={MAX_TEMPLATE_CHARS} value={state.template} onChange={event => onChange({ template: event.target.value })}
      placeholder="How people should reply. For example: a photo of your desk plus 5 words on why it is yours." className="mt-1 w-full resize-none border-2 border-line bg-card p-2.5 text-sm" />
    <div className="mt-2 border-t border-line-soft pt-2"><Toggle on={state.photoRequired} onChange={next => onChange({ photoRequired: next })}>A photo is required</Toggle></div>
    <div className="mt-2 grid gap-4 sm:grid-cols-2">
      <NumberField id="challenge-min" label="At least, in words" value={state.minWords} min={0} max={MAX_WORDS} presets={[0, 5, 10, 20]}
        onChange={value => { const min = value ?? 0; onChange({ minWords: min, maxWords: state.maxWords !== null && state.maxWords < min ? Math.max(1, min) : state.maxWords }) }} />
      <NumberField id="challenge-max" label="At most, in words" value={state.maxWords} min={Math.max(1, state.minWords)} max={MAX_WORDS} presets={[20, 50, 100]} noLimit
        onChange={value => onChange({ maxWords: value })} />
    </div>
    <fieldset className="mt-3">
      <legend className={label}>Who sees the replies</legend>
      <div className="mt-1.5 flex gap-2">{(['public', 'private'] as const).map(kind => <button key={kind} type="button" aria-pressed={state.replies === kind} onClick={() => onChange({ replies: kind })} className={pill(state.replies === kind)}>{kind === 'public' ? 'Public' : 'Private'}</button>)}</div>
      <p className="mt-1.5 text-xs text-muted">{state.replies === 'public' ? 'Everyone can read the replies.' : 'Only you and admins can read the replies.'}</p>
    </fieldset>
    <fieldset className="mt-3">
      <legend className={label}>Right answer</legend>
      <div className="mt-1.5 flex gap-2"><button type="button" aria-pressed="true" className={pill(true)}>None</button>
        {['Exact', 'Number'].map(kind => <button key={kind} type="button" disabled title="Needs the server step" className={pill(false)}>{kind}</button>)}</div>
      <p className="mt-1.5 text-xs text-muted">Right answers come with the server step, so they are off in this prototype.</p>
    </fieldset>
    <div className="mt-3 border-t border-line-soft pt-2">
      <Toggle on={state.hasEnd} onChange={next => onChange({ hasEnd: next })}>Ends on a date</Toggle>
      {state.hasEnd && <label className="mt-1 block text-xs text-muted">Ends, in your time
        <input type="datetime-local" min={endMin} value={state.endAt} onChange={event => onChange({ endAt: event.target.value })} className="mt-1 block h-10 w-full border-2 border-line bg-card px-2 text-sm text-ink" /></label>}
    </div>
  </section>
}

interface PollProps { state: PollState; onChange(patch: Partial<PollState>): void; endMin: string; isAdmin?: boolean; items?: { id: ItemTypeId; name: string }[] }
/** Poll: 2 to 4 options, one vote each. Trivia is a switch inside Poll: pick the right answer, and admins can add an item for getting it right. */
export function PollPanel({ state, onChange, endMin, isAdmin = false, items = [] }: PollProps) {
  const setOption = (index: number, value: string) => onChange({ options: state.options.map((option, i) => i === index ? value : option) })
  const trivia = state.promptType === 'trivia'
  const correct = Math.min(state.correctIndex, state.options.length - 1)
  return <section aria-label="Poll" className="mt-3 border-2 border-purple bg-card p-3">
    <p className={label}>Options, 2 to 4</p>
    <ul className="mt-2 flex flex-col gap-2">
      {state.options.map((option, index) => <li key={index} className="flex items-center gap-2">
        <input aria-label={`Option ${index + 1}`} value={option} maxLength={MAX_POLL_LABEL} placeholder={`Option ${index + 1}`} onChange={event => setOption(index, event.target.value)} className="h-10 min-w-0 flex-1 border-2 border-line bg-card px-3 text-sm" />
        {state.options.length > 2 && <button type="button" aria-label={`Remove option ${index + 1}`} onClick={() => onChange({ options: state.options.filter((_, i) => i !== index), correctIndex: correct >= index && correct > 0 ? correct - 1 : correct })} className="close-button grid size-9 shrink-0 place-items-center"><CloseIcon size={14} /></button>}
      </li>)}
    </ul>
    {state.options.length < 4 && <button type="button" onClick={() => onChange({ options: [...state.options, ''] })} className="mt-2 text-sm font-bold underline">Add an option</button>}
    <div className="mt-3 border-t border-line-soft pt-2"><Toggle on={trivia} onChange={next => onChange({ promptType: next ? 'trivia' : 'poll' })}>Trivia: it has a right answer</Toggle></div>
    {trivia && <fieldset className="mt-2">
      <legend className={label}>The right answer</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">{state.options.map((option, index) => <button key={index} type="button" aria-pressed={correct === index} onClick={() => onChange({ correctIndex: index })} className={pill(correct === index)}>{option.trim() || `Option ${index + 1}`}</button>)}</div>
      <p className="mt-1.5 text-xs text-muted">After they vote, people see “Correct!” or “Not quite. Answer: …”.</p>
      {isAdmin && <div className="mt-2 border-t border-line-soft pt-2">
        <Toggle on={!!state.rewardOn} onChange={next => onChange({ rewardOn: next })}>A reward for the right answer, optional</Toggle>
        {state.rewardOn && <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <ItemSelect label="Item to give" items={items} value={state.rewardItem ?? 'candy_cane'} onChange={rewardItem => onChange({ rewardItem })} />
          <NumberField id="trivia-reward" label="How many" value={state.rewardAmount ?? 1} min={1} max={MAX_REWARD_EACH} presets={[1, 5, 20]} onChange={value => onChange({ rewardAmount: value ?? 1 })} />
          <NumberField id="trivia-reward-max" label="Stop after, in people" value={state.rewardMax === undefined ? 50 : state.rewardMax} min={1} max={MAX_REWARD_PEOPLE} presets={[10, 25, 50]} noLimit onChange={value => onChange({ rewardMax: value })} />
          <p className="text-xs text-muted sm:col-span-2">Paid once to each person who gets it right, until the limit is reached.</p>
        </div>}
      </div>}
    </fieldset>}
    <fieldset className="mt-3">
      <legend className={label}>It ends</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {POLL_DURATIONS.map(item => <button key={item.id} type="button" aria-pressed={state.duration === item.id} onClick={() => onChange({ duration: item.id })} className={pill(state.duration === item.id)}>{item.label}</button>)}
        <button type="button" aria-pressed={state.duration === 'date'} onClick={() => onChange({ duration: 'date' })} className={pill(state.duration === 'date')}>Pick a date and time</button>
      </div>
      {state.duration === 'date' && <label className="mt-2 block text-xs text-muted">Ends, in your time
        <input type="datetime-local" min={endMin} value={state.endAt} onChange={event => onChange({ endAt: event.target.value })} className="mt-1 block h-10 w-full border-2 border-line bg-card px-2 text-sm text-ink" /></label>}
      <p className="mt-2 text-xs text-muted">{trivia ? 'One answer each, and it can’t be changed.' : 'One vote each, changeable until it ends.'} Votes are anonymous. Everyone sees the end in their own time zone.</p>
    </fieldset>
  </section>
}

interface AdminProps { state: AdminState; onChange(patch: Partial<AdminState>): void; items: { id: ItemTypeId; name: string }[]; plain: boolean; scheduling: boolean; restricted: boolean
  /** Reward lives here too, for a challenge. */
  challenge?: ChallengeState | null; onChallenge?(patch: Partial<ChallengeState>): void }
/** Admin options: one collapsed row under the composer (Lock, Banner, Reward). The service checks the role again on send. */
export function AdminPanel({ state, onChange, items, plain, scheduling, restricted, challenge, onChallenge }: AdminProps) {
  const [open, setOpen] = useState(false)
  const bannerOn = state.banner && !scheduling && !restricted
  const summary = [plain && state.lockOn ? 'Locked' : '', bannerOn ? 'Banner' : '', challenge?.rewardOn ? 'Reward' : ''].filter(Boolean).join(' · ') || 'Lock, Banner, Reward'
  return <section aria-label="Admin options" className="admin-options mt-3 border-2 border-dashed border-ink">
    <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)} className="flex min-h-11 w-full items-center gap-2 px-3 text-left">
      <span className="text-sm font-bold">Admin options</span><span className="ml-auto truncate text-xs text-muted">{summary}</span>
      <ChevronIcon size={16} up={open} className="shrink-0" />
    </button>
    {open && <div className="border-t border-line-soft px-3 pb-3">
      <div className="mt-1">
        <Toggle on={plain && state.lockOn} disabled={!plain} onChange={next => onChange({ lockOn: next })}>Lock: holders of an item can open it</Toggle>
        {!plain && <p className="text-xs text-muted">Only plain posts and challenges can be locked.</p>}
        {plain && state.lockOn && <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <ItemSelect label="Item that opens it" items={items} value={state.lockItem} onChange={lockItem=>onChange({lockItem})}/>
          <NumberField id="lock-amount" label="How many it needs" value={state.lockAmount} min={1} max={MAX_LOCK_AMOUNT} presets={[1, 3, 5, 10]} onChange={value => onChange({ lockAmount: value ?? 1 })} />
          <p className="text-xs text-muted sm:col-span-2">Holding enough opens it. Nothing is ever spent.</p>
        </div>}
      </div>
      <div className="mt-1 border-t border-line-soft pt-1">
        <Toggle on={bannerOn} disabled={scheduling || restricted} onChange={next => onChange({ banner: next })}>Banner: put it at the top of the Feed</Toggle>
        <p className="text-xs text-muted">{restricted ? 'Only Feed posts can go in the banner.' : scheduling ? 'The banner goes up when the post is live. Post it now to use the banner.' : `The banner holds ${MAX_BANNERS}. The last one steps down.`}</p>
      </div>
      <div className="mt-1 border-t border-line-soft pt-1">
        {challenge && onChallenge ? <><Toggle on={challenge.rewardOn} onChange={next => onChallenge({ rewardOn: next })}>Reward: paid by NXTU</Toggle><RewardPanel standalone state={challenge} onChange={onChallenge} items={items} /></>
          : <><Toggle on={false} disabled onChange={() => {}}>Reward: paid by NXTU</Toggle><p className="text-xs text-muted">Rewards go on a challenge. A trivia reward sits inside Poll.</p></>}
      </div>
    </div>}
  </section>
}

const FREQUENCIES: [RewardFrequency, string][] = [['once', 'Once'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['always', 'Always']]
export function RewardPanel({state,onChange,items,standalone=false}:Pick<ChallengeProps,'state'|'onChange'|'items'>&{standalone?:boolean}) {
 const rewardName=items.find(item=>item.id===state.rewardItem)?.name??'Items'
 const frequency=state.frequency==='max_amount'?'always':state.frequency
 return <div className={standalone?'reward-fields':'mt-3 border-t-2 border-ink pt-2'}>
      {!standalone&&<Toggle on={state.rewardOn} onChange={next => onChange({ rewardOn: next })}>Reward: paid by NXTU</Toggle>}
      {state.rewardOn && <div className="mt-2 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><ItemSelect label="Item to pay" items={items} value={state.rewardItem} onChange={rewardItem=>onChange({rewardItem})}/></div>
        <NumberField id="reward-each" label={`${rewardName} each time`} value={state.rewardEach} min={1} max={MAX_REWARD_EACH} presets={[10, 20, 50]} onChange={value => onChange({ rewardEach: value ?? 1 })} />
        <fieldset className="sm:col-span-2"><legend className={label}>How often</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">{FREQUENCIES.map(([id,name])=><button key={id} type="button" aria-pressed={frequency===id} onClick={()=>onChange({frequency:id})} className={pill(frequency===id)}>{name}</button>)}</div>
          <p className="mt-1.5 text-xs text-muted">Per person. Daily, Weekly and Monthly follow UTC calendar periods.</p></fieldset>
        <NumberField id="reward-cap" label="Max per person" value={state.maxAmountOn===false?null:state.maxAmount} min={state.rewardEach} max={1000000} presets={[100,500,1000]} noLimit onChange={v=>onChange(v===null?{maxAmountOn:false}:{maxAmount:v,maxAmountOn:true})}/>
        <NumberField id="reward-max" label="Stop after, in people" value={state.rewardMax} min={1} max={MAX_REWARD_PEOPLE} presets={[25, 50, 100]} noLimit onChange={value => onChange({ rewardMax: value, ...(value !== null && state.milestoneOn && state.milestoneTarget > value ? { milestoneTarget: value } : {}) })} />
        <p className="text-xs text-muted sm:col-span-2">A new submission is needed for every payout.</p>
      </div>}
      <div className="mt-1 border-t border-line-soft pt-1"><Toggle on={state.milestoneOn} disabled={!state.rewardOn} onChange={milestoneOn=>onChange({milestoneOn,milestoneAction:'reward',...(milestoneOn&&state.rewardMax!==null&&state.milestoneTarget>state.rewardMax?{milestoneTarget:state.rewardMax}:{})})}>Community goal</Toggle></div>
      {state.milestoneOn&&state.rewardOn&&<div className="mt-2 space-y-2"><NumberField id="milestone-target" label="People who take it" value={state.milestoneTarget} min={1} max={state.rewardMax ?? 10000} presets={[5,10,25]} onChange={v=>onChange({milestoneTarget:v??1})}/><p className="text-xs text-muted">When {state.milestoneTarget} {state.milestoneTarget===1?'person takes':'people take'} it, everyone who took it gets the reward.</p>{state.rewardMax!==null&&<p className="text-xs text-muted">Up to {state.rewardMax}, the Stop after limit, so everyone who counts gets paid.</p>}</div>}
      {!state.rewardOn&&<p className="text-xs text-muted">Turn on the reward to set a community goal.</p>}
    </div>
}
