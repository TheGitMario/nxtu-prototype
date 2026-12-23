import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { CalendarIcon, ChallengeIcon, CheckIcon, CloseIcon, PeopleIcon, TrophyIcon } from '../icons'
import LandingImage from './LandingImage'
import type { PreviewViewport } from '../usePreviewViewport'
import CandidateEmailForm from './CandidateEmailForm'
import useLandingMotion from './useLandingMotion'
import './landing.css'

const rolesUrl = 'https://jobs.x-team.com/'
const outpostUrl = 'https://www.outpost.x-team.com/'
const unleashUrl = 'https://x-team.com/unleash'
const sectionLinks = [
  ['seasons', 'Seasons'], ['every-day', 'Events'], ['meet-up', 'Outposts'],
  ['wizards', 'Wizards'], ['apparel', 'Apparel'], ['unleash', 'Unleash'], ['houses', 'Houses'],
]
const wordBand = ['Online events', 'X-Summit', 'X-Outposts', 'Wizards', 'Unleash', 'Apparel', 'Houses', 'Seasons']
const heroImages = [
  ['hero-xtv-community-updates.jpg', 'XTV · Community updates'],
  ['hero-from-anywhere.jpg', 'From anywhere'],
  ['hero-trivia-dungeon.jpg', 'Trivia Dungeon · Online events'],
  ['hero-xsummit-2022-brazil.jpg', 'X-Summit · Brazil'],
  ['hero-the-idol.jpg', 'The Idol · Competitions'],
  ['hero-xoutpost-merida.jpg', 'X-Outpost · Mérida'],
] as const
const heroStrip = [
  ['hero-xsummit-2022-brazil.jpg', 980],
  ['hero-xtv-community-updates.jpg', 940],
  ['hero-the-idol.jpg', 1040],
  ['hero-trivia-dungeon.jpg', 1100],
  ['hero-xoutpost-merida.jpg', 1160],
] as const
const wallImages = [
  ['wall-xsummit-2022-group.jpg', 'X-Summit 2022', 'The whole crew'],
  ['wall-what-the-code.jpg', 'Talks', 'What The Code'],
  ['wall-sim-league.jpg', 'Online events', 'Sim League'],
  ['wall-xsummit-2025-volleyball.jpg', 'X-Summit 2025', 'Beach volleyball'],
  ['wall-xoutpost-maragogi.jpg', 'X-Outpost', 'Maragogi'],
  ['wall-may-the-email-be-with-you.jpg', 'Online events', 'May the email be with you'],
  ['wall-xsummit-2025-resort.jpg', 'X-Summit 2025', 'Home for a week'],
] as const

