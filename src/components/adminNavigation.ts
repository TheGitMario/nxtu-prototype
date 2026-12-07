import { createContext } from 'react'
import type { Banner } from '../types'
export const RewardNavigation = createContext<((postId: string, opener: HTMLElement) => void) | null>(null)
export const AdminNavigation = createContext<((bannerId?: string) => void) | null>(null)
export const BannerNavigation = createContext<(banner: Banner, opener: HTMLElement) => void>(() => {})
