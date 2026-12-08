import { useEffect, type RefObject } from 'react'

export default function useLandingMotion(page: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = page.current
    if (!root) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    const viewport = root.querySelector<HTMLElement>('.landing-preview')!
    const hero = root.querySelector<HTMLElement>('.hero')!
    const tilt = root.querySelector<HTMLElement>('.hero-tilt')!
    const header = root.querySelector<HTMLElement>('.landing-header')!
    const track = root.querySelector<HTMLElement>('.word-track')!
    const band = root.querySelector<HTMLElement>('.word-band')!
    const cards = [...tilt.querySelectorAll<HTMLElement>('.hero-photo')].map((node, i) => ({
      node, depth: [42, 56, 56, 28, 28, 42][i],
    }))
    const marks = [...root.querySelectorAll<HTMLElement>('[data-drift]')]
    let frame = 0, scrollTimer = 0, lastY = Math.max(0, window.scrollY)
    let phone = viewport.getBoundingClientRect().width <= 767
    let x = 0, y = 0, targetX = 0, targetY = 0
    let heroVisible = true, settled = false

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('revealed')
        observer.unobserve(entry.target)
      }
    }, { threshold: .15 })
    root.querySelectorAll('[data-reveal]').forEach(node => observer.observe(node))

    const canTilt = () => pointer.matches && !phone && viewport.dataset.view !== 'mobile'

    function draw() {
      frame = 0
      if (reduced.matches) return
      const height = window.innerHeight
      for (const mark of marks) {
        const bounds = mark.parentElement!.getBoundingClientRect()
        if (bounds.bottom > 0 && bounds.top < height) {
          const progress = (height - bounds.top) / (height + bounds.height)
          mark.style.setProperty('--drift', `${6 - progress * 12}%`)
        }
      }
      if (!heroVisible || !settled || !canTilt()) return
      x += (targetX - x) * .08
      y += (targetY - y) * .08
      tilt.style.transform = `rotateY(${x * 4}deg) rotateX(${-y * 3}deg)`
      for (const { node, depth } of cards) {
        node.style.setProperty('--x', `${x * 10 * depth / 56}px`)
        node.style.setProperty('--y', `${y * 10 * depth / 56 - window.scrollY * (.85 - (depth - 28) / 112)}px`)
        node.style.setProperty('--shine-x', `${50 + x * 40}%`)
        node.style.setProperty('--shine-y', `${45 + y * 40}%`)
      }
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > .002) schedule()
    }

    function schedule() {
      if (!frame && !reduced.matches) frame = window.requestAnimationFrame(draw)
    }

    function speed(rate: number) {
      track.getAnimations()[0]?.updatePlaybackRate(rate)
    }

    function onScroll() {
      const nextY = Math.max(0, window.scrollY)
      const past = nextY > 0 && nextY > hero.offsetHeight - 80
      const delta = nextY - lastY
      header.toggleAttribute('data-past', past)
      if (nextY === 0 || (phone && !past)) header.removeAttribute('data-away')
      else if (Math.abs(delta) > (phone ? 4 : 0)) header.toggleAttribute('data-away', delta > 0)
      lastY = nextY
      if (!reduced.matches && heroVisible) {
        speed(2)
        window.clearTimeout(scrollTimer)
        scrollTimer = window.setTimeout(() => speed(1), 180)
      }
      schedule()
    }

    function onHeaderFocus() {
      header.removeAttribute('data-away')
    }

    function onPointerMove(event: PointerEvent) {
      if (reduced.matches || !canTilt()) return
      const rect = hero.getBoundingClientRect()
      targetX = 2 * (event.clientX - rect.left) / rect.width - 1
      targetY = 2 * (event.clientY - rect.top) / rect.height - 1
      schedule()
    }

    function onPointerLeave() {
      targetX = 0
      targetY = 0
      schedule()
    }

    function onPreference() {
      if (reduced.matches || !canTilt()) {
        tilt.style.removeProperty('transform')
        for (const { node } of cards) {
          node.style.removeProperty('--x')
          node.style.removeProperty('--y')
        }
      }
      onScroll()
    }

    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === hero) heroVisible = entry.isIntersecting
        if (entry.target === band) band.toggleAttribute('data-offscreen', !entry.isIntersecting)
      }
      if (heroVisible) schedule()
    })
    visibility.observe(hero)
    visibility.observe(band)
    const trackSize = new ResizeObserver(() => {
      const width = track.firstElementChild?.getBoundingClientRect().width
      if (width) track.style.setProperty('--word-duration', `${width / 60}s`)
    })
    trackSize.observe(track)
    const viewportSize = new ResizeObserver(([entry]) => {
      phone = entry.contentRect.width <= 767
      onPreference()
    })
    viewportSize.observe(viewport)
    const introTimer = window.setTimeout(() => { settled = true; schedule() }, 1500)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    header.addEventListener('focusin', onHeaderFocus)
    hero.addEventListener('pointermove', onPointerMove)
    hero.addEventListener('pointerleave', onPointerLeave)
    reduced.addEventListener('change', onPreference)
    pointer.addEventListener('change', onPreference)
    onScroll()

    return () => {
      observer.disconnect()
      visibility.disconnect()
      trackSize.disconnect()
      viewportSize.disconnect()
      window.cancelAnimationFrame(frame)
      window.clearTimeout(introTimer)
      window.clearTimeout(scrollTimer)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      header.removeEventListener('focusin', onHeaderFocus)
      hero.removeEventListener('pointermove', onPointerMove)
      hero.removeEventListener('pointerleave', onPointerLeave)
      reduced.removeEventListener('change', onPreference)
      pointer.removeEventListener('change', onPreference)
    }
  }, [page])
}
