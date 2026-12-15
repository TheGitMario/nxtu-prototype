import { createContext,useContext } from 'react'
import type { LocalEmoji } from '../services/emojiLibrary'
export interface EmojiLibraryValue { isAdmin: boolean; viewerUid?: string; entries: LocalEmoji[]; removed: string[]; recent: string[]; remove(name: string): string | undefined; add(input: LocalEmoji): string | undefined; used(value: string): void }
export const EmojiContext=createContext<EmojiLibraryValue>({isAdmin:false,entries:[],removed:[],recent:[],remove:()=> 'Emoji library is unavailable.',add:()=> 'Emoji library is unavailable.',used:()=>{}})
export const useEmojiLibrary=()=>useContext(EmojiContext)
