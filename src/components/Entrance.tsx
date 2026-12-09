import type { ReactNode } from 'react'
import BrandMark from './BrandMark'
import { appPath } from '../services/routes'

export function EntranceAction({ path, onOpen, children }: {
  path: string; onOpen(): void; children: ReactNode
}) {
  return <a className="entrance-action"
    href={appPath(path, import.meta.env.BASE_URL)} onClick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      onOpen()
    }}>{children}</a>
}

export function EntranceFrame({ title, description, children }: {
  title: string; description: string; children: ReactNode
}) {
  return <main id="main" className="entrance-main" tabIndex={-1}>
    <div className="entrance-panel">
      <div className="entrance-brand"><BrandMark /><span>NXTU preview</span></div>
      <h1>{title}</h1>
      <p>{description}</p>
      <div className="entrance-actions">{children}</div>
    </div>
  </main>
}
