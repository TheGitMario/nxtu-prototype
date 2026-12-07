import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
/** The menu stays inside the viewport even when its post is near a scrolling feed edge. */
export default function PostMenu({anchor,children,onClose}:{onClose():void;anchor:RefObject<HTMLDivElement|null>;children:ReactNode}) {
 const panel=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>{
  const node=panel.current,opener=anchor.current?.querySelector('button');if(!node||!opener)return
  const place=()=>{const frame=document.querySelector('[data-ui]')!.getBoundingClientRect(),width=frame.width,height=frame.height;node.style.width=`${Math.min(286,width-32)}px`;node.style.maxHeight=`${Math.min(640,height-48)}px`;const a=opener.getBoundingClientRect(),r=node.getBoundingClientRect();node.style.left=`${Math.max(16,Math.min(a.right-frame.left-r.width,width-r.width-16))}px`;node.style.top=`${a.bottom-frame.top+10+r.height<=height-24?a.bottom-frame.top+10:Math.max(24,a.top-frame.top-r.height-10)}px`}

  const observer=new ResizeObserver(place);observer.observe(node);place();node.querySelector<HTMLElement>('[role=menuitem]')?.focus({preventScroll:true});addEventListener('resize',place);addEventListener('scroll',place,true)
  return()=>{observer.disconnect();removeEventListener('resize',place);removeEventListener('scroll',place,true);if(opener.isConnected)opener.focus({preventScroll:true})}
 },[anchor])
 return createPortal(<><button type="button" tabIndex={-1} aria-label="Close post actions" className="post-menu-scrim" onClick={e=>{e.stopPropagation();onClose()}}/><div ref={panel} role="menu" aria-label="Post actions" className="post-popover post-menu-portal" onMouseDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} onKeyDown={e=>{const nodes=[...e.currentTarget.querySelectorAll<HTMLElement>('[role=menuitem]')];const index=nodes.indexOf(document.activeElement as HTMLElement);if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();nodes[e.key==='Home'?0:e.key==='End'?nodes.length-1:(index+(e.key==='ArrowDown'?1:-1)+nodes.length)%nodes.length]?.focus()}if(e.key==='Tab'){e.preventDefault();nodes[(index+(e.shiftKey?-1:1)+nodes.length)%nodes.length]?.focus()}}}>{children}</div></>,document.querySelector('[data-ui]') ?? document.body)
}
