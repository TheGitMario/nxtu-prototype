import { useRef,useState,type ReactNode } from 'react'
import { addLocalEmoji,removeLocalEmoji,SEED_EMOJI,type LocalEmoji } from '../services/emojiLibrary'
import { EmojiContext } from './emojiContext'
/** Session emoji library: seeded demo emoji, uploads with who added them, removals as tombstones, and your recent picks. */
export function EmojiLibraryProvider({isAdmin,viewerUid,viewerName,children}:{isAdmin:boolean;viewerUid?:string;viewerName?:string;children:ReactNode}) {
 const [entries,setEntries]=useState<LocalEmoji[]>(SEED_EMOJI),current=useRef<LocalEmoji[]>(SEED_EMOJI)
 const [removed,setRemoved]=useState<string[]>([]),removedRef=useRef<string[]>([])
 const [recent,setRecent]=useState<string[]>([])
 return <EmojiContext.Provider value={{isAdmin,viewerUid,entries,removed,recent,
  used:value=>setRecent(rows=>[value,...rows.filter(row=>row!==value)].slice(0,16)),
  remove:name=>{const result=removeLocalEmoji(current.current,removedRef.current,isAdmin,name,viewerUid);if(result.error)return result.error;removedRef.current=result.removed;setRemoved(result.removed)},
  add:input=>{const result=addLocalEmoji(current.current,isAdmin,{...input,addedBy:viewerUid,addedByName:viewerName,addedAt:new Date().toISOString()});if(result.error)return result.error;current.current=result.entries;setEntries(result.entries)}}}>{children}</EmojiContext.Provider>
}
