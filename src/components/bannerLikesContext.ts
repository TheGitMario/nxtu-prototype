import { createContext } from 'react'

export const BannerLikes = createContext<{
  uid: string
  likes: Record<string, string[]>
  toggle(id: string): void
} | null>(null)

