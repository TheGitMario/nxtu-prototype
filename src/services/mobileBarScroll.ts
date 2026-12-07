/** Pixel-for-pixel mobile chrome offsets; y is bounded to the scrollable range by the caller. */
export interface BarScroll { y: number; top: number; bottom: number }
export interface BarHeights { top: number; bottom: number }
export const initialBarScroll = (y = 0): BarScroll => ({ y: Math.max(0, y), top: 0, bottom: 0 })
export function nextBarScroll(state: BarScroll, y: number, heights: BarHeights): BarScroll {
  y = Math.max(0, y)
  if (y === 0) return initialBarScroll()
  const delta = y - state.y
  const clamp = (offset: number, height: number) => Math.max(0, Math.min(offset + delta, Math.max(0, height)))
  return { y, top: clamp(state.top, heights.top), bottom: clamp(state.bottom, heights.bottom) }
}
