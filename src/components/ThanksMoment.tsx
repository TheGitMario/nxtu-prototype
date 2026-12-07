import { useEffect, useRef, type CSSProperties } from 'react'
import { HighFiveIcon,CloseIcon } from './icons'
export default function ThanksMoment({ name, onClose }: {name:string;onClose():void}) {
 const close = useRef(onClose)
 useEffect(()=>{close.current=onClose},[onClose])
 useEffect(()=>{const timer=setTimeout(()=>close.current(),2800);return()=>clearTimeout(timer)},[])
 return <div className="thanks-moment fixed inset-0 z-[80] grid place-items-center bg-scrim/70 p-6" onClick={onClose}><div role="status" className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-gold bg-gold-bg p-8 text-center text-ink"><button type="button" aria-label="Close appreciation" onClick={onClose} className="close-button absolute right-3 top-3 z-10"><CloseIcon size={16}/></button><div aria-hidden="true" className="thanks-burst">{Array.from({length:16},(_,i)=><i key={i} style={{'--angle':`${i*22.5}deg`,'--delay':`${i%4*70}ms`} as CSSProperties}/>)}</div><HighFiveIcon size={88} className="thanks-five relative mx-auto text-on-gold"/><p className="relative mt-5 font-title text-4xl">Thanks sent!</p><p className="relative mt-3 text-sm">A little appreciation for {name}.</p><button type="button" className="relative mt-5 min-h-11 px-4 text-sm font-semibold underline" onClick={onClose}>Keep going</button></div></div>
}
