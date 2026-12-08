import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import CandidateSignIn from './components/landing/CandidateSignIn.tsx'
import LandingPage from './components/landing/LandingPage.tsx'
import usePreviewViewport from './components/usePreviewViewport'

const base = import.meta.env.BASE_URL.replace(/\/+$/, '')
const path = window.location.pathname.replace(/\/+$/, '')
const expired = new URLSearchParams(window.location.search).get('preview') === 'expired'

function PublicLanding() {
  const [view, onView] = usePreviewViewport()
  return <LandingPage view={view} onView={onView} onSignIn={() => window.location.assign(`${base}/feed`)} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {path === base ? <PublicLanding />
      : path === `${base}/candidate`
        ? <CandidateSignIn expired={expired} onReturn={() => window.location.assign(`${base}/`)} />
        : <App />}
  </StrictMode>,
)
