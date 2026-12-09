import ReleaseImage from "./ReleaseImage"
import { DEMO_NOW } from '../services/feedLogic'
import DateTimeField from './DateTimeField'
import BannerPreview from './BannerPreview'
import BannerImagePicker from './BannerImagePicker'
import { bannerImage } from '../services/visualAssets'
import { useState } from 'react'
import type { Banner, ItemDefinition, Person } from '../types'
import { MAX_BANNERS, allPosts, bannerInventory, globalPostTarget, globalEventTarget, bannersFor, isAdmin, itemBalance, itemsFor, submissionsFor, type AdminAction, type SocialState, type SocialWorld } from '../services/socialState'
import { EconomySummary } from './AdminRelease'
import { itemCategories, itemCategory, itemEnded } from '../services/releaseItems'
import ItemIcon from './ItemIcon'
import Sheet from './Sheet'
import SpaceSubmissions from './SpaceSubmissions'
import { BoxIcon, CheckIcon, CoinIcon, PersonIcon } from './icons'

export type AdminTab = 'Items' | 'Banners' | 'Space Submissions'
const presets = [['preset:coin','Coin'],['preset:cane','Candy cane'],['preset:arena','Arena'],['preset:star','Star'],['preset:badge','Badge'],['preset:key','Key'],['preset:ticket','Ticket'],['preset:shard','Shard'],['preset:stamp','Stamp'],['preset:sticker','Sticker']]
const now = () => crypto.randomUUID()
export default function Admin({ world, state, viewer, tab, onTab, onAction, initialBannerId, onClearBanner, onAddSpace, embedded = false }: {
 world: SocialWorld; state: SocialState; viewer: Person; tab: AdminTab; onTab(t: AdminTab): void; onAction(action: AdminAction, key: string): string | null; initialBannerId: string | null; onClearBanner(): void; embedded?:boolean; onAddSpace?:Parameters<typeof SpaceSubmissions>[0]['onSubmit']
}) {
 const [itemQuery,setItemQuery] = useState('')
 const [itemFilter,setItemFilter] = useState('')
 const [showEnded,setShowEnded] = useState(false)
 const [spaceFilter,setSpaceFilter] = useState('Waiting')
 const [editingItem, setEditingItem] = useState<{ item: ItemDefinition; create: boolean; opener: HTMLElement } | null>(null)
 const [editingBanner, setEditingBanner] = useState<{ banner: Banner; create: boolean; opener: HTMLElement | null } | null>(null)
 const [person, setPerson] = useState(viewer.uid), [itemId, setItemId] = useState('xcoin'), [delta,setDelta] = useState(''), [reason,setReason] = useState('')
 const [error,setError] = useState(''), [success,setSuccess] = useState('')
 const [removing,setRemoving] = useState<{ id: string; opener: HTMLElement } | null>(null)
 const [review,setReview] = useState<{ id: string; decision: 'approved' | 'changes_requested' | 'rejected'; opener: HTMLElement } | null>(null)
 const [reviewReason,setReviewReason] = useState('')
 const items = itemsFor(world,state), banners = bannersFor(world.banners ?? [],state,world), submissions = submissionsFor(world,state)
 const activeIds = banners.map(b => b.id)
 const inventory = [...banners, ...bannerInventory(world.banners ?? [],state).filter(b => !activeIds.includes(b.id))]
 const selectedBanner = initialBannerId ? inventory.find(b => b.id === initialBannerId) : undefined
 const report = (a: AdminAction, message: string) => { const error = onAction(a,now()); setError(error ?? ''); setSuccess(error ? '' : message); return error }
 if (!isAdmin(world,viewer)) return <p role="alert">Switch to Admin in the dev bar to use these tools.</p>
 const recent = state.ledger.filter(e => e.why === 'admin_correction').slice(-5).reverse()
 return <div className="admin-view space-y-5">
  {!embedded && <><header><h1 className="text-[30px]">Admin</h1><p className="mt-1 text-sm text-muted">Manage the fictional demo. Changes are live for every persona until Reset.</p></header>
  <nav aria-label="Admin tools" className="admin-tabs">{(['Items','Banners','Space Submissions'] as const).map(t => <button type="button" key={t} aria-current={tab === t ? 'page' : undefined} onClick={()=>{onTab(t);setError('');setSuccess('')}} className={tab === t ? 'bg-action text-on-action' : 'text-muted'}>{t}{t === 'Space Submissions' && ` (${submissions.filter(s => !state.reviews[s.id]).length})`}</button>)}</nav></>}
  {error && <p role="alert" className="text-sm text-red">{error}</p>}{success && <p role="status" className="text-sm text-green">{success}</p>}
  {tab === 'Items' && <>
   <header className="release-heading"><h1>Items and economy</h1><span className="release-tag pu">Demo numbers</span><button type="button" className="fr-btn pri sm ml-auto" onClick={e=>setEditingItem({item:{id:`item-${now()}`,name:'',icon:'preset:star',showInTopBar:false},create:true,opener:e.currentTarget})}>+ New item</button></header>
   <EconomySummary world={world} state={state} viewer={viewer}/>
   <div className="release-tabs"><button aria-selected={!showEnded} onClick={() => setShowEnded(false)}>Live · {items.filter(item => !itemEnded(item)).length}</button>
    <button aria-selected={showEnded} onClick={() => setShowEnded(true)}>Ended · {items.filter(item => itemEnded(item)).length}</button>
    <button aria-pressed={!itemFilter} onClick={() => setItemFilter('')}>All types</button>
    {Object.entries(itemCategories).map(([id,label]) => <button key={id} aria-pressed={itemFilter === id} onClick={() => setItemFilter(id)}>{label}</button>)}
    <input className="release-field fr-filter-search" aria-label="Find an item" placeholder="Find an item" value={itemQuery} onChange={e => setItemQuery(e.target.value)}/>
   </div>
   <section className="release-card admin-panel" aria-label="Configurable items">
    <table className="admin-items-table"><thead><tr>{['Item','Type','Held','Top bar','Ends','Edit'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{items.filter(item => itemEnded(item)===showEnded && (!itemFilter || itemCategory(item)===itemFilter) && item.name.toLowerCase().includes(itemQuery.toLowerCase())).map(item => {
        const vault = itemCategory(item)==='vault'
        const held = vault
          ? [...(world.orders ?? []),...state.orders].filter(order => order.itemLabel===item.name).length + (item.id==='vault-tee'?211:0)
          : (world.people ?? []).reduce((total,owner) => total+itemBalance(world,state,owner.uid,item.id),0)
        return <tr key={item.id}>
          <th scope="row"><span><ItemIcon icon={item.icon} size={27}/>{item.name}</span></th>
          <td data-column="Type">{itemCategories[itemCategory(item)]}</td>
          <td data-column="Held">{held.toLocaleString('en-US')} {vault ? 'owned' : 'held'}</td>
          <td data-column="Top bar"><button type="button" role="switch" aria-checked={item.showInTopBar} aria-label={`Show ${item.name} on top bar`}
            className={item.showInTopBar ? 'release-tag ok' : 'release-tag'} onClick={() => report({kind:'save_item',item:{...item,showInTopBar:!item.showInTopBar},create:false},'Top bar updated.')}>{item.showInTopBar?'On':'Off'}</button></td>
          <td data-column="Ends">{item.season ? `With Season ${item.season.replace(/^S/,'')}` : item.endsAt?.slice(0,10) ?? 'Never'}</td>
          <td><button type="button" aria-label={`Edit ${item.name}`} className="fr-btn gh sm" onClick={e=>setEditingItem({item,create:false,opener:e.currentTarget})}>Edit</button></td>
        </tr>
      })}</tbody>
    </table>
   </section>
   <section className="admin-panel" aria-labelledby="adjust-title"><h2 id="adjust-title" className="text-xl">Grant or adjust a balance</h2><p className="mt-1 text-sm text-muted">Signed adjustments create a private ledger entry. Balances can never go below zero.</p>
    <form className="admin-adjust mt-4" onSubmit={e=>{e.preventDefault();if(!report({kind:'adjust',uid:person,itemId,delta:Number(delta),reason},'Balance adjusted. The ledger entry is live.')){setDelta('');setReason('')}}}>
     <label className="space-field">Fictional X-Teamer<select value={person} onChange={e=>setPerson(e.target.value)}>{world.people?.map(p=><option key={p.uid} value={p.uid}>{p.displayName}</option>)}</select></label>
     <label className="space-field">Item<select value={itemId} onChange={e=>setItemId(e.target.value)}>{items.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
     <label className="space-field">Adjustment (+ or −)<input type="number" required min={-1000000} max={1000000} step={1} value={delta} placeholder="25 or -10" onChange={e=>setDelta(e.target.value)}/><span className="text-xs text-muted">Current: {itemBalance(world,state,person,itemId).toLocaleString('en-US')} · After: {(itemBalance(world,state,person,itemId)+(Number(delta)||0)).toLocaleString('en-US')}</span></label>
     <label className="space-field">Reason<input required maxLength={200} value={reason} placeholder="Fictional demo correction" onChange={e=>setReason(e.target.value)}/></label>
     <button className="primary-button">Apply adjustment</button>
    </form>
   </section>
   <section className="admin-panel"><h2 className="text-xl">Recent adjustments</h2>{recent.length ? <ol className="mt-2 divide-y divide-line">{recent.map(e=><li className="py-3 text-sm" key={e.id}><div className="flex justify-between gap-3"><span>{world.people?.find(p=>p.uid===e.uid)?.displayName}</span><strong className="text-right tabular-nums">{e.delta>0?'+':''}{e.delta} {items.find(i=>i.id===e.itemTypeId)?.name}</strong></div><p className="mt-1 break-words text-xs text-muted">{e.reason} · Balance after: {e.balanceAfter}</p></li>)}</ol>:<p className="mt-3 text-sm text-muted">No adjustments yet.</p>}</section>
  </>}
  {tab === 'Banners' && <section className="admin-panel"><div className="admin-section-head"><div><h2 className="text-xl">Feed hero banners</h2><p className="mt-1 text-sm text-muted">{banners.length} active · Up to 3 at a time</p></div><button type="button" className="primary-button" onClick={e=>setEditingBanner({create:true,opener:e.currentTarget,banner:{id:`banner-${now()}`,order:banners.length+1,title:'',line:'',buttonText:'Open',buttonColor:'purple',tone:'ink',dotTone:'light',image:'/art/watchman-tabs.jpg',lastEditedAt:'',lastEditedByUid:viewer.uid,target:{kind:'space',value:'vault'}}})}>+ Add banner</button></div>
   {banners.length === MAX_BANNERS && <p className="mb-3 text-xs text-muted">All three slots are in use. Choose a future start date for a new banner.</p>}
   <ol className="admin-banner-list">{inventory.map((b,index)=><li key={b.id} className="rounded-xl border border-line p-4"><ReleaseImage name={bannerImage(b.image)} alt="" style={{objectPosition:`${b.mobileFocal?.x ?? 65}% ${b.mobileFocal?.y ?? 50}%`}} imgClassName="mb-3 aspect-[3/1] w-full rounded-lg object-cover" /><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs text-muted"><span className="event-kind">{activeIds.includes(b.id) ? 'Active' : !state.inactiveBannerIds?.includes(b.id) && b.startsAt && Date.parse(b.startsAt) > DEMO_NOW ? 'Scheduled' : 'Inactive'}</span>{activeIds.includes(b.id) && ` · Position ${index+1}`}</p><h3 className="mt-1 break-words text-xl">{b.title}</h3><p className="mt-2 text-sm">{b.line}</p><p className="mt-2 text-xs text-muted">{b.buttonText} · {b.target?.kind ?? (b.eventId ? 'event' : 'post')} destination</p></div></div><p className="mt-3 text-xs text-muted">Last edited by {world.people?.find(p=>p.uid===b.lastEditedByUid)?.displayName} · {new Date(b.lastEditedAt).toLocaleString()}</p><div className="mt-3 flex flex-wrap gap-3"><button type="button" className="admin-text-action" onClick={e=>setEditingBanner({banner:b,create:false,opener:e.currentTarget})}>Edit banner</button><button type="button" className="admin-text-action" disabled={index===0 || !activeIds.includes(b.id)} aria-label={`Move ${b.title} up`} onClick={()=>{const ids=banners.map(b=>b.id);[ids[index-1],ids[index]]=[ids[index],ids[index-1]];report({kind:'reorder',ids},'Banner order updated.')}}>↑ Up</button><button type="button" className="admin-text-action" disabled={index>=banners.length-1} aria-label={`Move ${b.title} down`} onClick={()=>{const ids=banners.map(b=>b.id);[ids[index+1],ids[index]]=[ids[index],ids[index+1]];report({kind:'reorder',ids},'Banner order updated.')}}>↓ Down</button><button type="button" className="admin-text-action text-red" disabled={state.inactiveBannerIds?.includes(b.id)} onClick={e=>setRemoving({id:b.id,opener:e.currentTarget})}>Take it down</button></div></li>)}</ol>{!banners.length && <p className="text-sm text-muted">No active banners. Add one to show it on Feed.</p>}
  </section>}
  {tab === 'Space Submissions' && <section className="release-layout"><div className="release-heading"><h1>{embedded ? 'Spaces' : 'Space submissions'}</h1>
    {onAddSpace && <SpaceSubmissions active showAdd compact pending={[]} onSubmit={onAddSpace}/>}</div>
    <div className="release-tabs">{['Waiting','Live','Ended'].map(value => <button key={value} aria-selected={spaceFilter===value} onClick={() => setSpaceFilter(value)}>{value}</button>)}</div>
    <p className="text-sm text-muted">Simulated engineer review. Approval adds a fictional directory preview. No app, code, images or requested data access are loaded or granted.</p>
    <ul className="admin-space-cards">{submissions.filter(s => spaceFilter === 'Waiting' ? !state.reviews[s.id] : spaceFilter === 'Live' ? state.reviews[s.id]?.status === 'approved' && (!s.endsAt || Date.parse(s.endsAt) > DEMO_NOW) : state.reviews[s.id]?.status === 'rejected' || (!!s.endsAt && Date.parse(s.endsAt) <= DEMO_NOW)).map(s => {
      const review = state.reviews[s.id]
      const openReview = (decision:'approved'|'changes_requested'|'rejected',opener:HTMLElement) => {
        setReview({id:s.id,decision,opener});setReviewReason('');setError('')
      }
      return <li key={s.id} className="release-card admin-space-card">
        <ReleaseImage name={s.id === 'submission-seed-1' ? 'row-arena' : 'space-xforest-cover'} landing={s.id === 'submission-seed-1'} className="admin-space-cover" alt=""/>
        <div className="admin-space-details"><div className="release-heading"><h2>{s.name}</h2><span className={review?.status === 'approved' ? 'release-tag ok' : review?.status === 'rejected' ? 'release-tag bad' : 'release-tag gold'}>{review?.status ?? 'Waiting'}</span></div>
          <p>Submitted by {world.people?.find(p=>p.uid===s.uid)?.displayName}</p>
          <div className="story-actions"><span className="release-tag">{s.opensWith === 'bars_off' ? 'Opens full screen' : 'Bars on'}</span><span className="release-tag">{s.endsAt?.slice(0,10) ?? 'No end date'}</span></div>
          <dl className="admin-space-permissions"><div><dt><PersonIcon size={16}/>Knows who’s looking</dt><dd>{s.permissions.whoIsLooking ? '✓ Yes' : 'No'}</dd></div>
            <div><dt><CoinIcon size={16}/>Gives or spends with your OK</dt><dd>{s.permissions.items ? '✓ Yes' : 'No'}</dd></div>
            <div><dt><BoxIcon size={16}/>Posts in the feed</dt><dd>{s.permissions.postInHome ? '✓ Yes' : 'No'}</dd></div></dl>
          <details><summary className="fr-k">Engineer review</summary><ul><li>Check the app and its requested permissions.</li><li>Review the artwork before publishing.</li></ul><p>{s.link}</p><p>{s.picture}</p><p>Give limit: {s.givePerPersonMax} per person.</p></details>
          {review ? <p>{review.reason}</p> : <div className="report-actions">
            <button type="button" className="fr-btn pri sm" onClick={event => openReview('approved',event.currentTarget)}><CheckIcon size={14}/>Approve</button>
            <button type="button" className="fr-btn gh sm" onClick={event => openReview('changes_requested',event.currentTarget)}>Ask for changes</button>
            <button type="button" className="fr-btn gh sm bad" onClick={event => openReview('rejected',event.currentTarget)}>Reject</button></div>}
        </div></li>
    })}</ul>{!submissions.length && <p className="release-empty">No Space submissions yet.</p>}</section>}
  {editingItem && <ItemForm {...editingItem} onClose={()=>setEditingItem(null)} onSave={item=>{const error=onAction({kind:'save_item',item,create:editingItem.create},now());if(!error)setEditingItem(null);return error}}/>}
  {(editingBanner || selectedBanner) && <BannerForm key={editingBanner?.banner.id ?? selectedBanner!.id} banner={editingBanner?.banner ?? selectedBanner!} create={editingBanner?.create ?? false} opener={editingBanner?.opener ?? null} world={world} state={state} onClose={()=>{setEditingBanner(null);onClearBanner()}} onSave={banner=>{const error=onAction({kind:'save_banner',banner,create:editingBanner?.create??false},now());if(!error){setEditingBanner(null);onClearBanner()}return error}}/>}
  {removing && <Sheet title="Take down banner?" returnFocus={removing.opener} onClose={()=>setRemoving(null)}><p className="mb-4 text-sm">It will leave Feed immediately for every persona.</p><button type="button" className="primary-button" onClick={()=>{report({kind:'remove_banner',id:removing.id},'Banner taken down.');setRemoving(null)}}>Confirm take down</button></Sheet>}
  {review && <Sheet title={review.decision==='approved'?'Approve Space preview':review.decision==='changes_requested'?'Ask for changes':'Reject submission'} returnFocus={review.opener} onClose={()=>setReview(null)}><form className="space-y-4" onSubmit={e=>{e.preventDefault();if(!report({kind:'review',id:review.id,decision:review.decision,reason:reviewReason},review.decision==='approved'?'Approved preview added to the Spaces directory.':review.decision==='changes_requested'?'Returned to the submitter.':'Submission rejected.'))setReview(null)}}><p className="text-sm text-muted">This is a fictional review. Approval publishes only a safe directory stand-in.</p><label className="space-field">{review.decision==='changes_requested'?'Note to submitter':'Review reason'}<input required maxLength={200} value={reviewReason} onChange={e=>setReviewReason(e.target.value)}/></label><>{error&&<p role="alert" className="text-sm text-red">{error}</p>}</><button className="primary-button">{review.decision==='approved'?'Confirm approval':review.decision==='changes_requested'?'Send note':'Confirm rejection'}</button></form></Sheet>}
 </div>
}
function ItemForm({item,create,opener,onSave,onClose}:{item:ItemDefinition;create:boolean;opener:HTMLElement;onSave(i:ItemDefinition):string|null;onClose():void}) {
 const [draft,setDraft]=useState(item),[error,setError]=useState('')
 const kind=draft.icon.split(':')[0], value=draft.icon.slice(kind.length+1)
 return <Sheet title={create?'Create item':'Edit item'} returnFocus={opener} onClose={onClose}><form className="space-y-4" onSubmit={e=>{e.preventDefault();setError(onSave(draft)??'')}}><label className="space-field">Name<input required maxLength={60} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><fieldset className="release-form"><legend>Inventory</legend>
 <label>Type<select className="release-field" value={itemCategory(draft)} onChange={e => setDraft({...draft,type:e.target.value as ItemDefinition['type']})}>{Object.entries(itemCategories).map(([id,label]) => <option key={id} value={id}>{label}</option>)}</select></label>
 {draft.id !== 'xcoin' && <label>Ends<select className="release-field" value={draft.season ?? ''} onChange={e => setDraft({...draft,season:e.target.value || undefined,endsAt:e.target.value ? '2027-01-01T00:00:00Z' : null})}><option value="">Never</option><option value="S13">With Season 13</option></select></label>}
 </fieldset><label className="space-field">Picture / icon type<select value={kind} onChange={e=>setDraft({...draft,icon:e.target.value==='preset'?'preset:star':e.target.value==='emoji'?'emoji:⭐':e.target.value==='badge'?'badge:XP':'image:'})}><option value="preset">Preset</option><option value="emoji">Emoji</option><option value="badge">Badge</option><option value="image">Image URL (fictional)</option></select></label>{kind==='preset'?<label className="space-field">Preset<select value={draft.icon} onChange={e=>setDraft({...draft,icon:e.target.value})}>{presets.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>:<label className="space-field">{kind==='image'?'Image URL':kind==='badge'?'Badge text (1–4 letters or digits)':'Emoji'}<input required maxLength={kind==='image'?500:kind==='badge'?4:16} value={value} onChange={e=>setDraft({...draft,icon:`${kind}:${e.target.value}`})}/></label>}<p className="text-xs text-muted">Image URLs must use fictional HTTPS .example hosts. They are stored as metadata and shown with a picture stand-in.</p><div className="flex items-center gap-3"><ItemIcon icon={draft.icon} size={28}/><span className="text-sm">{draft.name || 'Item preview'}</span></div><label className="flex gap-3 text-sm"><input type="checkbox" checked={draft.showInTopBar} onChange={e=>setDraft({...draft,showInTopBar:e.target.checked})}/>Show on top bar</label>{error&&<p role="alert" className="text-sm text-red">{error}</p>}<button className="primary-button">{create?'Create item':'Save item'}</button></form></Sheet>
}
export function BannerForm({banner,create,opener,world,state,onSave,onClose,inline = false}:{inline?:boolean;banner:Banner;create:boolean;opener:HTMLElement|null;world:SocialWorld;state:SocialState;onSave(b:Banner):string|null;onClose():void}) {
 const [b,setB]=useState({...banner,image:banner.image??'preset:pixel',target:banner.target??{kind:banner.eventId?'event' as const:'post' as const,value:banner.eventId??banner.postId??'p03'}}),[error,setError]=useState(''),[imageBusy,setImageBusy]=useState(false)
 const posts = allPosts(world,state)
 const otherBanners = bannersFor(world.banners ?? [],state,world).filter(row => row.id !== b.id)
 const targets=b.target.kind==='space'?world.spaces??[]:b.target.kind==='post'?posts.filter(globalPostTarget):(world.upNext??[]).filter(e=>globalEventTarget(e,world.groups))
 const field=(key:'title'|'line'|'buttonText',label:string,max:number)=><label className="space-field">{label}<input required maxLength={max} value={b[key]} onChange={e=>setB({...b,[key]:e.target.value})}/></label>
 const form = <form className="space-y-4" onSubmit={e=>{e.preventDefault();setError(onSave(b)??'')}}><BannerImagePicker focal={b.mobileFocal} value={b.image} onChange={image=>setB(previous=>({...previous,image}))} onBusy={setImageBusy} />{field('title','Title',80)}{field('line','One line',160)}{field('buttonText','Button text',30)}<div className="grid gap-4 sm:grid-cols-2"><fieldset className="banner-colours"><legend>Colour</legend>{(['white','black','purple'] as const).map(v=><button type="button" key={v} aria-label={`${v} button colour`} aria-pressed={b.buttonColor===v} style={{background:v==='purple'?'#6D24E5':v==='black'?'#0B0B0C':'#FFFFFF'}} onClick={()=>setB({...b,buttonColor:v})}/>)}</fieldset><label className="space-field">Banner style<select value={b.tone} onChange={e=>setB({...b,tone:e.target.value as Banner['tone'],dotTone:e.target.value==='ink'?'light':'dark'})}>{['ink','gold','light'].map(v=><option key={v}>{v}</option>)}</select></label></div><label className="space-field">Goes to<select aria-label="Banner destination type" value={b.target.kind} onChange={e=>{const kind=e.target.value as typeof b.target.kind;setB({...b,target:{kind,value:kind==='space'?'vault':kind==='post'?'p03':kind==='event'?world.upNext?.find(e=>globalEventTarget(e,world.groups))?.id??'':'https://nxtu.example/demo'}})}}>{['space','post','link','event'].map(v=><option key={v} value={v}>{v==='space'?'A Space':v==='post'?'A post':v==='link'?'A link':'An event'}</option>)}</select></label>{b.target.kind==='link'?<label className="space-field">Fictional destination URL<input required type="url" value={b.target.value} onChange={e=>setB({...b,target:{...b.target,value:e.target.value}})}/></label>:<label className="space-field">Destination<select aria-label="Banner destination" value={b.target.value} onChange={e=>setB({...b,target:{...b.target,value:e.target.value}})}>{targets.map(t=><option key={t.id} value={t.id}>{'name' in t?String(t.name):'title' in t?String(t.title):String(t.body).slice(0,60)}</option>)}</select></label>}<div className="space-y-4">{(['startsAt','endsAt'] as const).map(key=><DateTimeField key={key} label={key==='startsAt'?'From':'Until'} optional value={b[key]??''} onChange={value=>setB({...b,[key]:value||null})}/>)}</div><BannerPreview banner={b} otherBanners={otherBanners} events={world.upNext ?? []} posts={posts} onFocal={(field,focal)=>setB(previous=>({...previous,[field]:focal}))}/>{error&&<p role="alert" className="text-sm text-red">{error}</p>}<div className="banner-save-actions"><button type="button" onClick={onClose}>Cancel</button><button disabled={imageBusy} className="primary-button">Save banner</button></div></form>
 return inline ? <section className="inline-banner-editor" aria-label="Edit banner"><h2>Edit banner</h2>{form}</section> : <Sheet title={create?'Add banner':'Edit banner'} wide returnFocus={opener} onClose={onClose}>{form}</Sheet>
}
