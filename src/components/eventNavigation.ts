import { createContext } from 'react'
export const EventNavigation = createContext<(id: string) => void>(() => {})
