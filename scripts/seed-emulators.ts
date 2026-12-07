import { mockData } from '../src/mock/mockData.ts'
// This utility has no configurable hostname or project: local demo only.
const fields = { schemaVersion: { integerValue: '1' }, fictional: { booleanValue: true } }
function encode(value: unknown): unknown {
  if (value === null) return { nullValue: null }
  if (typeof value === 'string') return { stringValue: value }
  if (typeof value === 'boolean') return { booleanValue: value }
  if (typeof value === 'number') return { integerValue: String(value) }
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } }
  return { mapValue: { fields: Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, encode(item)])) } }
}
const encoded = encode(mockData) as { mapValue: { fields: typeof fields } }
const result = await fetch('http://127.0.0.1:8080/v1/projects/demo-nxtu/databases/(default)/documents/demo/bootstrap', {
  method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' }, body: JSON.stringify({ fields: encoded.mapValue.fields }), signal: AbortSignal.timeout(3000),
})
if (!result.ok) throw new Error(`Local seed failed: ${result.status}`)
console.log('Seeded fictional demo-nxtu fixture on localhost only.')
