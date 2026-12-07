import { PlusIcon } from './icons'

export default function MobileComposeKey({ onCompose }: { onCompose(opener: HTMLButtonElement): void }) {
  return (
    <div className="mobile-compose-float">
      <button
        type="button"
        aria-label="New post"
        className="key floating-compose-key tactile-purple"
        onClick={event => onCompose(event.currentTarget)}
      >
        <PlusIcon size={26} />
      </button>
    </div>
  )
}
