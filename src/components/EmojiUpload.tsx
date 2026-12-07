import { useEmojiLibrary } from './emojiContext'
import { useEffect, useId, useRef, useState } from 'react'
/** Local preview and validation only. Images stay in the session library; no file is uploaded. */
export default function EmojiUpload({expanded=false,official=false,onAdded}:{expanded?:boolean;official?:boolean;onAdded?():void}) {
 const library=useEmojiLibrary()
 const [imageData,setImageData]=useState('')
 const helperId=useId(),fileRef=useRef<HTMLInputElement>(null),revision=useRef(0)
 const [open,setOpen]=useState(expanded),[note,setNote]=useState(''),[preview,setPreview]=useState(''),[filename,setFilename]=useState(''),[name,setName]=useState('')
 useEffect(()=>()=>{revision.current++},[])
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview])
 const validate=(file:File|undefined)=>{
  const version=++revision.current;setNote('');setPreview('');setFilename('');setImageData('');if(!file)return
  if(!['image/png','image/gif','image/webp'].includes(file.type)){setNote('Choose a PNG, GIF or WebP.');return}
  if(file.size>256*1024){setNote('File must be 256KB or smaller.');return}
  const url=URL.createObjectURL(file),image=new Image()
  image.onload=()=>{if(version!==revision.current){URL.revokeObjectURL(url);return}if(image.width>128||image.height>128){setNote('Image must be no larger than 128×128px.');URL.revokeObjectURL(url);return}setPreview(url);setFilename(file.name);const reader=new FileReader();reader.onload=()=>{if(version===revision.current)setImageData(String(reader.result))};reader.readAsDataURL(file);setNote('Ready to add to this local session. Nothing is uploaded.')}
  image.onerror=()=>{URL.revokeObjectURL(url);if(version===revision.current)setNote('This image could not be read.')};image.src=url
 }
 return <div data-upload-open={open} className="emoji-upload">{!expanded&&<button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>Add an emoji</button>}{open&&<>
 <h3>Add an emoji</h3><p id={helperId} className="emoji-helper">Max 128×128px · 256KB · PNG/GIF</p>
 <div className="emoji-dropzone">{preview?<img src={preview} alt="Your emoji preview"/>:<ItemPlaceholder/>}<div><strong>{filename||'Choose your artwork'}</strong><p>Square works best. Animated GIFs work too.</p><button type="button" onClick={()=>fileRef.current?.click()}>{preview?'Replace':'Choose image'}</button></div></div>
 <label className="emoji-file-label">PNG, GIF or WebP<input ref={fileRef} aria-describedby={helperId} aria-label="Emoji image" type="file" accept="image/png,image/gif,image/webp" onChange={e=>validate(e.target.files?.[0])}/></label>
 <label className="emoji-name">Name<input aria-label="Emoji name" value={name} onChange={e=>setName(e.target.value.replace(/[^a-z0-9_]/gi,'').toLowerCase())} maxLength={32} placeholder=":your_emoji:"/></label>

 <p className="emoji-helper">Anyone can add one; admins can remove any. Names are unique.</p>
 <p role="status" className="emoji-helper">{note||'Local preview only. Nothing is uploaded.'}</p>
 <button type="button" className="emoji-save" disabled={!imageData||!name} onClick={()=>{const error=library.add({name,image:imageData,official});if(error){setNote(error);return}setNote('Emoji added to this local session.');onAdded?.()}}>Add emoji</button>
 </>}</div>
}
function ItemPlaceholder(){return <span className="emoji-placeholder" aria-hidden="true">+</span>}
