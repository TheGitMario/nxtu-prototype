import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Sheet from './Sheet'

export default function ProfileDrawer({children,onClose,opener}:{children:ReactNode;onClose():void;opener:HTMLElement|null}) {
 const [closing,setClosing]=useState(false)
 const start=useRef<{x:number;y:number}|null>(null)
 const close=()=>{if(closing)return;setClosing(true);window.setTimeout(onClose,window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:180)}
 return <Sheet hideHeader title="Your menu" className={`profile-drawer ${closing?'drawer-closing':''}`} returnFocus={opener} onClose={close}><div onTouchStart={e=>{start.current={x:e.touches[0].clientX,y:e.touches[0].clientY}}} onTouchEnd={e=>{if(start.current&&start.current.x-e.changedTouches[0].clientX>60&&Math.abs(start.current.y-e.changedTouches[0].clientY)<70)close();start.current=null}}>{children}</div></Sheet>
}
