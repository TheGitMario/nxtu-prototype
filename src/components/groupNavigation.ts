import { createContext } from 'react'
export const GroupNavigation = createContext<(id: string) => void>(() => {})
