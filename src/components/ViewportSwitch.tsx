import type { PreviewViewport } from './usePreviewViewport'

export default function ViewportSwitch({ view, onView }: {
  view: PreviewViewport
  onView(view: PreviewViewport): void
}) {
  return <div className="preview-switch" role="group" aria-label="Preview viewport">
    <button type="button" aria-pressed={view === 'desktop'} onClick={() => onView('desktop')}>Desktop</button>
    <button type="button" aria-pressed={view === 'mobile'} onClick={() => onView('mobile')}>Mobile</button>
  </div>
}
