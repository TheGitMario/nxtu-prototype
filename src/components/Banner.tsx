import ReleaseImage from "./ReleaseImage"
import { AdminNavigation, BannerNavigation } from './adminNavigation'
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Banner, CalendarEvent, Person, Post } from '../types.ts'
import { DEMO_NOW, formatDay } from '../services/feedLogic.ts'
import { bannerFocal, bannerImage } from '../services/visualAssets.ts'
import { MAX_BANNERS } from '../services/socialState'
import { DotsIcon } from './icons.tsx'

const tone = { ink: 'bg-banner-ink text-banner-text', gold: 'bg-gold text-on-gold', light: 'border border-line bg-card text-ink' }
const button = { white: 'bg-banner-button text-on-gold', black: 'bg-banner-ink text-banner-text', purple: 'bg-purple text-on-purple' }
interface BannerStripProps { editing?: boolean; posts?: Post[]; events?: CalendarEvent[]; banners: Banner[]; isAdmin: boolean; people: Person[]; onNotice(text: string): void }
/** Full-bleed carousel. Rotation resumes after interaction; no play, pause or resume controls. */
export default function BannerStrip({ banners, isAdmin, people, events = [], posts = [], editing = false }: BannerStripProps) {
  const onOpen = useContext(BannerNavigation), onAdmin = useContext(AdminNavigation)
  const elapsed = useRef(0)
  const [progress,setProgress]=useState(0)
  const scroller = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState(banners[0]?.id), [menu, setMenu] = useState(false)
  const slides = useMemo(()=>[...banners].sort((a,b)=>a.order-b.order).slice(0,MAX_BANNERS),[banners])
  const [touching,setTouching]=useState(false),[hover,setHover]=useState(false),[focused,setFocused]=useState(false)
  const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [hidden,setHidden]=useState(document.hidden)
  useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(media.matches),visibility=()=>setHidden(document.hidden);media.addEventListener('change',change);document.addEventListener('visibilitychange',visibility);return()=>{media.removeEventListener('change',change);document.removeEventListener('visibilitychange',visibility)}},[])
  const active = Math.max(0, slides.findIndex(b => b.id === activeId))
  const current = slides[active]
  const go = useCallback((index: number) => {
    if(!slides.length)return
    elapsed.current=0;setProgress(0)
    const next = (index + slides.length) % slides.length
    setActiveId(slides[next].id); setMenu(false)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scroller.current?.scrollTo({ left: next * scroller.current.clientWidth, behavior: reduced ? 'instant' : 'smooth' })
  },[slides])
  const paused=editing||hover||touching||focused||reduced||hidden||menu
  useEffect(()=>{
    if(paused||slides.length<2)return
    let last=performance.now(),frame=0
    const tick=(now:number)=>{const delta=now-last;last=now;if(scroller.current?.getClientRects().length){elapsed.current+=delta;setProgress(Math.min(1,elapsed.current/5000));if(elapsed.current>=5000){go(active+1);return}}frame=requestAnimationFrame(tick)}
    frame=requestAnimationFrame(tick)
    return()=>cancelAnimationFrame(frame)
  },[active,paused,slides.length,go])
  const position = useRef(active)
  useEffect(() => { position.current = active }, [active])
  // Resize and edits keep the chosen banner aligned, including when an active banner disappears.
  const slideKey = slides.map(b=>b.id).join('|')
  useEffect(() => {
    const node = scroller.current
    if (!node) return
    const align = () => node.scrollTo({left:position.current * node.clientWidth,behavior:'instant'})
    const observer = new ResizeObserver(align)
    observer.observe(node); align()
    return () => observer.disconnect()
  }, [slideKey])
  if (!current) return null
  const editor = people.find(p => p.uid === current.lastEditedByUid)?.displayName ?? 'an admin'
  return <section aria-label="Announcements" aria-roledescription="carousel" className="banner-carousel relative" onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(true)}} onPointerLeave={e=>{if(e.pointerType==='mouse')setHover(false)}} onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}>
    <div ref={scroller} onPointerDown={e=>{if(e.pointerType==='touch')setTouching(true)}} onPointerUp={()=>setTouching(false)} onPointerCancel={()=>setTouching(false)} tabIndex={0} aria-label="Banner slides. Use left and right arrow keys." onKeyDown={e => { if(e.target!==e.currentTarget)return; if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(active+(e.key==='ArrowRight'?1:-1))} }} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-2xl" onScroll={e => {
      const el=e.currentTarget,index=Math.round(el.scrollLeft/Math.max(1,el.clientWidth))
      if(slides[index] && index!==active){elapsed.current=0;setProgress(0);setActiveId(slides[index].id);setMenu(false)}
    }}>
      {slides.map((banner,index) => <article key={banner.id} aria-label={`${index+1} of ${slides.length}: ${banner.title}`} aria-roledescription="slide" inert={index!==active} className={`hero-banner banner-tone-${banner.tone} relative w-full shrink-0 snap-center overflow-hidden ${tone[banner.tone]}`}>
        <BannerContent banner={banner} posts={posts} events={events} onOpen={e=>onOpen(banner,e.currentTarget)} />
      </article>)}
    </div>
    {isAdmin && <div className="absolute right-2 top-2 z-10">
      <button type="button" aria-label="Edit banner" aria-expanded={menu} onClick={()=>setMenu(v=>!v)} className="grid size-11 place-items-center bg-[#171719] text-white"><DotsIcon vertical /></button>
      {menu && <div role="menu" className="absolute right-0 top-12 w-56 rounded-xl border border-line bg-card p-2 text-ink shadow-lg">
        {['Edit this banner','Manage banners'].map(label=><button key={label} role="menuitem" type="button" onClick={()=>{setMenu(false);onAdmin?.(label==='Edit this banner'?current.id:undefined)}} className="block min-h-11 w-full px-2 py-1.5 text-left text-sm">{label}</button>)}
        <p className="mt-1 px-2 pt-2 text-xs text-muted">Last edited by {editor} · {formatDay(current.lastEditedAt)}</p>
      </div>}
    </div>}
    {slides.length>1 && <div className="banner-controls">
      <button className="desktop-arrow previous" type="button" aria-label="Previous banner" onClick={()=>go(active-1)}>‹</button>
      {slides.map((b,index)=><button key={b.id} type="button" aria-label={`Banner ${index+1} of ${slides.length}`} aria-current={index===active} onClick={()=>go(index)}><span className="banner-dot"><span style={{transform:`scaleX(${index===active?(reduced?1:progress):0})`}} /></span></button>)}
      <button className="desktop-arrow next" type="button" aria-label="Next banner" onClick={()=>go(active+1)}>›</button>
      <span className="sr-only" aria-live={paused?'polite':'off'}>Banner {active+1} of {slides.length}: {current.title}</span>
    </div>}
  </section>
}

