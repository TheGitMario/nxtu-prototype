import { useRef, useState } from 'react'

/** Asks before a form with changes closes. The form reports changes through `track`; every way out of its sheet
 * (the X, the backdrop, Escape and Cancel) goes through `close`. */
export function useDiscardGuard<T>(start: T, onClose: () => void) {
  const first = useRef(JSON.stringify(start)), changed = useRef(false)
  const [asking, setAsking] = useState(false)
  return {
    asking,
    track: (value: T) => { changed.current = JSON.stringify(value) !== first.current; setAsking(false) },
    // Reads a ref, because Sheet keeps the first `close` it was given for its Escape key.
    close: () => { if (changed.current) setAsking(true); else onClose() },
    keep: () => setAsking(false),
    discard: onClose,
  }
}