const features = [
  {
    id: 'every-day', label: 'Every day', heading: ['Show up from', 'anywhere.'],
    description: 'Community updates on XTV and XHQ Live, online events like Trivia Dungeon, competitions like the Arena and The Idol, challenges in the feed. Ask a question and someone answers. Thank the person who helped you, out loud.',
    mobile: 'Online events, competitions, talks and challenges.',
    chips: ['Community updates', 'Online events', 'Competitions', 'Talks', 'Challenges', 'Thanks'],
    cover: 'row-xmas-live.jpg', secondary: 'row-xmas-hangout.jpg',
    card: { icon: TrophyIcon, title: 'Thanked for a code review', caption: 'Out loud, with X-Coins if you want' },
  },
  {
    id: 'meet-up', label: 'X-Summit and X-Outposts', heading: ['Then we', 'meet up.'],
    description: 'The X-Summit is our biggest event of the year: everyone you know from Slack, in one place. X-Outposts happen several times a year: a hackerhouse in one of the world’s most beautiful places, where X-Teamers work, explore and get to know each other, without taking days off. X-Team pays for the house. This is where workmates become best friends.',
    mobile: 'Meet at the Summit or work and explore together at an X-Outpost.',
    chips: ['Patagonia', 'Hokkaido', 'La Fortuna', 'Reykjavík', 'Sardegna', 'Jericoacoara'],
    cover: 'row-xoutpost-santa-marta.jpg', secondary: 'row-xsummit-2025-stage.jpg',
    card: { icon: CalendarIcon, title: 'Next: Patagonia, Argentina', caption: 'Jan 31 to Feb 7, 2027', href: `${outpostUrl}patagonia` },
  },
  {
    id: 'wizards', label: 'Wizards', heading: ['Nobody starts', 'alone.'],
    description: 'Every new X-Teamer gets a Wizard: someone who has been around, knows how things work here and has your back from week one. Questions, a quick call, a push when you need it.',
    mobile: 'Someone in your corner from week one.',
    cover: 'row-wizards-huddle.jpg',
    card: { icon: PeopleIcon, title: 'Meet your Wizard', caption: 'A video call in your first week' },
  },
  {
    id: 'unleash', label: 'Unleash', heading: ['Do what', 'energizes you.'],
    description: 'Unleash is how X-Team backs you to keep learning, growing and doing what you love: up to $2,500 a year. A mechanical keyboard, a conference ticket, a snowboard, a massage. The categories grow every season with your feedback. And X-Academy is free for every X-Teamer.',
    mobile: 'Up to $2,500 a year for what energizes you.',
    chips: ['X-Academy, free', 'Keep moving forward', 'Stay inspired', 'Educate yourself', 'Epic adventures', 'Your health', 'Build the life you want'],
    cover: 'row-unleash-cliff-jump.jpg',
    card: { icon: CheckIcon, title: 'Up to $2,500 a year', caption: 'x-team.com/unleash', href: unleashUrl },
  },
  {
    id: 'apparel', label: 'Apparel and the Vault', heading: ['Gear you earn.', 'Not swag.'],
    description: 'X-Coins come from showing up: live shows, challenges, helping someone out. Spend them in the Vault on drops you won’t find anywhere else.',
    mobile: 'Earn X-Coins and use them on limited drops.',
    chips: ['X-Coins, never bought', 'Limited drops', 'Welcome kit'],
    cover: 'row-apparel-xlbl.jpg', secondary: 'row-welcome-kit.jpg',
    card: { icon: ChallengeIcon, title: 'The Vault', caption: 'Limited drops, earned with X-Coins' },
  },
]
const values = [
  ['value-grateful-mind.png', 'Grateful mind', 'Thank the people who helped you, out loud.'],
  ['value-servant-heart.png', 'Servant heart', 'Ask anything. Answer what you know.'],
  ['value-keep-moving-forward.png', 'Keep moving forward', 'Keep learning, keep showing up.'],
]

const houses = ['Chronos', 'Forge', 'Quantum', 'Tachyon']

const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties
const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>

function ExternalLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}</a>
}

function Lines({ lines }: { lines: string[] }) {
  return lines.map((line, i) => <span key={line} className="heading-line" style={delay(i * 90)}><span>{line}</span></span>)
}

function LandingHeader({ onSignIn }: { onSignIn(): void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const frame = dialog.current?.closest('.landing-preview')
    if (!frame) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width >= 960 && dialog.current?.open) dialog.current.close()
    })
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])

  function jump(id: string) {
    const target = document.getElementById(id)
    if (!target) return
    if (!location.hash || location.hash !== `#${id}`) history.pushState(history.state, '', `#${id}`)
    target.focus({ preventScroll: true })
    target.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start', inline: 'start',
    })
  }

  const links = sectionLinks.map(([id, label]) => <a key={id} href={`#${id}`} onClick={event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    dialog.current?.close()
    jump(id)
  }}>{label}</a>)

  return <header className="landing-header">
    <a className="header-logo" href="#top" aria-label="X-Team, back to top">
      <LandingImage file="brand-x-team-logo-white.png" decorative priority />
    </a>
    <nav className="desktop-links" aria-label="Sections">{links}</nav>
    <button type="button" className="header-sign" onClick={onSignIn}>Sign in <Arrow /></button>
    <button className="header-icon menu-button" type="button" aria-label="Open menu"
      aria-haspopup="dialog" aria-controls="landing-menu" onClick={() => dialog.current?.showModal()}>
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    </button>
    <dialog ref={dialog} className="landing-menu" id="landing-menu" aria-label="Site menu">
      <div className="menu-head">
        <LandingImage file="brand-x-team-logo-white.png" />
        <button className="header-icon" type="button" aria-label="Close menu" onClick={() => dialog.current?.close()}><CloseIcon size={24} /></button>
      </div>
      <nav aria-label="Mobile sections">{links}<a href="#candidate-email" onClick={event => {
        event.preventDefault()
        dialog.current?.close()
        jump('candidate-email')
      }}>I’m a candidate</a></nav>
    </dialog>
  </header>
}