/** Shared by Home and the live editor; focal points affect artwork only. */
export function BannerContent({banner,events,posts,hideArtwork=false,onOpen}:{
 banner:Banner; events:readonly CalendarEvent[]; posts:readonly Post[]; hideArtwork?:boolean; onOpen?:(event:React.MouseEvent<HTMLButtonElement>)=>void
}) {
 const event = events.find(event => event.id === (banner.eventId ?? (banner.target?.kind === 'event' ? banner.target.value : undefined)))
 const durationLabel = posts.find(post => post.id === (banner.postId ?? (banner.target?.kind === 'post' ? banner.target.value : undefined)))?.challenge?.endsLabel
 const start = banner.startsAt ?? event?.startsAt, end = banner.endsAt ?? event?.endsAt
 const day = (value:string) => new Date(value).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}).toUpperCase()
 const clock = (value:string) => new Date(value).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'UTC'})
 const sameDay = start && end && start.slice(0,10) === end.slice(0,10)
 const duration = start && end && sameDay ? `${day(start)} · ${clock(start)} TO ${clock(end)} UTC` : start && end ? `${day(start)} TO ${new Date(start).getUTCMonth()===new Date(end).getUTCMonth()?new Date(end).getUTCDate():day(end)}` : start ? day(start) : end ? `UNTIL ${day(end)}` : durationLabel?.toUpperCase() ?? ''
 const live = (!start || Date.parse(start)<=DEMO_NOW) && (!end || Date.parse(end)>DEMO_NOW)
 const image = bannerImage(banner.image)
 const desktop = bannerFocal(banner, 'desktopFocal'), mobile = bannerFocal(banner, 'mobileFocal')
 const style = {
  '--banner-image-position': `${desktop.x}% ${desktop.y}%`,
  '--focal-x': `${mobile.x}%`,
  '--focal-y': `${mobile.y}%`,
 } as CSSProperties
 return <>{!hideArtwork && <ReleaseImage name={image} alt="" style={{...style,objectPosition:undefined}} imgClassName="hero-picture" priority/>}<div className="hero-copy"><div className="hero-duration"><span className={live?'live-dot':''} aria-hidden="true"/>{live?'LIVE NOW':'UP NEXT'}{duration&&` · ${duration}`}</div><h2>{banner.title||'Banner title'}</h2><p>{banner.line||'Your announcement goes here.'}</p><button type="button" onClick={onOpen} className={`min-h-11 px-4 py-2 text-[13px] font-bold ${button[banner.buttonColor]} tactile-${banner.buttonColor}`}>{banner.buttonText||'Open'}</button></div></>
}
