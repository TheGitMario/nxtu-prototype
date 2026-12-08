import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import CandidateSignIn from './components/landing/CandidateSignIn.tsx'
import LandingPage from './components/landing/LandingPage.tsx'

const base = import.meta.env.BASE_URL.replace(/\/+$/, '')
const path = window.location.pathname.replace(/\/+$/, '')
const expired = new URLSearchParams(window.location.search).get('preview') === 'expired'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {path === base ? <LandingPage onSignIn={() => window.location.assign(`${base}/feed`)} />
      : path === `${base}/candidate`
        ? <CandidateSignIn expired={expired} onReturn={() => window.location.assign(`${base}/`)} />
        : <App />}
  </StrictMode>,
)