function Hero({ onSignIn }: { onSignIn(): void }) {
  const [paused, setPaused] = useState(false)
  return <section className="hero" id="top" aria-labelledby="landing-heading">
    <div className="hero-mark watermark" data-drift aria-hidden="true">KEEP MOVING FORWARD</div>
    <div className="hero-stage"><div className="hero-tilt">
      {heroImages.map(([file, caption], i) => <figure key={file} className={`hero-photo hero-photo-${i}`}>
        <LandingImage file={file} priority desktopOnly />
        <span className="hero-shine" aria-hidden="true" /><figcaption>{caption}</figcaption>
      </figure>)}
    </div></div>
    <LandingImage className="anniversary" file="brand-xx-20-years.png" priority desktopOnly />
    <div className="hero-text">
      <p className="label hero-label">The X-Team community · since 2006</p>
      <h1 id="landing-heading" aria-label="Builders. Explorers. X-Teamers.">
        <Lines lines={['Builders.', 'Explorers.']} />
        <span className="headline-pill"><span>X-Teamers.</span></span>
      </h1>
      <p className="hero-positioning">X-Team, the world's most loved community for engineers.</p>
      <p className="hero-body">We write great software from anywhere, and we don’t do it alone. Online events all year, a Wizard in your corner, and every year the Summit and the Outposts.</p>
      <div className="hero-actions">
        <button className="key-button hero-sign" id="signin" type="button" onClick={onSignIn}>Sign in with X-Team <Arrow /></button>
        <ExternalLink className="open-roles" href={rolesUrl}>
          <span className="hero-roles-desktop">Open Roles <span aria-hidden="true">↗</span></span>
          <span className="hero-roles-phone">Not an X-Teamer yet? See open roles</span>
        </ExternalLink>
      </div>
      <div className="hero-strip">
        {heroStrip.map(([file, start]) => <div key={file} style={delay(start)}>
          <LandingImage file={file} priority />
        </div>)}
      </div>
    </div>
    <div className="word-band" data-paused={paused || undefined}>
      <div className="word-track" aria-hidden="true">
        {[0, 1].map(copy => <div key={copy}>{wordBand.map(word => <span key={word}>{word}
          <LandingImage file="brand-x-mark-white.png" decorative priority /></span>)}</div>)}
      </div>
      <button className="band-pause" type="button" onClick={() => setPaused(!paused)}
        aria-pressed={paused} aria-label={paused ? 'Play moving text' : 'Pause moving text'}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          {paused ? <path d="m8 4 13 8-13 8Z" /> : <path d="M6 5h4v14H6zm8 0h4v14h-4z" />}
        </svg>
      </button>
    </div>
  </section>
}

