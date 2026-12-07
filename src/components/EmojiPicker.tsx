import { publicAssetUrl } from '../services/publicAssetUrl'
import KmfMark from './KmfMark'
import { useEmojiLibrary } from './emojiContext'
import { useRef, useState } from 'react'
import { galleryArtwork } from '../services/visualAssets'
import { QUICK_EMOJI } from '../services/feedLogic'
import { HighFiveIcon, SearchIcon } from './icons'
import ItemIcon from './ItemIcon'
import EmojiUpload from './EmojiUpload'

const custom = [':xcoin:', ':arena:', ':xhq:', ':vault:', ':forest:']
const names: Record<string,string> = {'🔥':'fire hot','😂':'laugh tears','🎉':'party celebration','👀':'eyes look','🚀':'rocket launch','☕':'coffee','🙏':'thanks pray','💯':'hundred','❤️':'heart love','✅':'check done','👏':'clap applause','✨':'sparkles','😀':'smile happy','😍':'love heart eyes','😎':'cool sunglasses','🤝':'handshake','💪':'strong muscle','🎁':'gift present','high_five':'high five fives'}
export function EmojiGlyph({value}:{value:string}) {
 const {entries}=useEmojiLibrary()
 const entry=entries.find(e=>`:${e.name}:`===value)
 if(entry)return <img src={entry.image} alt="" className="custom-emoji-art"/>
 if(value===':xcoin:')return <ItemIcon icon="preset:coin" size={30}/>
 if(value==='high_five')return <HighFiveIcon size={26}/>
 const index=custom.indexOf(value)
 return index>0?<img src={publicAssetUrl(galleryArtwork[(index-1)%galleryArtwork.length])} alt="" className="custom-emoji-art"/>:<span>{value}</span>
}
export default function EmojiPicker({onChoose,actionLabel, forReactions = false}:{onChoose(value:string):void;actionLabel:string;forReactions?:boolean}) {
 const {isAdmin,entries,removed,remove}=useEmojiLibrary()
 const [managing,setManaging]=useState(false),[notice,setNotice]=useState(''),manageRef=useRef<HTMLButtonElement>(null)
 const [tab,setTab]=useState<'emoji'|'team'>('emoji'),[query,setQuery]=useState(''),[upload,setUpload]=useState(false)
 const checkChoice = forReactions ? 'KMF' : '✅'
 const emojiName = (value: string) => value === 'KMF' ? 'keep moving forward' : names[value] ?? value
 const matches=(value:string)=>(value+' '+emojiName(value)).toLowerCase().includes(query.trim().toLowerCase())
 const sections = tab === 'team' ? [
   {label:'Made by X-Team', values:[...custom,...entries.filter(e=>e.official).map(e=>`:${e.name}:`)]},
 ] : [
   {label:'Your favourites', values:['🚀','high_five','❤️','✨','🎉','💯','👀','🤝']},
   {label:'Everything', values:[...new Set(['😀','😂','😍','😎','👏','🔥','💪','🎁','high_five','❤️',checkChoice,...QUICK_EMOJI])]},
   {label:'Community emoji', values:entries.filter(e=>!e.official).map(e=>`:${e.name}:`)},
 ]
 const results = sections.map(section => ({...section, values:section.values.filter(value=>matches(value)&&(!value.startsWith(':')||!removed.includes(value.slice(1,-1))))})).filter(section=>section.values.length)
 const grid=(values:string[])=><div className="emoji-grid">{values.map(value=><div className="emoji-cell" key={value}><button type="button" aria-label={`${actionLabel} ${value}`} title={emojiName(value)} onClick={()=>onChoose(value)}>{forReactions && value === 'KMF' ? <KmfMark />
 : forReactions && value === '❤️' ? <img src={publicAssetUrl('/art/pixel_heart.png')} alt="" width="26" height="26" />
 : <EmojiGlyph value={value}/>}{value.startsWith(':')&&<small>{value}</small>}</button>{isAdmin&&managing&&value.startsWith(':')&&<button type="button" className="emoji-remove" aria-label={`Remove ${value}`} onClick={()=>{const error=remove(value.slice(1,-1));setNotice(error??`${value} removed from the picker for this session.`);requestAnimationFrame(()=>manageRef.current?.focus({preventScroll:true}))}}>×</button>}</div>)}</div>
 return <div className="emoji-picker" data-tab={tab}>{upload?<><button type="button" onClick={()=>setUpload(false)} className="emoji-back">‹ Back to emoji</button><EmojiUpload expanded official={tab==='team'} onAdded={()=>setUpload(false)}/></>:<>
 <div role="tablist" aria-label="Emoji library" className="emoji-tabs">{(['emoji','team'] as const).map(value=><button type="button" role="tab" key={value} aria-selected={tab===value} onClick={()=>{setTab(value);setQuery('')}}>{value==='emoji'?'Emoji':'Made by X-Team'}</button>)}</div>
 <label className="emoji-search"><SearchIcon size={17}/><input type="search" aria-label="Search emoji" value={query} onChange={e=>setQuery(e.target.value)} placeholder={tab==='emoji'?'Search all emoji':'Search :xcoin:, :arena:…'}/></label>
 <div className="emoji-results">{results.map(section=><div key={section.label}><p className="emoji-label">{section.label}</p>{grid(section.values)}</div>)}</div>
 {!results.length && <p role="status" className="emoji-empty">No emoji match. Try another search.</p>}
 <div className="emoji-library-actions"><button type="button" aria-label="Add an emoji" className="emoji-add-tile" onClick={()=>setUpload(true)}><span>+</span> Add an emoji</button>{isAdmin&&<button ref={manageRef} type="button" aria-pressed={managing} className="emoji-manage" onClick={()=>setManaging(value=>!value)}>{managing?'Done managing':'Manage emoji'}</button>}</div>
 <p className="emoji-helper">Anyone can add one; admins can remove any.</p>
 {notice&&<p role="status" className="emoji-helper">{notice}</p>}
 </>}</div>
}
