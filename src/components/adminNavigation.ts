import { createContext } from 'react'
import type { Banner } from '../types'
export const RewardNavigation = createContext<((postId: string, opener: HTMLElement) => void) | null>(null)
export const AdminNavigation = createContext<((bannerId?: string) => void) | null>(null)
export const BannerNavigation = createContext<(banner: Banner, opener: HTMLElement) => void>(() => {})
/** Admin items in a post's ⋯ menu: Lock it and Put in the banner. */
export const PostAdminNavigation = createContext<{ lock(postId: string, opener: HTMLElement | null): void; unlock(postId: string): void; banner(postId: string, opener: HTMLElement | null): void } | null>(null)
