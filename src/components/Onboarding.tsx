import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { Person, Profile } from '../types'
import { welcomeCases, welcomeSteps, welcomeTitle, welcomeTitles, type WelcomeCase, type WelcomeProgress, type WelcomeStep, type WelcomeVersion, type WelcomeStepContent } from '../services/onboarding'
import { canSeeNewcomer } from '../services/permissions'
import ReleaseImage from './ReleaseImage'
import ItemIcon from './ItemIcon'
import Sheet from './Sheet'
import Avatar from './Avatar'
import BrandMark from './BrandMark'
import ProgressMeter from './ProgressMeter'

const houses = ['Chronos','Forge','Quantum','Tachyon']
const questions = ['What pulls you into a project?', 'How do you like to help a team?', 'What keeps you moving forward?']
const options = [['A challenge','A new idea','A tough problem','A chance to build together'],
  ['Make the first move','Connect people','Work out the details','Keep everyone moving'],
  ['Trying something new','Learning with others','Finding a better answer','Seeing what we can finish']]
const timeLabel = (at: string) => new Intl.DateTimeFormat('en',{ dateStyle:'medium',timeStyle:'short' }).format(new Date(at))

export function ReleaseReward({ title, description, onContinue, coin = false, image, eyebrow, children, share }: {
  title:string; description?:string; onContinue():void; coin?:boolean; image?:string; eyebrow?:string; children?:ReactNode
  share?:{ label:string; onShare():void }
}) {
  const id = useId()
  const key = useRef<HTMLButtonElement>(null)
  const shareKey = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const before = document.activeElement
    key.current?.focus({ preventScroll:true })
    return () => { if (before instanceof HTMLElement && before.getClientRects().length) before.focus({preventScroll:true}) }
  }, [])
  const kind = image ? 'anniversary' : coin ? 'arrival' : 'step'
  return <div className="release-reward-layer" data-reward={kind}><div role="dialog" aria-modal="true" aria-labelledby={id}
    className="release-reward" onKeyDown={e => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); return }
      if (e.key === 'Tab') {
        e.preventDefault()
        const next = e.target === key.current && shareKey.current ? shareKey.current : key.current
        next?.focus()
      }
    }}>
    {image && <ReleaseImage className="release-reward-pin" name={image}/>}
    {!coin && !image && <span className="release-reward-tick" aria-hidden="true">✓</span>}
    {eyebrow && <p className="fr-k reward-eyebrow">{eyebrow}</p>}
    <h2 id={id}>{title}</h2>{description && <p>{description}</p>}
    {children}
    <footer className="reward-actions">
      {share && <button ref={shareKey} type="button" className="fr-btn pri lg" onClick={share.onShare}>{share.label}</button>}
      <button ref={key} type="button" className={share ? 'fr-btn gh' : 'fr-btn pri lg'} onClick={onContinue}>{share ? 'Just keep it' : 'Continue'}</button>
    </footer>
  </div></div>
}

