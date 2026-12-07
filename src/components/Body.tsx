import { useEmojiLibrary } from './emojiContext'
import { splitMentions } from '../services/feedLogic.ts'
import PersonLink from './PersonLink.tsx'
import type { Person } from '../types.ts'

/** Text with @{uid} mentions shown as names. Plain text only, never HTML. */
export default function Body({ text, people }: { text: string; people: Person[] }) {
  const {entries}=useEmojiLibrary()
  return <>{splitMentions(text).map((part, index) => part.uid
    ? <PersonLink uid={part.uid} key={index} className="font-semibold">@{people.find(person => person.uid === part.uid)?.displayName ?? 'someone'}</PersonLink>
    : <span key={index}>{part.text.split(/(:[a-z0-9_]+:)/g).map((text,i)=>{const entry=entries.find(e=>`:${e.name}:`===text);return entry?<img key={i} src={entry.image} alt={text} className="inline-text-emoji"/>:text})}</span>)}</>
}
