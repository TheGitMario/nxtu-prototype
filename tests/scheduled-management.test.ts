import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mockData} from '../src/mock/mockData.ts'
import {createPost, emptySocial, postContentInput, saveUnpublished, scheduledToDraft, draftsFor, scheduledFor, reschedulePost, cancelScheduled, publishScheduled, type PostInput, type Outcome, type SocialWorld} from '../src/services/socialState.ts'
import {galleryArtwork} from '../src/services/visualAssets.ts'
const world:SocialWorld={...mockData,posts:[...mockData.posts,...mockData.incomingPosts]}
const lucia=mockData.people.find(p=>p.uid==='demo-lucia')!,ana=mockData.people.find(p=>p.uid==='demo-ana')!
const input=(patch:Partial<PostInput>={}):PostInput=>({viewer:lucia,requestId:'manage',groupId:null,body:'Original @{demo-nadia}',photos:1,photoUrls:[galleryArtwork[0]],addOn:{kind:'none'},lock:null,putInBanner:false,scheduledFor:'2026-12-06T12:00:00Z',...patch})
const must=<T>(result:Outcome<T>)=>{assert.ok(result.ok,result.ok?'':result.error.message);return result}

test('scheduled edits retain identity, audience and attachments while changing content without publishing or paying',()=>{
 const original=must(createPost(world,emptySocial(),input({groupId:'g-claude'})))
 const post=original.state.scheduled[0].post
 const edited=must(saveUnpublished(world,original.state,lucia,post.id,{...postContentInput(post),body:'Edited @{demo-nadia}',scheduledFor:'2026-12-07T12:00:00Z'}))
 assert.equal(edited.state.scheduled.length,1);assert.equal(edited.state.scheduled[0].post.id,post.id)
 assert.equal(edited.state.scheduled[0].post.body,'Edited @{demo-nadia}');assert.equal(edited.state.scheduled[0].post.groupId,'g-claude');assert.deepEqual(edited.state.scheduled[0].post.photoUrls,post.photoUrls)
 for(const key of ['posts','ledger','counters','coinDelta','itemDelta','receipts','seq'] as const)assert.deepEqual(edited.state[key],original.state[key])
 assert.equal(original.state.scheduled[0].post.body,'Original @{demo-nadia}')
})

test('scheduled challenge and trivia round-trip their full configuration, lock and photos',()=>{
 const addons:PostInput['addOn'][]=[{kind:'challenge',template:'My next step:',photoRequired:true,minWords:4,maxWords:50,replies:'private',endsAt:'2026-12-09T12:00:00Z',reward:{itemTypeId:'xcoin',amountEach:15,maxPeople:9,frequency:'max_amount',maxAmount:90},milestone:{target:5,action:'reward',itemTypeId:'xcoin'}},{kind:'poll',promptType:'trivia',correctIndex:1,options:['One','Two','Three'],endsAt:'2026-12-09T12:00:00Z'}]
 for(const addOn of addons){const original=must(createPost(world,emptySocial(),input({viewer:ana,addOn})));const post=original.state.scheduled[0].post
  const payload={...postContentInput(post),scheduledFor:original.state.scheduled[0].scheduledFor}
  const edited=must(saveUnpublished(world,original.state,ana,post.id,payload));assert.deepEqual(postContentInput(edited.state.scheduled[0].post),postContentInput(post));assert.equal(edited.state.ledger.length,0)
 }
 const original=must(createPost(world,emptySocial(),input({viewer:ana,lock:{itemTypeId:'candy_cane',amount:3}})))
 assert.deepEqual(postContentInput(original.state.scheduled[0].post).lock,{itemTypeId:'candy_cane',amount:3})
})

test('all unpublished mutations are author-only and edits retain validation and group permission guards',()=>{
 const made=must(createPost(world,emptySocial(),input())),post=made.state.scheduled[0].post,payload={...postContentInput(post),scheduledFor:'2026-12-07T12:00:00Z'}
 assert.equal(saveUnpublished(world,made.state,ana,post.id,payload).ok,false)
 for(const action of [scheduledToDraft,cancelScheduled])assert.equal(action(made.state,{uid:ana.uid,postId:post.id}).ok,false)
 assert.equal(reschedulePost(made.state,{uid:ana.uid,postId:post.id,scheduledFor:payload.scheduledFor}).ok,false)
 assert.equal(publishScheduled(made.state,{uid:ana.uid,postId:post.id,requestId:'other'}).ok,false)
 for(const patch of [{body:''},{body:'x'.repeat(4001)},{scheduledFor:null},{scheduledFor:'2026-01-01'},{groupId:'g-bookclub'},{lock:{itemTypeId:'xcoin',amount:1}}])assert.equal(saveUnpublished(world,made.state,lucia,post.id,{...payload,photos:0,photoUrls:[],...patch}).ok,false)
})