export function Onboarding({ viewer, profile, progress, wizard, preview, headStart, privateRows, onChange, onEditDetails, onFinish, onFeed, onBook, hello }: {
  viewer:Person; profile?:Profile; progress:WelcomeProgress; wizard?:Person; preview?:boolean; headStart?:{helps:string;into:string}; privateRows?:[string,string][]
  onChange(progress:WelcomeProgress): void; onEditDetails():void; onFinish():void; onFeed():void; onBook(at:string):void; hello?:WizardHello
}) {
  const [reward,setReward] = useState<WelcomeStep | 'done' | null>(null)
  const [question,setQuestion] = useState(0)
  const [picked,setPicked] = useState<number[]>([])
  const [selectedHouse,setSelectedHouse] = useState(progress.answers.house ?? '')
  const [week,setWeek] = useState(0)
  const [booking,setBooking] = useState<string>()
  const list = welcomeSteps(progress.version,progress.case)
  const [reviewStep,setReviewStep] = useState<WelcomeStep>()
  const current = list.find(step => !progress.completed.includes(step))
  const step = reviewStep ?? current
  const content = step && progress.version.content?.[step]
  const stepIndex = step ? list.indexOf(step) : list.length
  const arrival = step === 'arrival'
  const name = viewer.displayName.split(' ')[0]
  const complete = (answers: WelcomeProgress['answers'] = {}) => {
    if (!step || reward) return
    if (reviewStep) {
      onChange({...progress,answers:{...progress.answers,...answers}})
      setReviewStep(undefined)
      return
    }
    onChange({...progress, completed:[...progress.completed,step],answers:{...progress.answers,...answers}})
    setReward(step)
  }
  const confirmReward = () => {
    if (reward === 'done') {setReward(null);return}
    if (!step && !progress.finished) {
      onFinish()
      setReward('done')
    } else setReward(null)
  }
  const suggested = houses[(picked.reduce((a,b) => a+b,0) + (picked[2] ?? 0)) % houses.length]
  const slots = [1,2,3].map(offset => {
    const at = new Date(); at.setDate(at.getDate()+offset+week*7);at.setHours(10,0,0,0);return at.toISOString()
  })
  return <section className="release-layout welcome-view" data-arrival={arrival}>
    {arrival && <div className="welcome-brand" aria-label="NXTU"><BrandMark/><span>NXTU</span></div>}
    <header className="welcome-meter">
      {!arrival && <><button type="button" className="fr-back" aria-label="Previous onboarding step" onClick={() => stepIndex > 0 ? setReviewStep(list[stepIndex-1]) : onFeed()}>‹</button>
        <Avatar uid={viewer.uid} name={viewer.displayName} size={34}/></>}
      <div><strong className="fr-k">Your card · {stepIndex} of {list.length}</strong><div className="welcome-segments" role="progressbar" aria-label="Your card progress" aria-valuemin={0} aria-valuemax={list.length} aria-valuenow={progress.completed.length}>
        {list.map((value,index) => <span key={value} data-filled={index < progress.completed.length}/>)}</div></div>
      {step === 'tags' && <button type="button" className="fr-btn gh sm ml-auto" onClick={() => complete()}>Later</button>}
    </header>
    <div className="welcome-card-grid">
      {arrival && <ReleaseImage name={content && content.picture || 'character-the-watchman'} alt="" priority className="welcome-cover"/>}
      <section className="welcome-panel">
        {arrival && <p className="fr-k welcome-day">Day one · You’re in</p>}
        {step && <div className="release-heading"><h1>{content && content.headline || (arrival ? `${name}, the crew’s been expecting you.` : welcomeTitle(step))}</h1></div>}
        {!arrival && content && content.picture && <ReleaseImage className="welcome-step-picture" name={content.picture} alt=""/>}
        {!arrival && content && content.text && <p>{content.text}</p>}
        {step?.startsWith('custom-') && <button type="button" className="fr-btn pri mt-3" onClick={() => complete()}>{content && content.button || 'Continue'}</button>}
        {arrival && <><p>{content && content.text || 'X-Teamers all over the world, working, learning and playing together. This takes a few minutes.'}</p><button className="fr-btn pri lg welcome-arrive" onClick={() => complete()}>{content && content.button || 'Step in'}</button></>}
        {step === 'consent' && <form className="release-form" onSubmit={e => {
          e.preventDefault(); const data = new FormData(e.currentTarget)
          complete({slack:data.has('slack'),calendar:data.has('calendar'),noticeAt:new Date().toISOString()})
        }}><p>We keep your card, your contributions and your items. Choose how to hear from NXTU.</p>
          <label><input type="checkbox" name="slack"/> Slack DMs</label><label><input type="checkbox" name="calendar"/> Every event in my Google Calendar</label>
          <button className="tactile-purple" type="submit">{content && content.button || 'Continue'}</button></form>}
        {step === 'identity' && <div className="release-form"><Avatar uid={viewer.uid} name={viewer.displayName} size={60}/><strong>{viewer.displayName}</strong>
          <p>{profile?.roleTitle} · {profile?.city}</p><p>From your X-Team account and records. Your work email and membership start date are fixed.</p>
          <button type="button" className="tactile-purple" onClick={() => complete()}>{content && content.button || 'Keep details'}</button></div>}
        {step === 'private' && <div className="release-form"><p>These details came over from XTU. Only you, admins, Wizards and the Vault team have access for their roles.</p>
          <dl>{privateRows?.map(([label,value]) => <div className="profile-private-row" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <div className="story-actions"><button type="button" className="tactile-black" onClick={onEditDetails}>Edit</button><button type="button" className="tactile-purple" onClick={() => complete()}>{content && content.button || 'Keep'}</button></div>
          <p>Payment details, rates, invoices and nationality stay in XHQ.</p></div>}
        {step === 'tags' && <form className="release-form" onSubmit={e => {
          e.preventDefault();const fields = new FormData(e.currentTarget)
          complete({ helps:String(fields.get('helps')),into:String(fields.get('into')),birthday:String(fields.get('birthday')),copyHeadStart:fields.has('copy') })
        }}>
          {progress.case === 'hired' && headStart && <label><input type="checkbox" name="copy"/> Use the card I started during recruiting</label>}
          <label>Helps with<input className="release-field" name="helps" defaultValue={profile?.helpsWith.join(', ')} placeholder="Skills or topics, separated by commas"/></label>
          <label>Into<input className="release-field" name="into" defaultValue={profile?.into.join(', ')} placeholder="Interests, separated by commas"/></label>
          <label>Birthday (optional)<input type="date" className="release-field" name="birthday"/></label><button className="tactile-purple" type="submit">{content && content.button || 'Continue'}</button>
        </form>}
        {step === 'house' && <div className="release-form">
          {question < questions.length ? <><p>{question+1} of {questions.length}</p><h2>{questions[question]}</h2>{options[question].map((label,index) =>
            <button type="button" key={label} className="tactile-black" onClick={() => {setPicked(values => [...values,index]);setQuestion(value => value+1)}}>{label}</button>)}</> :
            <><p>Suggested House · <strong>{suggested}</strong></p><div className="welcome-houses">{houses.map(house => <button key={house} type="button" aria-pressed={(selectedHouse || suggested) === house} onClick={() => setSelectedHouse(house)}><ReleaseImage landing name={'house-' + house.toLowerCase()} alt={'House ' + house}/><span>{house}</span></button>)}</div><label>Choose a House<select className="release-field" value={selectedHouse || suggested} onChange={e => setSelectedHouse(e.target.value)}>{houses.map(value => <option key={value}>{value}</option>)}</select></label>
              <button type="button" className="tactile-purple" onClick={() => complete({house:selectedHouse||suggested})}>{content && content.button || 'Choose my House'}</button></>}
        </div>}
        {step === 'card' && <form className="release-form" onSubmit={e => {e.preventDefault();complete({announce:new FormData(e.currentTarget).has('announce')})}}>
          <Avatar uid={viewer.uid} name={viewer.displayName} size={72}/><strong>{viewer.displayName}</strong><p>{progress.answers.house ?? profile?.house} · {profile?.roleTitle}</p>
          <p>Your card becomes a New at X-Team post.</p><label><input type="checkbox" name="announce"/> Also share my card in #xhq</label>
          <button className="tactile-purple" type="submit">{content && content.button || 'Finish my card'}</button>
        </form>}
        {!step && <><div className="release-heading"><h1>Your Wizard</h1></div><p>{wizard?.displayName ?? 'Your Wizard'} is here to help you settle in.</p>
          <WizardGreeting key={hello?.text} hello={hello}/>
          <section className="release-group"><header><h2>Book your call</h2></header>
            {progress.booking ? <p>Booked in the demo for {timeLabel(progress.booking)}.</p> : <>
              <p>30 minutes · your time. These are demo slots.</p>
              <div className="release-form">{slots.map(slot => <button type="button" className={booking === slot ? 'tactile-purple' : 'tactile-black'} key={slot} onClick={() => setBooking(slot)}>{timeLabel(slot)}</button>)}</div>
              <div className="story-actions"><button type="button" className="tactile-black" onClick={() => {setWeek(value => value+1);setBooking(undefined)}}>Next week</button>
                <button type="button" className="tactile-purple" disabled={!booking} onClick={() => booking && onBook(booking)}>Book this time</button></div>
            </>}</section>
          <button type="button" className="release-link" onClick={onFeed}>{preview ? 'Back to Onboarding editor' : 'Go to Feed'}</button>
        </>}
      </section>
    </div>
    {reward && <ReleaseReward title={reward === 'done' ? `You’re in, ${name}` : progress.version.content?.[reward]?.headline || welcomeTitle(reward)}
      eyebrow={reward === 'done' ? `All ${list.length} done` : `Step ${progress.completed.length} of ${list.length} done`}
      description={reward === 'tags' ? [progress.answers.helps, progress.answers.into].filter(Boolean).join(' · ') : undefined}
      coin={reward === 'done'} onContinue={confirmReward}>
      {reward === 'done' ? <div className="reward-content">
        <div className="release-card reward-profile"><Avatar uid={viewer.uid} name={viewer.displayName} size={56}/><div>
          <p className="fr-k">X-Teamer{progress.answers.house && ` · House ${progress.answers.house}`}</p><strong>{viewer.displayName}</strong><p>{profile?.roleTitle} · {profile?.city}</p>
          {wizard && <p>Wizard {wizard.displayName.split(' ')[0]}</p>}</div></div>
        <div className="release-card reward-profile"><ReleaseImage width={36} name="badge-ready" alt=""/><div><strong>Achievement: Arrived</strong><p>Your first one. It starts your Story.</p></div></div>
        <div className="release-card reward-profile"><span className="release-reward-coin"><ItemIcon icon="preset:coin" still size={36}/></span><div><strong>+{progress.version.reward} X-Coins welcome</strong><p>First line in your ledger.</p></div></div>
      </div> : <div className="reward-progress"><span className="fr-k">Your card · {progress.completed.length} of {list.length}</span>
        <ProgressMeter label="Reward progress" value={progress.completed.length} max={list.length}/></div>}
    </ReleaseReward>}
  </section>
}

export interface WizardHello { text:string; audio?:Blob }

function WizardHelloForm({ initial,onSave }: {initial?:WizardHello;onSave(value:WizardHello):void}) {
  const [audio,setAudio] = useState(initial?.audio)
  const [audioUrl,setAudioUrl] = useState<string>()
  const [working,setWorking] = useState(false)
  const [error,setError] = useState('')
  const active = useRef<{recorder:MediaRecorder;stream:MediaStream;timer:ReturnType<typeof setTimeout>} | null>(null)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      const session = active.current
      if (!session) return
      clearTimeout(session.timer)
      session.stream.getTracks().forEach(track => track.stop())
    }
  },[])
  useEffect(() => {
    if (!audio) return
    const url = URL.createObjectURL(audio)
    setAudioUrl(url)
    return () => URL.revokeObjectURL(url)
  },[audio])
  const start = async () => {
    if (working || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('A microphone is unavailable. You can save the text version.');return
    }
    setWorking(true);setError('')
    let stream:MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true})
      if (!mounted.current) {stream.getTracks().forEach(track => track.stop());return}
      const recorder = new MediaRecorder(stream)
      const chunks:Blob[] = []
      recorder.ondataavailable = event => {if (event.data.size) chunks.push(event.data)}
      recorder.onstop = () => {
        stream?.getTracks().forEach(track => track.stop())
        if (active.current) clearTimeout(active.current.timer)
        active.current = null
        if (mounted.current) {if (chunks.length) setAudio(new Blob(chunks,{type:recorder.mimeType}));setWorking(false)}
      }
      recorder.start()
      active.current = {recorder,stream,timer:setTimeout(() => recorder.stop(),30_000)}
    } catch {
      stream?.getTracks().forEach(track => track.stop())
      if (mounted.current) {setWorking(false);setError('The microphone couldn’t start. You can save the text version.')}
    }
  }
  return <form className="release-form" onSubmit={e => {
    e.preventDefault();const text=String(new FormData(e.currentTarget).get('hello')).trim()
    if (text && !working) onSave({text,audio})
  }}>
    <button type="button" className="tactile-black" onClick={() => active.current ? active.current.recorder.state === 'recording' && active.current.recorder.stop() : void start()}>{working ? 'Stop recording' : 'Record up to 30 seconds'}</button>
    {audioUrl && <audio src={audioUrl} controls preload="metadata"/>}
    {error && <p role="alert">{error}</p>}
    <label>Text version<textarea name="hello" className="release-field" required maxLength={400} defaultValue={initial?.text}/></label>
    <button className="tactile-purple" type="submit" disabled={working}>Save hello</button>
  </form>
}