function PhotoWall() {
  return <section className="wrap photo-wall" aria-labelledby="wall-heading">
    <div className="wall-intro" data-reveal>
      <p className="label">Remote all year</p>
      <h2 id="wall-heading"><Lines lines={['Every time zone.', 'One crew.']} /></h2>
      <p className="lead">Online all year, in person every year. Talks, game nights and community updates keep the crew close. The Summit and the Outposts are where it gets real.</p>
    </div>
    <div className="photo-grid">
      {wallImages.map(([file, label, caption], i) => <figure key={file} className={`wall-tile wall-tile-${i}`} data-reveal style={delay(i * 60)}>
        <LandingImage file={file} desktopOnly={i > 2} />
        <figcaption><small>{label}</small> {caption}</figcaption>
      </figure>)}
    </div>
  </section>
}

function Seasons() {
  return <section id="seasons" className="seasons" aria-labelledby="seasons-heading" tabIndex={-1}>
    <div className="watermark" data-drift aria-hidden="true">SEASONS</div>
    <div className="wrap season-layout">
      <div className="season-title" data-reveal>
        <p className="label">Seasons</p>
        <h2 id="seasons-heading"><Lines lines={['Every season', 'is a story', 'we live', 'together.']} /></h2>
      </div>
      <LandingImage className="season-art" file="season-13-key-art.jpg" />
      <div className="season-copy" data-reveal>
        <p className="lead">A few months, one theme. Events, challenges and drops that give the year a beginning, a middle and an end. Show up, earn your X-Coins, keep the gear.</p>
        <ExternalLink className="key-button gold-button" href="https://x-team.com/magazine/seasons">Season 13: the final stretch <Arrow /></ExternalLink>
      </div>
    </div>
  </section>
}

function FeatureRows() {
  return <div className="wrap editorial">
    <div className="feature-rows" aria-label="Community life">
      {features.map(({ id, label, heading, description, mobile, chips, cover, secondary, card }, i) => {
        const Icon = card.icon
        const note = <><span className="feature-icon"><Icon size={23} /></span><span><strong>{card.title}</strong><small>{card.caption}</small></span></>
        return <article className={`feature-row feature-${id}`} key={id} id={id} tabIndex={-1} aria-labelledby={`${id}-heading`}>
          <div className="feature-copy" data-reveal>
            <p className="label feature-label">{label}</p>
            <h2 id={`${id}-heading`}><span className="desktop-copy"><Lines lines={heading} /></span><span className="mobile-copy">{label}</span></h2>
            <p className="lead desktop-copy">{description}</p>
            <p className="lead mobile-copy">{mobile}</p>
            {chips && <ul className="feature-chips">{chips.map(chip => <li key={chip}>{chip}</li>)}</ul>}
            {card.href && <ExternalLink className="mobile-copy feature-mobile-link" href={card.href}>
              {id === 'meet-up' ? card.title : 'Explore Unleash'} <span aria-hidden="true">↗</span>
            </ExternalLink>}
          </div>
          <div className="feature-visual" data-reveal style={{ '--feature-travel': i % 2 ? '-48px' : '48px' } as CSSProperties}>
            {secondary && <LandingImage className="feature-secondary" file={secondary} desktopOnly />}
            <LandingImage className="feature-cover" file={cover} />
            {card.href ? <ExternalLink className="feature-note" href={card.href}>{note}</ExternalLink> : <div className="feature-note">{note}</div>}
          </div>
        </article>
      })}
    </div>
    <section className="feature-row house-row" id="houses" tabIndex={-1} aria-labelledby="houses-heading">
      <div className="feature-copy" data-reveal>
        <p className="label">Houses</p>
        <h2 id="houses-heading"><Lines lines={['Four Houses.', 'One cup.']} /></h2>
        <p className="lead">Every X-Teamer joins a House for the year. Arena seasons, trivia nights and a lot of friendly trash talk decide who lifts the cup.</p>
      </div>
      <div className="house-grid">
        {houses.map((house, i) => <figure className="house-tile" key={house} data-reveal style={delay(i * 70)}>
          <LandingImage file={`house-${house.toLowerCase()}.png`} decorative /><figcaption>{house}</figcaption>
        </figure>)}
      </div>
    </section>
  </div>
}

