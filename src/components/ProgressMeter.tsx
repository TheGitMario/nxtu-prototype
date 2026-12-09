import type { CSSProperties } from 'react'

export default function ProgressMeter({ label,value,max }: {label:string;value:number;max:number}) {
  const bounded = Math.max(0,Math.min(value,max))
  return <div className="release-progress" role="progressbar" aria-label={label} aria-valuenow={bounded} aria-valuemin={0} aria-valuemax={max}>
    <span style={{ '--progress-width': (max > 0 ? bounded / max * 100 : 0) + '%' } as CSSProperties}/>
  </div>
}
