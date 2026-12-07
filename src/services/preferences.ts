import type { InboxItem, Preferences, Theme } from '../types.ts'
export const APPEARANCE_KEY = 'nxtu-appearance'
export function readTheme(storage?: Pick<Storage, 'getItem'>): Theme {
  try { return storage?.getItem(APPEARANCE_KEY) === 'light' ? 'light' : 'dark' } catch { return 'dark' }
}
export function saveTheme(theme: Theme, storage?: Pick<Storage, 'setItem'>): void {
  try { storage?.setItem(APPEARANCE_KEY, theme) } catch { /* The current session still works when browser storage is blocked. */ }
}
export function visibleNotifications(rows: readonly InboxItem[], preferences: Preferences): InboxItem[] {
  return rows.filter(row => row.kind === 'event' || row.kind === 'group_post' ? true : row.kind === 'reply' || row.kind === 'mention' ? preferences.repliesAndMentions
    : row.kind === 'thanks' || row.kind === 'reward' ? preferences.thanksAndRewards
    : row.kind === 'reactions' ? preferences.reactions : preferences.trophies)
}
