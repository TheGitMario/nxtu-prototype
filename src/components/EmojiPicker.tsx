import { publicAssetUrl } from '../services/publicAssetUrl'
import KmfMark from './KmfMark'
import { useEmojiLibrary } from './emojiContext'
import { useRef, useState } from 'react'
import { QUICK_EMOJI } from '../services/feedLogic'
import { HighFiveIcon, SearchIcon } from './icons'
import ItemIcon from './ItemIcon'
import EmojiUpload from './EmojiUpload'
import { canRemoveEmoji } from '../services/emojiLibrary'

const custom = [':xcoin:', ':arena:', ':xhq:', ':vault:', ':forest:']
/** Built-in X-Team emoji art. The official site pointed three of these at artwork names, not files, so they showed as broken images. */
const builtinArt: Record<string,string> = {':arena:':'/art/reference-arena.jpg',':xhq:':'/art/watchman-tabs.jpg',':vault:':'/art/reference-vault.jpg',':forest:':'/art/reference-forest.jpg'}
const names: Record<string,string> = {'🔥':'fire hot','😂':'laugh tears','🎉':'party celebration','👀':'eyes look','🚀':'rocket launch','☕':'coffee','🙏':'thanks pray','💯':'hundred','❤️':'heart love','✅':'check done','👏':'clap applause','✨':'sparkles','😀':'smile happy','😍':'love heart eyes','😎':'cool sunglasses','🤝':'handshake','💪':'strong muscle','🎁':'gift present','high_five':'high five fives'}
export function EmojiGlyph({value}:{value:string}) {
 const {entries,removed}=useEmojiLibrary()
 const entry=entries.find(e=>`:${e.name}:`===value)
 if(entry&&removed.includes(entry.name))return <span className="removed-emoji">{value}</span>
 if(entry)return <img src={publicAssetUrl(entry.image)} alt="" className="custom-emoji-art"/>
 if(value===':xcoin:')return <ItemIcon icon="preset:coin" size={30}/>
 if(value==='high_five')return <HighFiveIcon size={26}/>
 const art=builtinArt[value]
 return art?<img src={publicAssetUrl(art)} alt="" className="custom-emoji-art"/>:<span>{value}</span>
}
const FAVOURITES=['🚀','high_five','❤️','✨','🎉','💯','👀','🤝']
/** One scrolling list: Recent, X-Team, Community, then Standard emoji, with Add emoji at the end. Anyone adds; the person who added one, or an admin, removes it. */
export default function EmojiPicker({onChoose,actionLabel, forReactions = false}:{onChoose(value:string):void;actionLabel:string;forReactions?:boolean}) {
 const {isAdmin,viewerUid,entries,removed,remove,recent,used}=useEmojiLibrary()
 const [managing,setManaging]=useState(false),[notice,setNotice]=useState(''),[confirming,setConfirming]=useState<string|null>(null),manageRef=useRef<HTMLButtonElement>(null)
 const [query,setQuery]=useState(''),[upload,setUpload]=useState(false)
 const press=useRef<number|undefined>(undefined)
 const checkChoice = forReactions ? 'KMF' : '✅'
 const entryOf=(value:string)=>entries.find(e=>`:${e.name}:`===value)
 const emojiName = (value: string) => value === 'KMF' ? 'keep moving forward' : names[value] ?? value
 const matches=(value:string)=>(value+' '+emojiName(value)).toLowerCase().includes(query.trim().toLowerCase())
 const live=(value:string)=>!value.startsWith(':')||!removed.includes(value.slice(1,-1))
 const sections = [
   {label:'Recent', values:(recent.length?recent:FAVOURITES).filter(live)},
   {label:'X-Team', values:[...custom,...entries.filter(e=>e.official).map(e=>`:${e.name}:`)]},
   {label:'Community', values:entries.filter(e=>!e.official).map(e=>`:${e.name}:`)},
   {label:'Standard', values:[...new Set(['😀','😂','😍','😎','👏','🔥','💪','🎁','high_five','❤️',checkChoice,...QUICK_EMOJI])]},
 ]
 const results = sections.map(section => ({...section, values:section.values.filter(value=>matches(value)&&live(value))})).filter(section=>section.values.length||(!query&&section.label==='Community'))
 const removable=(value:string)=>value.startsWith(':')&&(custom.includes(value)?isAdmin:canRemoveEmoji(entryOf(value),isAdmin,viewerUid))
 const mine=entries.some(e=>e.addedBy&&e.addedBy===viewerUid&&!removed.includes(e.name))
 const addedBy=(value:string)=>{const entry=entryOf(value);return entry?.addedByName?`Added by ${entry.addedByName}`:undefined}
 const choose=(value:string)=>{used(value);onChoose(value)}
 const grid=(values:string[])=><div className="emoji-grid">{values.map(value=><div className="emoji-cell" key={value}><button type="button" aria-label={`${actionLabel} ${value}`} title={[emojiName(value),addedBy(value)].filter(Boolean).join(' · ')}
   onPointerDown={e=>{if(e.pointerType==='mouse')return;const who=addedBy(value);if(!who)return;window.clearTimeout(press.current);press.current=window.setTimeout(()=>setNotice(`${value} · ${who}`),500)}}
   onPointerUp={()=>window.clearTimeout(press.current)} onPointerLeave={()=>window.clearTimeout(press.current)} onContextMenu={e=>{if(addedBy(value))e.preventDefault()}}
   onClick={()=>choose(value)}>{forReactions && value === 'KMF' ? <KmfMark />
 : forReactions && value === '❤️' ? <img src={publicAssetUrl('/art/pixel_heart.png')} alt="" width="26" height="26" />
 : <EmojiGlyph value={value}/>}{value.startsWith(':')&&<small>{value}</small>}</button>{managing&&removable(value)&&<button type="button" className="emoji-remove" aria-label={`Remove ${value}`} onClick={()=>{setNotice('');setConfirming(value)}}>×</button>}</div>)}</div>
 return <div className="emoji-picker">{upload?<><button type="button" onClick={()=>setUpload(false)} className="emoji-back">‹ Back to emoji</button><EmojiUpload expanded onAdded={()=>setUpload(false)}/></>:<>
 <label className="emoji-search"><SearchIcon size={17}/><input type="search" aria-label="Search emoji" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search emoji or :shortcode:"/></label>
 <div className="emoji-results">{results.map(section=><div key={section.label}><p className="emoji-label">{section.label}</p>{section.values.length?grid(section.values):<p className="emoji-helper">Nobody has added one yet.</p>}</div>)}
  {!query&&<button type="button" className="emoji-add-tile" onClick={()=>setUpload(true)}><span>+</span> Add emoji</button>}</div>
 {!results.length && <p role="status" className="emoji-empty">No emoji match. Try another search.</p>}
 {(isAdmin||mine)&&<div className="emoji-library-actions"><button ref={manageRef} type="button" aria-pressed={managing} className="emoji-manage" onClick={()=>{setManaging(value=>!value);setConfirming(null)}}>{managing?'Done':isAdmin?'Manage emoji':'Manage your emoji'}</button></div>}
 {confirming&&<div className="emoji-confirm scheduled-actions" role="group" aria-label={`Confirm removing ${confirming}`}><p className="text-sm font-semibold">Remove {confirming}?</p><p className="emoji-helper">It leaves the picker. Old posts will show {confirming} as text.</p><div className="mt-2 flex gap-2"><button type="button" className="sched-btn sched-danger" onClick={()=>{const value=confirming;setConfirming(null);const error=remove(value.slice(1,-1));setNotice(error??`${value} removed.`);requestAnimationFrame(()=>manageRef.current?.focus({preventScroll:true}))}}>Remove</button><button type="button" className="sched-btn sched-secondary" onClick={()=>setConfirming(null)}>Keep it</button></div></div>}
 {notice&&<p role="status" className="emoji-helper">{notice}</p>}
 </>}</div>
}
