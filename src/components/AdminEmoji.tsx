import { useState } from 'react'
import { useEmojiLibrary } from './emojiContext'
import { EmojiGlyph } from './EmojiPicker'
import { BUILTIN_CUSTOM_EMOJI } from '../services/emojiLibrary'
import { SearchIcon } from './icons'

/** Admin › Emoji: every custom emoji with who added it. Remove asks first; old posts then show the :shortcode: as text. */
export default function AdminEmoji() {
  const { entries, removed, remove } = useEmojiLibrary()
  const [query, setQuery] = useState(''), [confirm, setConfirm] = useState<string | null>(null), [notice, setNotice] = useState('')
  const rows = [
    ...BUILTIN_CUSTOM_EMOJI.map(name => ({ name, group: 'X-Team', who: 'Built in', when: '' })),
    ...entries.map(e => ({ name: e.name, group: e.official ? 'X-Team' : 'Community', who: e.addedByName ?? 'Someone', when: e.addedAt ? new Date(e.addedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '' })),
  ].filter(row => !removed.includes(row.name) && `${row.name} ${row.who} ${row.group}`.toLowerCase().includes(query.trim().toLowerCase().replace(/:/g, '')))
  return <section className="release-layout admin-emoji">
    <div className="release-heading"><h1>Emoji</h1><span className="release-tag pu">{rows.length} live</span></div>
    <p className="text-sm text-muted">Anyone can add emoji, no approval. People can remove their own; admins can remove any.</p>
    <label className="emoji-search mt-3"><SearchIcon size={17} /><input type="search" aria-label="Search emoji" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by :shortcode: or who added it" /></label>
    {notice && <p role="status" className="mt-2 text-sm text-green">{notice}</p>}
    <ul className="admin-emoji-list mt-3" aria-label="Custom emoji">
      {rows.map(row => <li key={row.name}>
        <span className="admin-emoji-art"><EmojiGlyph value={`:${row.name}:`} /></span>
        <span className="min-w-0"><strong>:{row.name}:</strong><span className="block text-xs text-muted">{row.group} · {row.who === 'Built in' ? 'Built in' : `Added by ${row.who}`}{row.when ? ` · ${row.when}` : ''}</span></span>
        {confirm === row.name
          ? <span className="admin-emoji-confirm scheduled-actions" role="group" aria-label={`Confirm removing :${row.name}:`}><span className="text-xs">Old posts will show :{row.name}: as text.</span><button type="button" className="sched-btn sched-danger" onClick={() => { const error = remove(row.name); setConfirm(null); setNotice(error ?? `:${row.name}: removed.`) }}>Remove</button><button type="button" className="sched-btn sched-secondary" onClick={() => setConfirm(null)}>Keep it</button></span>
          : <button type="button" className="admin-text-action text-red" onClick={() => setConfirm(row.name)}>Remove</button>}
      </li>)}
      {!rows.length && <li className="text-sm text-muted">No emoji match.</li>}
    </ul>
  </section>
}
