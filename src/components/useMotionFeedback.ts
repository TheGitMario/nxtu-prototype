import { useEffect } from 'react'

const controls = '.entrance-primary,.rail-nav-row,.mobile-bottom-nav>button,.scheduled-actions button,.account-menu button,.directory-slack,.directory-person-actions>button,.group-detail-actions>button,.group-manager-tools button,.notification-meta>button,.inbox-heading>button,.directory-group-joined,.directory-person-open,.notification-row-open,.group-directory-open,.group-tabs>button,.directory-clear,.key,.primary-button,.tactile-black,.tactile-white,.tactile-purple,.post-reply,.thread-send,.participation-send,.composer-submit,.composer-schedule,.calendar-create,.event-save,.page-back,.sheet-footer button,.challenge-bottom>button:first-child,.poll-option,.reaction-pill,.reaction-add,.banner-like,.filter-chip,.motion-chip,.post-destinations button,.feed-filters>button,.calendar-week>button,.search-filters button,.search-try-chips button,.fr-btn,.fr-chip,.fr-back,.release-tabs button'

/** Native clicks still own actions. This only mirrors pointer/keyboard holding, including Enter. */
export function useMotionFeedback(notice: (message: string) => void) {
  useEffect(() => {
    let held: HTMLButtonElement | null = null
    let bounds: DOMRect | null = null
    const release = () => { held?.removeAttribute('data-pressed'); held = null; bounds = null }
    const buttonAt = (target: EventTarget | null) => target instanceof Element ? target.closest<HTMLButtonElement>('button') : null
    const press = (button: HTMLButtonElement | null) => {
      release()
      if (button?.matches(':disabled,[aria-disabled=true]')) {
        if (button.dataset.disabledReason) notice(button.dataset.disabledReason)
        return
      }
      if (button?.matches(controls)) { held = button; bounds = button.getBoundingClientRect(); held.dataset.pressed = 'true' }
    }
    const pointer = (event: PointerEvent) => { if (event.isPrimary && event.button === 0) press(buttonAt(event.target)) }
    const move = (event: PointerEvent) => {
      if (!held || event.buttons === 0) return
      const r = bounds ?? held.getBoundingClientRect()
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) release()
    }
    const blur = (event: FocusEvent) => { if (event.target === held) release() }
    const keyDown = (event: KeyboardEvent) => { if (!event.repeat && ['Enter', ' '].includes(event.key)) press(buttonAt(event.target)) }
    const keyUp = (event: KeyboardEvent) => { if (['Enter', ' '].includes(event.key)) release() }
    const reduce = () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.querySelectorAll('.reaction-icon').forEach(icon => icon.getAnimations().forEach(animation => animation.cancel()))
      }
    }
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    document.addEventListener('pointerdown', pointer, true)
    document.addEventListener('pointermove', move, true)
    document.addEventListener('pointerup', release, true)
    document.addEventListener('pointercancel', release, true)
    document.addEventListener('keydown', keyDown, true)
    document.addEventListener('keyup', keyUp, true)
    document.addEventListener('focusout', blur, true)
    window.addEventListener('blur', release)
    media.addEventListener('change', reduce)
    return () => {
      release()
      document.removeEventListener('pointerdown', pointer, true)
      document.removeEventListener('pointermove', move, true)
      document.removeEventListener('pointerup', release, true)
      document.removeEventListener('pointercancel', release, true)
      document.removeEventListener('keydown', keyDown, true)
      document.removeEventListener('keyup', keyUp, true)
      document.removeEventListener('focusout', blur, true)
      window.removeEventListener('blur', release)
      media.removeEventListener('change', reduce)
    }
  }, [notice])
}
