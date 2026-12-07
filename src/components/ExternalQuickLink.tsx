export default function ExternalQuickLink({ label, target, mobile = false }: {
  label: string; target: string; mobile?: boolean
}) {
  return <a href={target} target="_blank" rel="noopener noreferrer"
    className={mobile ? 'external-quick-link hub-link flex items-center text-left text-sm font-semibold' : 'external-quick-link rail-quick-link'}>
    {mobile && <span className="quick-badge" aria-hidden="true">{label[0]}</span>}
    <span className="quick-link-label">{label}</span>
    <span className="quick-external-arrow" aria-hidden="true">↗</span>
    <span className="sr-only"> (opens in a new tab)</span>
  </a>
}
