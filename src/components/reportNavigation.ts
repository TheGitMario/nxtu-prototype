import { createContext } from 'react'
import type { Post } from '../types'

export const ReportNavigation = createContext<(post: Post, opener: HTMLElement) => void>(() => {})
