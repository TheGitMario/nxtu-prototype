import CandidateEmailForm from './CandidateEmailForm'
import LandingImage from './LandingImage'

export default function CandidateSignIn({ expired, onReturn, onRequest }: { expired: boolean; onReturn(): void; onRequest?(email: string): void }) {
  return <main id="main" className="lp lp-candidate" tabIndex={-1}>
    <div className="candidate-content">
      <LandingImage className="candidate-logo" file="brand-x-team-logo-white.png" priority />
      <h1>{expired ? 'That link expired.' : 'Candidate sign-in'}</h1>
      <CandidateEmailForm renew onRequest={onRequest} />
      <button className="text-button" type="button" onClick={onReturn}>Return to landing page</button>
    </div>
  </main>
}