function WizardGreeting({hello}: {hello?:WizardHello}) {
  const [url,setUrl] = useState<string>()
  useEffect(() => {
    if (!hello?.audio) return
    const source=URL.createObjectURL(hello.audio)
    setUrl(source)
    return () => URL.revokeObjectURL(source)
  },[hello?.audio])
  return <div>{url && <audio controls src={url} preload="metadata"/>}<p className="mt-3">{hello?.text || 'Your Wizard can leave you a hello here.'}</p></div>
}

export function WizardNewcomers({ actor, people, records, greetings, onHello, onProfile }: {
  actor:Person; people:Person[]; records:Record<string, WelcomeProgress>; greetings:Record<string,WizardHello>
  onHello(uid:string,value:WizardHello):void;onProfile(uid:string,opener:HTMLElement):void
}) {
  const [editing,setEditing] = useState<{uid:string;opener:HTMLElement} | null>(null)
  const rows = Object.entries(records).filter(([,record]) => canSeeNewcomer(actor,record.wizardUid))
  return <section className="release-layout"><div><span className="release-tag pu">Wizard</span><div className="release-heading"><h1>Joining this week</h1></div></div>
    <ul className="release-list">{rows.map(([uid,record]) => {const person=people.find(person => person.uid===uid);return person && <li key={uid} className="release-card achievement-row">
      <Avatar uid={uid} name={person.displayName} size={40}/><div><button className="release-link" onClick={e => onProfile(uid,e.currentTarget)}>{person.displayName}</button>
        <p>{welcomeCases[record.case]} · {record.completed.length} steps done</p><p className={record.booking ? 'text-green' : 'fr-waiting'}>{record.booking ? 'Call booked' : 'Call not booked'}</p></div>
      <button type="button" className="fr-btn gh sm" onClick={e => setEditing({uid,opener:e.currentTarget})}>{greetings[uid] ? 'Edit hello' : 'Record a hello'} <span aria-hidden="true">›</span></button>
    </li>})}</ul>{!rows.length && <p className="release-card release-empty">Your assigned newcomers will appear here.</p>}
        {editing && <Sheet className="release-sheet wizard-record-sheet" title={`A hello for ${people.find(person => person.uid===editing.uid)?.displayName.split(' ')[0] ?? 'your newcomer'}`} returnFocus={editing.opener} onClose={() => setEditing(null)}>
      <WizardHelloForm initial={greetings[editing.uid]} onSave={value => {onHello(editing.uid,value);setEditing(null)}}/>
    </Sheet>}
  </section>
}

