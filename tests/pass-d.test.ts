import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dateTimeIso, dateTimeParts } from '../src/services/scheduling.ts'
import { mockData } from '../src/mock/mockData.ts'
import { createPost, emptySocial, POST_CLOCK, reschedulePost, administer, bannersFor, type SocialWorld } from '../src/services/socialState.ts'
const world:SocialWorld={...mockData,posts:[...mockData.posts,...mockData.incomingPosts]}
const lucia=mockData.people.find(p=>p.uid==='demo-lucia')!,ana=mockData.people.find(p=>p.uid==='demo-ana')!
test('date/time adapters preserve UTC/local instants across date rollover and reject invalid dates',()=>{
 for(const zone of ['America/Sao_Paulo','Asia/Tokyo','America/New_York']){
  const previous=process.env.TZ;process.env.TZ=zone
  try {for(const iso of ['2026-12-04T01:15:00.000Z','2026-12-04T23:30:00.000Z'])for(const utc of [true,false])assert.equal(dateTimeIso(dateTimeParts(iso,utc),utc),iso)
   assert.equal(dateTimeIso('2026-02-30T09:00',true),null)
   if(zone==='America/New_York')assert.equal(dateTimeIso('2026-03-08T02:30',false),null)
  }finally{if(previous===undefined)delete process.env.TZ;else process.env.TZ=previous}
 }
})
test('rescheduling is author-only, future-only, keeps the waiting content and never publishes or pays',()=>{
 const result=createPost(world,emptySocial(),{requestId:'pass-d-schedule',viewer:lucia,groupId:null,body:'Fictional scheduled content',photos:0,addOn:{kind:'none'},lock:null,putInBanner:false,scheduledFor:new Date(POST_CLOCK+86400000).toISOString()})
 assert.ok(result.ok);const initial=result.state
 assert.equal(reschedulePost(initial,{uid:ana.uid,postId:result.data.ref,scheduledFor:new Date(POST_CLOCK+172800000).toISOString()}).ok,false)
 assert.equal(reschedulePost(initial,{uid:lucia.uid,postId:result.data.ref,scheduledFor:new Date(POST_CLOCK).toISOString()}).ok,false)
 const changed=reschedulePost(initial,{uid:lucia.uid,postId:result.data.ref,scheduledFor:new Date(POST_CLOCK+172800000).toISOString()});assert.ok(changed.ok)
 assert.deepEqual(changed.state.scheduled[0].post,initial.scheduled[0].post);assert.deepEqual(changed.state.posts,initial.posts);assert.deepEqual(changed.state.ledger,initial.ledger);assert.notEqual(changed.state.scheduled[0].scheduledFor,initial.scheduled[0].scheduledFor)
})
test('Admin banner focal point is validated and returned by the Feed query',()=>{
 const banner={...mockData.banners[0],mobileFocal:{x:83,y:27}}
 const result=administer(world,emptySocial(),ana,{kind:'save_banner',banner,create:false},'pass-d-focal');assert.ok(result.ok);assert.deepEqual(result.state.bannerEdits[banner.id].mobileFocal,{x:83,y:27})
 assert.deepEqual(bannersFor(mockData.banners,result.state,world).find(row=>row.id===banner.id)?.mobileFocal,{x:83,y:27})
 for(const x of [NaN,-1,101])assert.equal(administer(world,emptySocial(),ana,{kind:'save_banner',banner:{...banner,mobileFocal:{x,y:50}},create:false},`pass-d-${x}`).ok,false)
 assert.equal(administer(world,emptySocial(),lucia,{kind:'save_banner',banner,create:false},'pass-d-forbidden').ok,false)
})
