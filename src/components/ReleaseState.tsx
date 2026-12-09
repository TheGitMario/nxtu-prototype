import ReleaseImage from './ReleaseImage'

type Props =
  | { kind:'empty'; title:string; detail:string; action:string; onAction():void }
  | { kind:'loading'; label:string; rows?:number }
  | { kind:'error'; detail:string; onAction():void }
export default function ReleaseState(props: Props) {
  if (props.kind === 'loading') return <section className="release-skeleton" role="status" aria-busy="true" aria-label={props.label}>
    {Array.from({length:props.rows ?? 3},(_,index) => <div key={index} className="release-card" aria-hidden="true"><i/><span/><span/></div>)}
  </section>
  if (props.kind === 'error') return <div className="release-error" role="status"><span>{props.detail}</span><button type="button" className="tactile-black" onClick={props.onAction}>Retry</button></div>
  return <section className="release-card release-state-empty">
    <ReleaseImage name="character-the-watchman" alt=""/><h2>{props.title}</h2><p>{props.detail}</p>
    <button type="button" className="tactile-purple" onClick={props.onAction}>{props.action}</button>
  </section>
}
