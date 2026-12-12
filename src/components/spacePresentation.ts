import type { SpaceDefinition } from '../types'

/** Cover art and one-line subtitles for Spaces, shared by Hub, the sidebar favorites and the Feed rail. */
export const coverArt: Record<string,{ name:string; landing?:boolean; imgClassName?:string; className?:string }> = {
  vault:{name:'/art/reference-vault.jpg'}, xforest:{name:'space-xforest-cover',className:'pixel-art'},
  'standin-0':{name:'space-x-academy-banner',imgClassName:'academy-cover-art'},
  'standin-1':{name:'event-secret-santa-banner'}, 'standin-2':{name:'row-arena',landing:true},
  'standin-3':{name:'row-xhq-live',landing:true},
}
const subtitles: Record<string, string> = { vault: 'Spend your X-Coins', 'standin-0': 'Courses and practice', xforest: 'Plant real trees', 'standin-1': 'Sign-ups close Dec 10', 'standin-2': 'Live Dec 1 to 20', 'standin-3': 'Next show Thu 20:00' }
export const spaceSubtitle = (space: Pick<SpaceDefinition, 'id' | 'fictionalSubmission'>): string =>
  subtitles[space.id] ?? (space.fictionalSubmission ? 'Community app preview' : 'Explore this Space')
/** Seasonal Spaces that are on right now get a live dot. */
export const isLiveSpace = (id: string): boolean => ['standin-1', 'standin-2'].includes(id)
