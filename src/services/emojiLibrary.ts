import { validBannerImage } from './visualAssets.ts'
export interface LocalEmoji {name:string;image:string;official:boolean}
export const BUILTIN_CUSTOM_EMOJI = ['xcoin','arena','xhq','vault','forest']
/** Anyone can contribute to either tab. Names and raster safety remain enforced at the action boundary. */
export function addLocalEmoji(entries:LocalEmoji[],_isAdmin:boolean,input:LocalEmoji):{entries:LocalEmoji[];error?:string} {
 if(!/^[a-z0-9_]{1,32}$/.test(input.name)||BUILTIN_CUSTOM_EMOJI.includes(input.name)||entries.some(e=>e.name===input.name))return {entries,error:'Choose a unique name using letters, numbers and underscores.'}
 if(input.image.length>Math.ceil(256*1024/3)*4+40||!input.image.startsWith('data:image/')||!validBannerImage(input.image))return {entries,error:'Choose a local PNG, JPEG, GIF or WebP up to 256KB.'}
 return {entries:[...entries,{...input}]}
}

/** Session tombstones keep old posts/reactions readable without offering removed emoji for new use. */
export function removeLocalEmoji(entries: LocalEmoji[], removed: string[], isAdmin: boolean, name: string): { removed: string[]; error?: string } {
 if (!isAdmin) return { removed, error: 'Only admins can remove custom emoji.' }
 if (!BUILTIN_CUSTOM_EMOJI.includes(name) && !entries.some(entry => entry.name === name)) return { removed, error: 'This custom emoji is unavailable.' }
 return { removed: removed.includes(name) ? removed : [...removed, name] }
}
