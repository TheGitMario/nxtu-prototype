import { useEmojiLibrary } from './emojiContext'
import { useEffect, useId, useRef, useState } from 'react'
import { MAX_EMOJI_BYTES } from '../services/emojiLibrary'
import { HeartIcon } from './icons'
/** Add an emoji: anyone, no approval. PNG (APNG too), GIF or WebP up to 256KB. Local preview only; nothing is uploaded in the prototype. */
export default function EmojiUpload({expanded=false,onAdded}:{expanded?:boolean;onAdded?():void}) {
 const library=useEmojiLibrary()
 const [imageData,setImageData]=useState('')
 const helperId=useId(),fileRef=useRef<HTMLInputElement>(null),revision=useRef(0)
 const [open,setOpen]=useState(expanded),[note,setNote]=useState(''),[error,setError]=useState(''),[preview,setPreview]=useState(''),[filename,setFilename]=useState(''),[name,setName]=useState(''),[official,setOfficial]=useState(false)
 useEffect(()=>()=>{revision.current++},[])
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview])
 const taken=!!name&&library.entries.some(e=>e.name===name)
 const validate=(file:File|undefined)=>{
  const version=++revision.current;setError('');setNote('');setPreview('');setFilename('');setImageData('');if(!file)return
  if(!['image/png','image/apng','image/gif','image/webp'].includes(file.type)){setError('Use a PNG, GIF or WebP. Animated ones work too.');return}
  if(file.size>MAX_EMOJI_BYTES){setError('Too big, keep it under 256KB.');return}
  const url=URL.createObjectURL(file),image=new Image()
  image.onload=()=>{if(version!==revision.current){URL.revokeObjectURL(url);return}if(image.width>128||image.height>128){setError('Keep it 128×128px or smaller.');URL.revokeObjectURL(url);return}setPreview(url);setFilename(file.name);if(!name)setName(file.name.replace(/\.[^.]+$/,'').toLowerCase().replace(/[^a-z0-9_]/g,'_').slice(0,32));const reader=new FileReader();reader.onload=()=>{if(version===revision.current)setImageData(String(reader.result))};reader.readAsDataURL(file)}
  image.onerror=()=>{URL.revokeObjectURL(url);if(version===revision.current)setError('This image could not be read.')};image.src=url
 }
 const shown=error||(taken?'That name is taken.':note)
 return <div data-upload-open={open} className="emoji-upload">{!expanded&&<button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>Add emoji</button>}{open&&<>
 <h3>Add emoji</h3><p id={helperId} className="emoji-helper">PNG, GIF or WebP · up to 256KB · 128×128px. Anyone can add one, no approval.</p>
 <div className="emoji-dropzone">{preview?<img src={preview} alt="Your emoji preview"/>:<span className="emoji-placeholder" aria-hidden="true">+</span>}<div><strong>{filename||'Choose your artwork'}</strong><p>Square works best. Animated GIF and APNG are fine.</p><button type="button" onClick={()=>fileRef.current?.click()}>{preview?'Replace':'Choose image'}</button></div></div>
 <label className="emoji-file-label">PNG, GIF or WebP<input ref={fileRef} aria-describedby={helperId} aria-label="Emoji image" type="file" accept="image/png,image/apng,image/gif,image/webp" onChange={e=>validate(e.target.files?.[0])}/></label>
 <label className="emoji-name">Shortcode<span className="emoji-shortcode"><span aria-hidden="true">:</span><input aria-label="Emoji shortcode" aria-invalid={taken||undefined} value={name} onChange={e=>setName(e.target.value.replace(/[^a-z0-9_]/gi,'').toLowerCase())} maxLength={32} placeholder="your_emoji"/><span aria-hidden="true">:</span></span></label>
 {preview&&name&&<div className="emoji-upload-preview" aria-label="How it looks"><p className="emoji-label">How it looks</p>
  <p className="emoji-preview-message"><strong>You</strong> Shipped it <img src={preview} alt={`:${name}:`} className="inline-text-emoji"/></p>
  <span className="emoji-preview-reaction"><img src={preview} alt="" width="20" height="20"/> 1</span><span className="emoji-preview-reaction quiet"><HeartIcon size={16}/> 4</span></div>}
 {library.isAdmin&&<label className="emoji-official"><input type="checkbox" checked={official} onChange={e=>setOfficial(e.target.checked)}/> Put it under X-Team</label>}
 <p role="status" className={`emoji-helper ${error||taken?'text-red':''}`}>{shown||'Nothing is uploaded in this prototype. It stays in this session.'}</p>
 <button type="button" className="emoji-save" disabled={!imageData||!name||taken} onClick={()=>{const result=library.add({name,image:imageData,official});if(result){setError(result);return}setNote(`:${name}: added.`);onAdded?.()}}>Add emoji</button>
 </>}</div>
}
