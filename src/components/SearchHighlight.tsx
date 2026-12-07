import type { ReactNode } from 'react'
import { searchKey } from '../services/search.ts'

/** Match the same accent-insensitive terms as the directory search without injecting HTML. */
export default function SearchHighlight({ text, query }: { text: string; query: string }) {
  const terms = searchKey(query).split(/\s+/).filter(Boolean).sort((a,b) => b.length - a.length)
  const normalized = searchKey(text), parts: ReactNode[] = []
  let start = 0
  for (let i = 0; i < text.length;) {
    const term = terms.find(term => normalized.startsWith(term,i))
    if (!term) { i++; continue }
    parts.push(text.slice(start,i),<mark key={i}>{text.slice(i,i+term.length)}</mark>)
    i += term.length; start = i
  }
  parts.push(text.slice(start)); return <>{parts}</>
}
