import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, inMemoryPersistence, setPersistence, signInAnonymously } from 'firebase/auth'
import { connectFirestoreEmulator, doc, getDoc, getFirestore } from 'firebase/firestore'
import { fictionalRoster } from '../mock/mockData.ts'
import { quickLinks } from './quickLinks.ts'
import type { DemoData } from '../mock/mockData.ts'
export const PROJECT_ID = 'demo-nxtu'
const HOST = '127.0.0.1'
let client: ReturnType<typeof createClient> | undefined
function createClient() {
  const app = initializeApp({ projectId: PROJECT_ID, apiKey: 'demo-only-no-real-key', appId: 'demo-nxtu-local' })
  const auth = getAuth(app)
  connectAuthEmulator(auth, `http://${HOST}:9099`, { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, HOST, 8080)
  return { auth, db }
}
export async function loadEmulatorData(): Promise<DemoData> {
  // Probe both local services before initializing an SDK. Never connect to production.
  await Promise.all([9099, 8080].map(async port => {
    const response = await fetch(`http://${HOST}:${port}/`, { signal: AbortSignal.timeout(700) })
    if (response.status >= 500) throw new Error('Emulator unavailable')
  }))
  client ??= createClient()
  await setPersistence(client.auth, inMemoryPersistence)
  if (!client.auth.currentUser) await signInAnonymously(client.auth)
  const snapshot = await getDoc(doc(client.db, 'demo', 'bootstrap'))
  if (!snapshot.exists()) throw new Error('Run npm run emulators:seed first')
  const data = snapshot.data() as DemoData
  if (!data.groups?.some(g => g.id === 'g-lisbon' && g.name === 'Lisbon Outpost 2027' && g.memberUids.includes('demo-lucia')) || data.groups?.some(g => ['g-football','g-pixel'].includes(g.id) && g.memberUids.includes('demo-lucia')) || !data.upNext?.filter(e => ['e3','e4'].includes(e.id)).every(e => e.invitedUids?.includes('demo-lucia'))) throw new Error('Reseed the Block 6 demo fixture')
  if (!data.inbox?.some(row => row.id === 'in-audit6-nadia') || !data.replies?.some(reply => reply.id === 'audit6-reply-nadia') || !data.seededPreferences || !fictionalRoster.every(p => data.people?.some(person => person.uid === `demo-${p.key}`)) || !Array.isArray(data.spaceSubmissions) || !data.itemTypes?.every(item=>typeof item.icon === 'string') || !data.upNext?.every(e=>Array.isArray(e.attendeeUids) && (e.kind==='official'||e.groupId)) || !data.groups?.every(g=>g.lifetime!=='until_date'||g.endsAt) || !data.forest || !data.treePrice || !data.spaces?.every(space => space.permissions && typeof space.reviewed === 'boolean') || !data.people?.every(person => person.accountType === 'member' && Array.isArray(person.grants)) || data.schemaVersion !== 1 || data.fictional !== true || !Array.isArray(data.people) || !Array.isArray(data.posts) || !Array.isArray(data.banners) || !Array.isArray(data.replies) || !Array.isArray(data.thanksJoins) || !data.defaultPreferences || typeof data.defaultPreferences.buddyVolunteer !== 'boolean' || !Array.isArray(data.inbox) || !Array.isArray(data.seedTrophyAwards) || !data.profiles.every(profile => Array.isArray(profile.helpsWith) && Array.isArray(profile.into) && profile.timeZone && profile.xteamerSince) || !data.people.every(p => p.uid.startsWith('demo-'))) throw new Error('Invalid demo fixture')
  // Older emulator snapshots may still contain the placeholder shortcuts.
  return { ...data, quickLinks }
}