test('cancel schedule preserves a private unscheduled draft, editable and resumable without loss or duplicate publishing',()=>{
 const made=must(createPost(world,emptySocial(),input())),post=made.state.scheduled[0].post
 const cancelled=must(scheduledToDraft(made.state,{uid:lucia.uid,postId:post.id}))
 assert.equal(scheduledFor(cancelled.state,lucia.uid).length,0);assert.equal(draftsFor(cancelled.state,ana.uid).length,0)
 const draft=draftsFor(cancelled.state,lucia.uid)[0];assert.equal(draft.publishedAt,'');assert.deepEqual(postContentInput(draft),postContentInput(post));assert.equal(cancelled.state.posts.length,0)
 const saved=must(saveUnpublished(world,cancelled.state,lucia,post.id,{...postContentInput(draft),body:'Saved revision',scheduledFor:null},true))
 assert.equal(saved.state.drafts[0].body,'Saved revision');assert.equal(saved.state.drafts[0].publishedAt,'');assert.equal(saved.state.posts.length,0)
 const resumed=must(createPost(world,saved.state,{...postContentInput(saved.state.drafts[0]),viewer:lucia,requestId:'resume',scheduledFor:'2026-12-08T12:00:00Z'}))
 assert.equal(resumed.state.scheduled[0].post.body,'Saved revision');assert.deepEqual(resumed.state.scheduled[0].post.photoUrls,post.photoUrls)
 assert.equal(publishScheduled(cancelled.state,{uid:lucia.uid,postId:post.id,requestId:'gone'}).ok,false)
 assert.deepEqual(cancelled.state.ledger,made.state.ledger);assert.deepEqual(cancelled.state.counters,made.state.counters)
})

test('delete removes only the chosen scheduled message; post now publishes once at the top',()=>{
 const first=must(createPost(world,emptySocial(),input())),second=must(createPost(world,first.state,input({requestId:'second',body:'Keep me'})))
 const post=first.state.scheduled[0].post,deleted=must(cancelScheduled(second.state,{uid:lucia.uid,postId:post.id}))
 assert.deepEqual(deleted.state.scheduled.map(p=>p.post.body),['Keep me']);assert.equal(deleted.state.drafts.length,0)
 const now=must(publishScheduled(second.state,{uid:lucia.uid,postId:post.id,requestId:'now'})),repeat=must(publishScheduled(now.state,{uid:lucia.uid,postId:post.id,requestId:'now'}))
 assert.equal(repeat.state,now.state);assert.equal(now.state.posts.length,1);assert.deepEqual(now.state.posts[0].photoUrls,post.photoUrls);assert.equal(now.state.scheduled.length,1)
 assert.equal([...world.posts,...now.state.posts].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt))[0].id,post.id)
})

test('a saved draft can retain a Thank recipient and coins without sending or moving balances',()=>{
 const made=must(createPost(world,emptySocial(),input())),post=made.state.scheduled[0].post
 const draft=must(scheduledToDraft(made.state,{uid:lucia.uid,postId:post.id}))
 const saved=must(saveUnpublished(world,draft.state,lucia,post.id,{...postContentInput(post),body:'Thank you, Nadia.',addOn:{kind:'thanks',toUid:'demo-nadia',coins:20},scheduledFor:null},true))
 const content=postContentInput(saved.state.drafts[0]);assert.deepEqual(content.addOn,{kind:'thanks',toUid:'demo-nadia',coins:20})
 for(const key of ['posts','coinDelta','ledger','counters'] as const)assert.deepEqual(saved.state[key],made.state[key])
 const sent=must(createPost(world,saved.state,{...content,viewer:lucia,requestId:'send-thanks-draft',scheduledFor:null}));assert.equal(sent.state.posts[0].type,'thanks');assert.equal(sent.state.ledger.length,2);assert.equal(sent.state.coinDelta[lucia.uid],-20)
 assert.equal(createPost(world,saved.state,{...content,viewer:lucia,requestId:'scheduled-thanks',scheduledFor:'2026-12-08T12:00:00Z'}).ok,false,'retain the existing send-now policy for Thanks')
})
