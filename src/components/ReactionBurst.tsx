import { publicAssetUrl } from '../services/publicAssetUrl'
import type { CSSProperties } from 'react'

const directions = [[-1, -.75], [.82, -.87], [1, .19], [.52, .89], [-.75, .73], [-1, .09]]

const postTravel = [[-30, -20], [23, -29], [39, -6], [26, 22], [-17, 26], [-39, 8]]

export default function ReactionBurst({ large = false, post = false }: { large?: boolean; post?: boolean }) {
  return (
    <span className={post ? "reaction-burst post-reaction-burst" : "reaction-burst"} aria-hidden="true">
      {large && <svg className="reaction-burst-mark" viewBox="0 0 131.06 131.06">
        <image href={publicAssetUrl('/art/x-team-white-original.svg')} width="374.28" height="131.06" />
      </svg>}
      {directions.map(([x, y], index) => (
        <span key={index} className="reaction-particle" style={{
          '--particle-x': `${post ? postTravel[index][0] : x * (large ? 34 : 14)}px`,
          '--particle-y': `${post ? postTravel[index][1] : y * (large ? 29 : 12)}px`,
          '--particle-tilt': `${(index - 2) * 11}deg`,
        } as CSSProperties}>×</span>
      ))}
    </span>
  )
}
