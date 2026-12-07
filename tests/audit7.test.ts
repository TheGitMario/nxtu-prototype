import test from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { scheduledProfileExample } from '../src/mock/audit7Data.ts'
import { administer, bannersFor, emptySocial, scheduledFor, reschedulePost, publishScheduled, cancelScheduled } from '../src/services/socialState.ts'
const world = {...mockData,posts:[...mockData.posts,...mockData.incomingPosts]}
test('Block 7 fictional waiting draft stays author-only through reschedule, publish and cancellation', () => {
 const state={...emptySocial(),scheduled:[{post:scheduledProfileExample,scheduledFor:scheduledProfileExample.publishedAt}]}
 assert.equal(scheduledFor(state,'demo-lucia').length,1)
 assert.equal(scheduledFor(state,'demo-ana').length,0)
 assert.equal(reschedulePost(state,{uid:'demo-ana',postId:scheduledProfileExample.id,scheduledFor:'2026-12-05T09:00:00Z'}).ok,false)
 const changed=reschedulePost(state,{uid:'demo-lucia',postId:scheduledProfileExample.id,scheduledFor:'2026-12-05T09:00:00Z'})
 assert.ok(changed.ok)
 const published=publishScheduled(changed.state,{uid:'demo-lucia',postId:scheduledProfileExample.id,requestId:'audit7-publish'})
 assert.ok(published.ok);assert.equal(published.state.scheduled.length,0)
 assert.equal(published.state.posts.at(-1)?.body,scheduledProfileExample.body)
 assert.equal(published.state.ledger.length,0)
 const canceled=cancelScheduled(state,{uid:'demo-lucia',postId:scheduledProfileExample.id})
 assert.ok(canceled.ok);assert.equal(canceled.state.scheduled.length,0)
 assert.equal(state.scheduled.length,1)
})
test('Block 7 saved crop survives unrelated edits and cap rejection without overwriting banner state', () => {
 const admin=mockData.people.find(p=>p.uid==='demo-ana')!
 const banner={...mockData.banners[0],mobileFocal:{x:65,y:29}}
 const saved=administer(world,emptySocial(),admin,{kind:'save_banner',banner,create:false},'audit7-crop')
 assert.ok(saved.ok)
 const edited=administer(world,saved.state,admin,{kind:'save_banner',banner:{...bannersFor(mockData.banners,saved.state)[0],title:'Fictional crop preserved'},create:false},'audit7-title')
 assert.ok(edited.ok);assert.deepEqual(bannersFor(mockData.banners,edited.state)[0].mobileFocal,{x:65,y:29})
 const rejected=administer(world,edited.state,admin,{kind:'save_banner',banner:{...banner,id:'audit7-fourth'},create:true},'audit7-cap')
 assert.equal(rejected.ok,false);if(!rejected.ok)assert.equal(rejected.error.code,'limit_reached')
 assert.deepEqual(bannersFor(mockData.banners,edited.state)[0].mobileFocal,{x:65,y:29})
 assert.equal(bannersFor(mockData.banners,edited.state).length,3)
})
