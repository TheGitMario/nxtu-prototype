import { mockData, type DemoData } from '../mock/mockData.ts'
import { avatarAssetFor } from './avatarAssets.ts'
const loadEmulatorData = async () => (await import('./firebase.ts')).loadEmulatorData()
export type DataSource = 'memory' | 'emulators'
export interface DataResult { data: DemoData; source: DataSource }
export async function loadDemoData(loader = loadEmulatorData): Promise<DataResult> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const data = await Promise.race([loader(), new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Local emulator timeout')), 1800) })])
    const snapshot = structuredClone(data)
    // Older emulator fixtures used null for the same bundled fictional identities.
    snapshot.people = snapshot.people.map(person => ({ ...person, avatarAssetId: avatarAssetFor(person.uid) }))
    return { data: snapshot, source: 'emulators' }
  } catch { return { data: structuredClone(mockData), source: 'memory' } } finally { clearTimeout(timer) }
}
export function normalizeCandyCanes(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(999, Math.floor(value))) : 0
}
export function canOpenLockedPost(held: number, required: number): boolean { return held >= required }
