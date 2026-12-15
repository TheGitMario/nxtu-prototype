import { useEffect, useRef, type CSSProperties } from 'react'
import { HighFiveIcon,CloseIcon } from './icons'
import ItemIcon from './ItemIcon'

/** The gold moment: Thanks sent, or a challenge done with a spinning coin. Closes by itself after about 2 seconds. No Keep going. */
export default function ThanksMoment({ name, coin, onClose }: { name?: string; coin?: { icon: string; title: string; line: string }; onClose(): void }) {
 const close = useRef(onClose)
 useEffect(()=>{close.current=onClose},[onClose])
 useEffect(()=>{const timer=setTimeout(()=>close.current(),coin?3000:2000);return()=>clearTimeout(timer)},[coin])
 return <div className="thanks-moment fixed inset-0 z-[80] grid place-items-center bg-scrim/70 p-6" onClick={onClose}><div role="status" className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-gold bg-gold-bg p-8 text-center text-ink"><button type="button" aria-label={coin ? 'Close' : 'Close appreciation'} onClick={onClose} className="close-button absolute right-3 top-3 z-10"><CloseIcon size={16}/></button><div aria-hidden="true" className="thanks-burst">{Array.from({length:16},(_,i)=><i key={i} style={{'--angle':`${i*22.5}deg`,'--delay':`${i%4*70}ms`} as CSSProperties}/>)}</div>
  {coin ? <span className="reward-icon thanks-coin relative mx-auto"><ItemIcon still icon={coin.icon} size={88} /></span> : <HighFiveIcon size={88} className="thanks-five relative mx-auto text-on-gold"/>}
  <p className="relative mt-5 font-title text-4xl">{coin ? coin.title : 'Thanks sent!'}</p><p className="relative mt-3 text-sm">{coin ? coin.line : `A little appreciation for ${name}.`}</p></div></div>
}
