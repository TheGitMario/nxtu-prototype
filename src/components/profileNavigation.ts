import { createContext } from 'react'
export const ProfileNavigation = createContext<(uid: string, opener: HTMLElement | null) => void>(() => {})
