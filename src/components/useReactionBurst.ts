import { useCallback, useEffect, useRef, useState } from 'react'

/** Effects belong to the interaction, not to a change in the displayed count. */
export function useReactionBurst(duration: number) {
  const [pulse, setPulse] = useState(0)
  const sequence = useRef(0)
  useEffect(() => {
    if (!pulse) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const stop = () => { if (media.matches) setPulse(0) }
    const timer = window.setTimeout(() => setPulse(0), duration)
    media.addEventListener('change', stop)
    return () => {
      clearTimeout(timer)
      media.removeEventListener('change', stop)
    }
  }, [pulse, duration])
  const play = useCallback(() => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setPulse(++sequence.current)
  }, [])
  const cancel = useCallback(() => setPulse(0), [])
  return { pulse, play, cancel }
}

