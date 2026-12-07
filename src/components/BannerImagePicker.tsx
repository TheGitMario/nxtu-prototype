import { publicAssetUrl } from '../services/publicAssetUrl'
import { bannerImage } from '../services/visualAssets'
import { useRef, useState } from 'react'
import { bannerArtwork, MAX_BANNER_FILE } from '../services/visualAssets'

export default function BannerImagePicker({value,onChange,onBusy,focal}:{focal?: {x:number;y:number};value:string;onChange(value:string):void;onBusy(busy:boolean):void}) {
 const [error,setError]=useState(''),[busy,setBusy]=useState(false)
 const request=useRef(0)
 const read=async(file:File|undefined)=>{
  if(!file)return
  const id=++request.current
  setError('');setBusy(false);onBusy(false)
  if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||!file.size||file.size>MAX_BANNER_FILE){setError('Choose a PNG, JPG, WebP or GIF image up to 5MB.');return}
  setBusy(true);onBusy(true)
  try{
   const result=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error());reader.readAsDataURL(file)})
   await new Promise<void>((resolve,reject)=>{const image=new Image();image.onload=()=>image.naturalWidth*image.naturalHeight<=20000000?resolve():reject(Error());image.onerror=()=>reject(Error());image.src=result})
   if(id===request.current)onChange(result)
  }catch{if(id===request.current)setError('This image could not be previewed. Choose a valid image under 20 megapixels.')}
  finally{if(id===request.current){setBusy(false);onBusy(false)}}
 }
 const local=value.startsWith('data:')
 return <fieldset className="space-y-3"><legend className="mb-2 text-sm font-semibold">Banner image</legend>
  <div className="banner-replace"><img alt="Banner thumbnail" src={publicAssetUrl(bannerImage(value))} style={{objectPosition:`${focal?.x ?? 65}% ${focal?.y ?? 50}%`}}/><label className="replace-action">Replace<input aria-label="Replace banner image" className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>{void read(e.target.files?.[0]);e.target.value=''}}/></label><span>2400 × 800 px, 3:1</span></div>
  <details className="banner-image-options"><summary>Artwork and upload options</summary><label className="space-field">Choose artwork<select value={value} onChange={e=>{request.current++;setBusy(false);onBusy(false);setError('');onChange(e.target.value)}}>
   {!bannerArtwork.some(a=>a.value===value)&&<option value={value}>{local?'Selected local image':'Existing artwork'}</option>}
   {bannerArtwork.map(a=><option key={a.value} value={a.value}>{a.label}</option>)}
  </select></label>
  <label className="space-field">Upload image · simulated local preview<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>{void read(e.target.files?.[0]);e.target.value=''}} aria-describedby="banner-size-guide" /></label>
  <p id="banner-size-guide" className="text-xs leading-5 text-muted">Recommended: 2400 × 800 px, 3:1. Mobile uses a crop of this image. Use the draggable mobile safe zone in Live preview to choose the crop. PNG, JPG, WebP or GIF · up to 5MB. Recommended: Max 3MB for GIFs.</p>
  <p className="text-xs leading-5 text-muted">Feed overlays the written message on full-bleed artwork at every width. The live safe zone controls the mobile crop. Nothing is uploaded; Save keeps this preview only until refresh or Reset.</p>
  </details>{busy&&<p role="status" className="text-xs">Preparing preview…</p>}{error&&<p role="alert" className="text-sm text-red">{error}</p>}
 </fieldset>
}
