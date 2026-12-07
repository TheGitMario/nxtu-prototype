import { useLayoutEffect,useRef,useState,type RefObject } from 'react'
import { createPortal } from 'react-dom'
import type { Person } from '../types'
import Avatar from './Avatar'
import { SearchIcon } from './icons'

/** A bounded portal keeps the search/results clear of sheet footers. */
export default function MentionPicker({anchor,people,viewerUid,onChoose}:{anchor:RefObject<HTMLDivElement|null>;people:Person[];viewerUid:string;onChoose(person:Person):void}) {
 const [query,setQuery]=useState(''),panel=useRef<HTMLDivElement>(null)
 const matches=people.filter(person=>person.uid!==viewerUid&&person.displayName.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
 useLayoutEffect(()=>{
  const node=panel.current,opener=anchor.current?.querySelector('button');if(!node||!opener)return
  const place=()=>{const f=document.querySelector('[data-ui]')!.getBoundingClientRect(),a=opener.getBoundingClientRect(),r=node.getBoundingClientRect();node.style.left=`${Math.max(12,Math.min(a.left-f.left-72,f.width-r.width-12))}px`;node.style.top=`${a.bottom-f.top+8+r.height<=f.height-12?a.bottom-f.top+8:Math.max(12,a.top-f.top-r.height-8)}px`}
  const observer=new ResizeObserver(place);observer.observe(node);place();node.querySelector('input')?.focus({preventScroll:true});addEventListener('resize',place);addEventListener('scroll',place,true)
  return()=>{observer.disconnect();removeEventListener('resize',place);removeEventListener('scroll',place,true);if(opener.isConnected)opener.focus({preventScroll:true})}
 },[anchor])
 return createPortal(<div ref={panel} role="dialog" aria-label="Mention someone" className="mention-picker mention-portal" onMouseDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key!=='Tab')return;const nodes=[...e.currentTarget.querySelectorAll<HTMLElement>('input,button')];if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus()}}}>
  <label className="mention-search"><SearchIcon size={16}/><input type="search" aria-label="Search people to mention" placeholder="Find someone" value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <ul aria-label="People to mention">{matches.map(person=><li key={person.uid}><button type="button" onClick={()=>onChoose(person)}><Avatar uid={person.uid} name={person.displayName} size={28}/><span>{person.displayName}</span></button></li>)}</ul>
  {!matches.length&&<p className="p-3 text-sm text-muted">No people match.</p>}
 </div>,document.querySelector('[data-ui]')??document.body)
}
