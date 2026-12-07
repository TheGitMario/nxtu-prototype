import { useRef,useState,type ReactNode } from 'react'
import { addLocalEmoji,removeLocalEmoji,type LocalEmoji } from '../services/emojiLibrary'
import { EmojiContext } from './emojiContext'
export function EmojiLibraryProvider({isAdmin,children}:{isAdmin:boolean;children:ReactNode}) {
 const [entries,setEntries]=useState<LocalEmoji[]>([]),current=useRef<LocalEmoji[]>([])
 const [removed,setRemoved]=useState<string[]>([]),removedRef=useRef<string[]>([])
 return <EmojiContext.Provider value={{isAdmin,entries,removed,remove:name=>{const result=removeLocalEmoji(current.current,removedRef.current,isAdmin,name);if(result.error)return result.error;removedRef.current=result.removed;setRemoved(result.removed)},add:input=>{const result=addLocalEmoji(current.current,isAdmin,input);if(result.error)return result.error;current.current=result.entries;setEntries(result.entries)}}}>{children}</EmojiContext.Provider>
}
