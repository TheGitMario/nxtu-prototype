import { useState } from 'react'

export type PreviewViewport = 'desktop' | 'mobile'
const storageKey = 'nxtu-preview-viewport'

export default function usePreviewViewport() {
  const [view, setView] = useState<PreviewViewport>(() => {
    try {
      if (window.sessionStorage.getItem(storageKey) === 'mobile') return 'mobile'
    } catch { /* The preview still works without browser storage. */ }
    return 'desktop'
  })

  function selectView(next: PreviewViewport) {
    setView(next)
    try {
      window.sessionStorage.setItem(storageKey, next)
    } catch { /* Keep the selection for this page. */ }
  }

  return [view, selectView] as const
}
