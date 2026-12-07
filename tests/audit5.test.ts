import test from 'node:test'
import assert from 'node:assert/strict'
import { eventArtwork, eventTimeLines, validEventImage, weekStart } from '../src/services/eventPresentation.ts'
import { createEvent } from '../src/services/community.ts'
import { mockData } from '../src/mock/mockData.ts'

test('event artwork resolves presets and fictional image metadata to valid bundled sources', () => {
  for (const image of ['preset:pixel','https://art.example/event.jpg','https://real.invalid/image.png','javascript:bad']) assert.equal(eventArtwork({image,kind:'official'}),'/art/reference-live.jpg')
  assert.equal(eventArtwork({image:'preset:pixel',kind:'group'}),'/art/reference-arena.jpg')
  assert.equal(eventArtwork({kind:'official',spaceId:'vault'}),'/art/xmas-door.jpg')
  assert.equal(eventArtwork({image:'/art/reference-forest.jpg',kind:'official'}),'/art/reference-forest.jpg')
})
test('compact event times retain local date rollover, UTC and actual duration', () => {
  const lines=eventTimeLines({startsAt:'2026-12-04T01:00:00Z',endsAt:'2026-12-04T02:30:00Z'},'America/Sao_Paulo')
  assert.equal(lines.local,'Thu, Dec 3 · 22:00 your time');assert.equal(lines.utc,'01:00 UTC · 90 min')
  assert.equal(weekStart('2026-12-03'),weekStart('2026-12-06'));assert.equal(weekStart('2026-12-08')-weekStart('2026-12-03'),604800000)
})
test('event creation keeps local raster artwork while rejecting unsafe images and unchanged link/role violations', () => {
  const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jN9sAAAAASUVORK5CYII='
  const draft={title:'Fictional image event',about:'Local preview.',startsAt:'2026-12-04T12:00:00Z',endsAt:'2026-12-04T13:00:00Z',kind:'official' as const,link:'https://calls.example/demo',image}
  const result=createEvent(mockData.people,mockData.groups,'demo-ana',draft,'event-local-photo')
  assert.equal(typeof result,'object');if(typeof result!=='string')assert.equal(result.image,image)
  assert.equal(eventArtwork({image,kind:'official'}),image)
  for(const invalid of ['data:image/svg+xml;base64,PHN2Zz4=','javascript:bad','https://real.invalid/art.png','data:image/png;base64,'+'A'.repeat(7000000)]){
    assert.equal(validEventImage(invalid),false);assert.equal(typeof createEvent(mockData.people,mockData.groups,'demo-ana',{...draft,image:invalid},'bad'),'string')
  }
  assert.equal(typeof createEvent(mockData.people,mockData.groups,'demo-lucia',draft,'member'),'string')
  assert.equal(typeof createEvent(mockData.people,mockData.groups,'demo-ana',{...draft,link:'https://real.invalid'},'real-link'),'string')
})
