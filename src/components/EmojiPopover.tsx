import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
/** Escape/outside dismissal belongs to the opener. A portal keeps scrolling sheets from clipping the picker. */
export default function EmojiPopover({anchor,children}:{anchor:RefObject<HTMLDivElement|null>;children:ReactNode}) {
 const panel=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>{
  const node=panel.current,opener=anchor.current?.querySelector('button');if(!node||!opener)return
  const place=()=>{const frame=document.querySelector('[data-ui]')!.getBoundingClientRect(),a=opener.getBoundingClientRect(),width=frame.width,height=frame.height;node.style.width=`${Math.min(350,width-32)}px`;node.style.maxHeight=`${Math.min(600,height-48)}px`;const r=node.getBoundingClientRect(),left=Math.min(Math.max(16,a.left-frame.left),width-r.width-16),below=a.bottom-frame.top+10,top=below+r.height<=height-24?below:Math.max(24,Math.min(a.top-frame.top-r.height-10,height-r.height-24));node.style.left=`${left}px`;node.style.top=`${top}px`}

  const observer=new ResizeObserver(place);observer.observe(node);place();node.querySelector<HTMLInputElement>('input[type=search]')?.focus({preventScroll:true});addEventListener('resize',place);addEventListener('scroll',place,true)
  return()=>{observer.disconnect();removeEventListener('resize',place);removeEventListener('scroll',place,true);if(opener.isConnected)opener.focus({preventScroll:true})}
 },[anchor])
 return createPortal(<div ref={panel} role="dialog" aria-label="Pick an emoji" className="emoji-popover emoji-portal" onMouseDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key!=='Tab')return;const nodes=[...e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]),input')].filter(n=>n.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}}>{children}</div>,document.querySelector('[data-ui]') ?? document.body)
}
