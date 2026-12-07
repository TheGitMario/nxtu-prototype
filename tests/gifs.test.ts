import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createGifProvider, validGif } from '../src/services/gifProvider.ts'
import { mockData } from '../src/mock/mockData.ts'
import { createPost, createReply, emptySocial, joinThanks, POST_CLOCK, postContentInput, publishScheduled, thanksParticipants, type PostInput, type SocialWorld } from '../src/services/socialState.ts'

const viewer = mockData.people.find(person => person.uid === 'demo-lucia')!
const options = { customerId: viewer.uid }
const world: SocialWorld = mockData
const demoGif = async () => (await createGifProvider().trending(options)).items[0]

test('offline GIFs search by title and category and ship matching animated and static art', async () => {
  const provider = createGifProvider({ fetcher: () => { throw new Error('Offline mode must not fetch') } })
  const items = (await provider.trending(options)).items
  assert.equal(items.length, 12)
  assert.equal(new Set(items.map(item => item.id)).size, items.length)
  assert.deepEqual((await provider.categories(options)).map(category => category.label), ['High Five', 'Ship It', 'Celebrate', 'Coffee', 'Reactions'])
  assert.deepEqual((await provider.search('  HIGH FIVE  ', options)).items.map(gif => gif.slug), ['high-five', 'team-high-five'])
  assert.deepEqual((await provider.search('iced coffee', options)).items.map(gif => gif.slug), ['iced-coffee'])
  assert.deepEqual((await provider.search('zzzz', options)).items, [])
  for (const gif of items) {
    assert.ok(validGif(gif))
    const read = (url: string) => readFile(new URL(`../public${url}`, import.meta.url), 'utf8')
    assert.match(await read(gif.previewUrl), /<animate/)
    assert.doesNotMatch(await read(gif.stillUrl), /<animate/)
  }
})

test('recent GIFs are scoped to the sender, ordered by use, and cleared by reset', async () => {
  const provider = createGifProvider()
  const [one, two] = (await provider.trending(options)).items
  assert.deepEqual((await provider.recent(options)).items, [])
  await provider.recordShare(one, options.customerId)
  await provider.recordShare(two, options.customerId)
  await provider.recordShare(one, options.customerId)
  assert.deepEqual((await provider.recent(options)).items, [one, two])
  assert.deepEqual((await provider.recent({ customerId: 'another-user' })).items, [])
  provider.clearMockRecents()
  assert.deepEqual((await provider.recent(options)).items, [])
})

test('live KLIPY requests preserve result order and delivery URLs and send the correct options', async () => {
  const calls: { url: URL; init?: RequestInit }[] = []
  const file = (slug: string) => ({
    md: { webp: { url: `https://static.klipy.com/${slug}.webp?delivery=%2Ftoken`, width: 240, height: 160 },
      jpg: { url: `https://static2.klipy.com/${slug}.jpg?frame=1`, width: 240, height: 160 } },
    sm: { gif: { url: `https://static1.klipy.com/${slug}.gif?delivery=thumb`, width: 120, height: 80 } },
  })
  const provider = createGifProvider({ appKey: 'example', locale: 'br', language: 'pt', fetcher: async (input, init) => {
    const url = new URL(String(input))
    calls.push({ url, init })
    const data = url.pathname.endsWith('/categories') ? [{ name: 'Comemorar', query: 'festa' }]
      : { data: [{ id: 6, slug: 'b', title: 'B', file: file('b') }, { id: 2, slug: 'a', title: 'A', file: file('a') }], has_next: true }
    return Response.json({ result: true, data })
  } })
  const signal = new AbortController().signal
  const result = await provider.search('ship it', { ...options, page: 2, signal })
  assert.deepEqual(result.items.map(gif => gif.id), ['6', '2'])
  assert.equal(result.hasNext, true)
  assert.equal(result.items[0].url, file('b').md.webp.url)
  assert.equal(result.items[0].previewUrl, file('b').sm.gif.url)
  assert.equal(result.items[0].stillUrl, file('b').md.jpg.url)
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), {
    q: 'ship it', page: '2', per_page: '24', customer_id: options.customerId, locale: 'br', content_filter: 'high', format_filter: 'webp,gif,jpg',
  })
  assert.equal(calls[0].url.origin + calls[0].url.pathname, 'https://api.klipy.com/api/v1/example/gifs/search')
  assert.equal(calls[0].init?.signal, signal)
  assert.deepEqual(await provider.categories(options), [{ label: 'Comemorar', query: 'festa' }])
  assert.equal(calls[1].url.searchParams.get('locale'), 'pt_BR')
  await provider.trending(options)
  await provider.recent(options)
  await provider.recordShare(result.items[0], options.customerId)
  assert.deepEqual(calls.slice(2).map(call => call.url.pathname), [
    '/api/v1/example/gifs/trending', `/api/v1/example/gifs/recent/${options.customerId}`, '/api/v1/example/gifs/share/b',
  ])
  assert.equal(calls[4].init?.method, 'POST')
  assert.deepEqual(JSON.parse(String(calls[4].init?.body)), { customer_id: options.customerId, q: 'ship it' })
})

test('GIF-only posts survive scheduling and GIF-only Thanks joins keep their media and coin behavior', async () => {
  const gif = await demoGif()
  const input: PostInput = { requestId: 'gif-post', viewer, groupId: null, body: '', photos: 0, gif, addOn: { kind: 'none' },
    lock: null, putInBanner: false, scheduledFor: new Date(POST_CLOCK + 3_600_000).toISOString() }
  const queued = createPost(world, emptySocial(), input)
  assert.ok(queued.ok)
  assert.deepEqual(postContentInput(queued.state.scheduled[0].post).gif, gif)
  const made = publishScheduled(queued.state, { requestId: 'publish-gif', uid: viewer.uid, postId: queued.data.ref })
  assert.ok(made.ok)
  assert.deepEqual(made.state.posts[0].gif, gif)
  const joined = joinThanks(world, made.state, { requestId: 'add-thanks-gif', uid: viewer.uid, postId: 'p01', line: '', coins: 5, gif })
  assert.ok(joined.ok)
  assert.deepEqual(thanksParticipants(world, joined.state, world.posts.find(post => post.id === 'p01')!).at(-1)?.gif, gif)
  assert.equal(joined.state.joins[0].coins, 5)
  assert.equal(joined.state.ledger.length, 2)
})

test('GIF-only and captioned replies persist and unsafe media is rejected without changing state', async () => {
  const gif = await demoGif()
  const input = { requestId: 'reply-gif', postId: 'p04', viewer, body: '', photos: 0, quotedReplyId: 'audit6-reply-nadia', gif }
  const sent = createReply(world, emptySocial(), input)
  assert.ok(sent.ok)
  assert.deepEqual(sent.state.replies[0].gif, gif)
  assert.equal(sent.state.replies[0].quotedReplyId, input.quotedReplyId)
  const caption = createReply(world, sent.state, { ...input, requestId: 'caption-gif', body: 'Coffee for everyone.' })
  assert.ok(caption.ok)
  assert.equal(caption.state.replies[1].body, 'Coffee for everyone.')
  const invalid = createReply(world, caption.state, { ...input, requestId: 'bad-gif', gif: { ...gif, stillUrl: 'https://invalid.example/demo.gif' } })
  assert.ok(!invalid.ok)
  assert.equal(caption.state.replies.length, 2)
})
