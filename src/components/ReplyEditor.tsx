import { publicAssetUrl } from '../services/publicAssetUrl'
import type { GifItem } from '../services/gifProvider'
import { MediaPickerTrigger } from './GifPicker'
import { GifPreview } from './GifAttachment'
import { useRef,useState } from 'react'
import type { Person } from '../types'
import { AtIcon,PhotoIcon } from './icons'
import MentionPicker from './MentionPicker'
import { useDismiss } from './useDismiss'
import { galleryArtwork } from '../services/visualAssets'

/** Shared participation editor. Text stays controlled by its existing sheet/service. */
export default function ReplyEditor({id,text,onChange,people,viewerUid,placeholder,maxLength=2000,photo,onPhoto,gif,onGif}:{id:string;text:string;onChange(value:string):void;people:Person[];viewerUid:string;placeholder?:string;maxLength?:number;photo?:boolean;onPhoto?():void;gif?:GifItem;onGif?(item:GifItem|undefined):void}) {
 const box=useRef<HTMLTextAreaElement>(null),[mention,setMention]=useState(false)
 const mentionRef=useDismiss(mention,()=>setMention(false))
 const insert=(value:string)=>{const start=box.current?.selectionStart??text.length,end=box.current?.selectionEnd??text.length;onChange((text.slice(0,start)+value+text.slice(end)).slice(0,maxLength));requestAnimationFrame(()=>{box.current?.focus();box.current?.setSelectionRange(start+value.length,start+value.length)})}
 return <div className="participation-editor">
  {gif && onGif && <GifPreview item={gif} onRemove={()=>onGif(undefined)} />}
  <textarea ref={box} id={id} value={text} onChange={e=>onChange(e.target.value)} placeholder={placeholder} maxLength={maxLength} rows={4}/>
  {photo&&<div className="participation-photo"><img src={publicAssetUrl(galleryArtwork[0])} alt="Attached demo photo"/><button type="button" onClick={onPhoto}>Remove photo</button></div>}
  <div className="editor-toolbar">
   <MediaPickerTrigger customerId={viewerUid} onEmoji={insert} onOpen={()=>setMention(false)} onSelect={onGif} />
   {onPhoto&&<button type="button" aria-label="Add a photo (simulated)" aria-pressed={photo} onClick={onPhoto}><PhotoIcon size={19}/></button>}
   <div ref={mentionRef}><button type="button" aria-label="Mention someone" aria-expanded={mention} onClick={()=>{setMention(!mention)}}><AtIcon size={19}/></button>{mention&&<MentionPicker anchor={mentionRef} people={people} viewerUid={viewerUid} onChoose={person=>{insert(`@${person.displayName} `);setMention(false)}}/>}</div>
  </div>
 </div>
}
