import { createContext,useContext } from 'react'
import type { LocalEmoji } from '../services/emojiLibrary'
export const EmojiContext=createContext<{isAdmin:boolean;entries:LocalEmoji[];removed:string[];remove(name:string):string|undefined;add(input:LocalEmoji):string|undefined}>({isAdmin:false,entries:[],removed:[],remove:()=> 'Emoji library is unavailable.',add:()=> 'Emoji library is unavailable.'})
export const useEmojiLibrary=()=>useContext(EmojiContext)