export function WelcomeEditor({ version, history, onPublish, onPreview }: {
  version:WelcomeVersion; history:WelcomeVersion[]; onPublish(steps:WelcomeStep[],reward:number,content:WelcomeVersion['content']):void; onPreview(source:WelcomeCase,steps:WelcomeStep[],reward:number,content:WelcomeVersion['content']):void
}) {
  const [steps,setSteps] = useState(version.steps)
  const [reward,setReward] = useState(version.reward)
  const [source,setSource] = useState<WelcomeCase>('new')
  const [historyOpen,setHistoryOpen] = useState(false)
  const [selected,setSelected] = useState<WelcomeStep>(steps[0] ?? 'arrival')
  const [content,setContent] = useState(version.content ?? {})
  const draft = content[selected] ?? {}
  const dirty = reward !== version.reward || steps.join() !== version.steps.join() || JSON.stringify(content) !== JSON.stringify(version.content ?? {})
  const editable = Object.keys(welcomeTitles) as WelcomeStep[]
  return <section className="release-layout"><div className="release-heading"><h1>Onboarding</h1><span className="release-tag ok">Live · version {version.id}</span>
    {dirty && <span className="release-tag gold">Draft changes</span>}
    <div className="report-actions ml-auto"><button className="fr-btn gh sm" onClick={() => setHistoryOpen(value => !value)}>See history</button>
      <button className="fr-btn pri sm" disabled={!steps.length || !dirty} onClick={() => onPublish(steps,reward,content)}>Publish changes</button></div></div>
    {historyOpen && <ul className="release-list">{history.map(row => <li className="release-card story-quote" key={row.id}>Version {row.id} · {row.steps.length} steps · {row.reward} X-Coins</li>)}</ul>}
    <div className="release-tabs" aria-label="Preview as"><span className="fr-k">Preview as</span>{(Object.entries(welcomeCases) as [WelcomeCase,string][]).map(([id,label]) => <button type="button" key={id} aria-pressed={id === source} onClick={() => setSource(id)}>{label}</button>)}</div>
    <div className="welcome-editor-grid">
      <section className="release-card settings-block"><h2>Steps</h2><ol className="release-list">{steps.map((step,index) => <li key={step}>
        <button type="button" className="welcome-editor-step" aria-pressed={selected === step} onClick={() => setSelected(step)}><span>{String(index+1).padStart(2,'0')}</span><strong>{content[step]?.headline || welcomeTitle(step)}</strong>
        <small>{step === 'private' ? 'From XTU' : step === 'house' || step === 'tags' ? 'New and hired' : 'Everyone'}</small>
        {['arrival','consent'].includes(step) && <span className="release-tag pu">Suggested</span>}</button>
      </li>)}</ol>
      <details className="mt-2"><summary className="fr-btn gh sm">+ Add a step</summary>
        <button type="button" className="release-picker-row" onClick={() => {
          const step:WelcomeStep = `custom-${crypto.randomUUID()}`
          setSteps([...steps,step]);setSelected(step)
        }}>New step</button>
        {editable.filter(step => !steps.includes(step)).map(step => <button type="button" key={step} className="release-picker-row" onClick={() => {setSteps([...steps,step]);setSelected(step)}}>{welcomeTitle(step)}</button>)}</details>
      </section>
      <section className="release-card settings-block"><h2>{welcomeTitle(selected)}</h2><div className="release-form">
        {([['headline','Headline'],['text','Text'],['picture','Picture'],['button','Button']] as [keyof WelcomeStepContent,string][]).map(([key,label]) =>
          <label key={key}>{label}{key === 'picture' ? <select className="release-field" value={draft.picture ?? ''} onChange={event => setContent({...content,[selected]:{...draft,picture:event.target.value}})}>
            <option value="">Default artwork</option><option value="character-the-watchman">Watchman</option><option value="event-new-at-x-team">New at X-Team</option></select> :
            <input className="release-field" maxLength={key === 'text' ? 300 : 100} value={draft[key] ?? ''} onChange={event => setContent({...content,[selected]:{...draft,[key]:event.target.value}})}/>}</label>)}
        <label>Arrival reward in X-Coins<input className="release-field" type="number" min={0} max={10000} value={reward} onChange={e => setReward(Math.max(0,Math.min(10000,Number(e.target.value)||0)))}/></label>
        <div className="report-actions"><button type="button" className="fr-btn gh sm" disabled={steps.indexOf(selected) <= 0} onClick={() => {
          if (['arrival','consent'].includes(selected) && !window.confirm('This is a suggested step. Move it anyway?')) return
          const order = [...steps], index = order.indexOf(selected)
          const previous = order[index-1]
          order[index-1] = order[index]
          order[index] = previous
          setSteps(order)
        }}>Move up</button>
        <button type="button" className="fr-btn gh sm bad" disabled={!steps.includes(selected)} onClick={() => {
          if (['arrival','consent'].includes(selected) && !window.confirm('This is a suggested step. Turn it off anyway?')) return
          const next = steps.filter(step => step !== selected)
          setSteps(next);setSelected(next[0] ?? 'arrival')
        }}>Turn off</button></div>
      </div></section>
      <section className="welcome-editor-preview"><span className="fr-k">Phone preview</span><div className="release-card"><ReleaseImage name={draft.picture || 'character-the-watchman'} alt=""/><h2>{draft.headline || welcomeTitle(selected)}</h2>{draft.text && <p>{draft.text}</p>}<button className="fr-btn pri sm" onClick={() => onPreview(source,steps,reward,content)}>{draft.button || 'Preview flow'}</button></div></section>
    </div>
    <OnboardingDataMap/>
  </section>
}

const dataMap = [
  ['Work email','X-Team account','Sign-in and account support','You, Admins and assigned staff with permission','Account policy pending'],
  ['Personal email, phone, address and tax ID','XTU or first Vault order that ships','Ship Vault orders and Wizard packages','You, Admins, Wizards and scoped Vault access','Retention pending approval'],
  ['X-Coins and items','XTU, activity and Vault orders','Credits, inventory and ledger','You and Admins','Retention pending approval'],
  ['Contact choices','Your onboarding choices','Record consent and delivery preferences','You and authorised support','Retention pending approval'],
  ['Wizard hello and booking','Your Wizard and booking choice','Connect newcomers with their Wizard','You and assigned Wizard','Retention pending approval'],
]
function OnboardingDataMap() {
  return <details className="release-card settings-block"><summary>Onboarding data map</summary>
    <p>Proposed retention needs the data protection owner’s review.</p>
    <div className="overflow-x-auto"><table className="settings-matrix"><thead><tr>{['Data','Source','Purpose','Who sees it','Retention'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{dataMap.map(([field,...values]) => <tr key={field}><th scope="row">{field}</th>{values.map(value => <td key={value}>{value}</td>)}</tr>)}</tbody></table></div>
  </details>
}