function Values() {
  return <section className="values" aria-labelledby="values-heading">
    <div className="watermark" data-drift aria-hidden="true">KEEP MOVING FORWARD</div>
    <div className="wrap">
      <p className="label">What we live by</p>
      <h2 id="values-heading" data-reveal>X = Gratitude + Service</h2>
      <p className="values-lead">Online or in person, it’s the same crew.</p>
      <div className="value-grid">
        {values.map(([file, title, copy], i) => <article className="value-card" key={file} data-reveal style={delay(i * 80)}>
          <LandingImage file={file} decorative /><h3>{title}</h3><p>{copy}</p>
        </article>)}
      </div>
    </div>
  </section>
}

function LandingFooter() {
  return <footer className="wrap landing-footer">
    <div className="footer-grid">
      <div className="footer-brand"><LandingImage file="brand-x-team-logo-white.png" /><p>Keep moving forward.</p></div>
      <div><h3 className="label">Join X-Team</h3><a href="https://x-team.com/careers">Why work with us</a><ExternalLink href={rolesUrl}>Open Roles</ExternalLink></div>
      <div><h3 className="label">Explore</h3><a href="https://x-team.com/magazine">Magazine</a><a href="https://x-team.com/kmf-podcast">Podcast</a><a href="https://x-team.com/newsroom">Newsroom</a><a href={outpostUrl}>X-Outposts</a><a href={unleashUrl}>Unleash</a></div>
      <div><h3 className="label">Connect</h3><ExternalLink href="https://www.linkedin.com/company/x-team/">LinkedIn</ExternalLink><ExternalLink href="https://www.youtube.com/@X-TeamEliteTechTalent">YouTube</ExternalLink><ExternalLink href="https://www.instagram.com/xteam_community/">Instagram</ExternalLink></div>
    </div>
    <div className="footer-legal"><span>2026 © All rights reserved. X-Team International Pty Ltd.</span><a href="https://x-team.com/privacy-policy">Privacy Policy</a></div>
  </footer>
}

export default function LandingPage({ onSignIn, view, prototypeBar, onCandidateLink }: {
  onCandidateLink?(email: string): void
  onSignIn(): void
  view: PreviewViewport
  prototypeBar: ReactNode
}) {
  const page = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  useLandingMotion(page)

  useLayoutEffect(() => {
    const landing = page.current
    const controls = bar.current
    if (!landing || !controls) return
    const measure = () => landing.style.setProperty('--lp-preview-bar-height', `${controls.getBoundingClientRect().height}px`)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(controls)
    return () => observer.disconnect()
  }, [])

  return <div className="lp" ref={page}>
    <a className="landing-skip" href="#signin">Skip to sign in</a>
    <div ref={bar} className="landing-preview-bar">{prototypeBar}</div>
    <div className="landing-preview" data-view={view}>
      <div className="landing-chrome"><LandingHeader onSignIn={onSignIn} /></div>
      <main id="main" tabIndex={-1}>
        <Hero onSignIn={onSignIn} />
        <PhotoWall />
        <Seasons />
        <FeatureRows />
        <Values />
        <section className="wrap ways-in" aria-labelledby="ways-heading">
          <p className="label">Keep moving forward</p>
          <h2 id="ways-heading" data-reveal><Lines lines={['Your next chapter', 'starts here.']} /></h2>
          <div className="doors">
            <article className="door member-door" data-reveal>
              <h3>I’m an X-Teamer</h3><p>Sign in to find the feed, the Vault, your achievements and your people.</p>
              <button className="key-button white-button" type="button" onClick={onSignIn}>Sign in <Arrow /></button>
            </article>
            <article className="door" data-reveal>
              <h3>I want to join</h3><p>Find your next engineering role with X-Team.</p>
              <ExternalLink className="key-button outline-button" href={rolesUrl}>Open Roles <Arrow /></ExternalLink>
            </article>
            <CandidateEmailForm onRequest={onCandidateLink} />
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  </div>
}
