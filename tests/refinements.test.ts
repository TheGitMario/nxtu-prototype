import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { createEvent, eventAnnouncement } from '../src/services/community.ts'
import { allPosts, canSubmitChallenge, createPost, createReply, emptySocial, itemBalance, itemsFor, POST_CLOCK, rewardPeriod, scheduledFor, takeChallenge, visibleReplies, postSocial, type AddOn, type Outcome, type PostInput, type SocialWorld } from '../src/services/socialState.ts'
import type { RewardFrequency } from '../src/types.ts'
const world:SocialWorld={...mockData,posts:[...mockData.posts,...mockData.incomingPosts]}
const person=(id:string)=>mockData.people.find(p=>p.uid===`demo-${id}`)!
const ana=person('ana'),lucia=person('lucia'),rafa=person('rafa')
let seq=0
const id=()=>`refinement-${++seq}`
const must=<T>(r:Outcome<T>)=>{assert.ok(r.ok,r.ok?'':r.error.message);return r}
const input=(addOn:AddOn,over:Partial<PostInput>={}):PostInput=>({requestId:id(),viewer:ana,body:'A fictional community prompt.',photos:0,groupId:null,scheduledFor:null,lock:null,putInBanner:false,addOn,...over})
const challenge=(frequency:RewardFrequency='once',extra:Partial<Extract<AddOn,{kind:'challenge'}>>={}):Extract<AddOn,{kind:'challenge'}>=>({kind:'challenge',template:'Share two words.',minWords:2,maxWords:10,photoRequired:false,replies:'public',endsAt:null,reward:{itemTypeId:'arena_token',amountEach:2,maxPeople:null,frequency,maxAmount:5},...extra})
const take=(state:ReturnType<typeof emptySocial>,postId:string,uid=lucia.uid,now=POST_CLOCK,requestId=id())=>takeChallenge(world,state,{requestId,postId,uid,text:'Fictional demo entry',photo:false,now})
for(const frequency of ['daily','weekly','monthly'] as const)test(`${frequency} rewards reject repeated period entries and pay in the next UTC period`,()=>{
 const made=must(createPost(world,emptySocial(),input(challenge(frequency)))),post=made.state.posts[0]
 const first=must(take(made.state,post.id))
 assert.equal(first.data.reward?.amount,2)
 assert.equal(canSubmitChallenge(world,first.state,post,lucia.uid),false)
 assert.equal(take(first.state,post.id).ok,false)
 const later=frequency==='daily'?Date.parse('2026-12-04T00:00:00Z'):frequency==='weekly'?Date.parse('2026-12-07T00:00:00Z'):Date.parse('2027-01-01T00:00:00Z')
 const second=must(take(first.state,post.id,lucia.uid,later))
 assert.equal(second.data.reward?.amount,2)
 assert.equal(itemBalance(world,second.state,lucia.uid,'arena_token'),8)
 assert.equal(postSocial(world,second.state,post,lucia,[]).takenCount,1,'repeat entries are one participant')
})
test('UTC week/month buckets handle year boundaries',()=>{
 assert.equal(rewardPeriod('weekly',Date.parse('2027-01-03T23:59:00Z')),'2026-12-28')
 assert.equal(rewardPeriod('weekly',Date.parse('2027-01-04T00:00:00Z')),'2027-01-04')
 assert.equal(rewardPeriod('monthly',Date.parse('2027-01-01T00:00:00Z')),'2027-01')
})
test('Once blocks repeat submissions; Always pays each qualifying submission',()=>{
 for(const frequency of ['once','always'] as const){const made=must(createPost(world,emptySocial(),input(challenge(frequency)))),post=made.state.posts[0],first=must(take(made.state,post.id));const next=take(first.state,post.id);assert.equal(next.ok,frequency==='always');if(next.ok)assert.equal(next.data.reward?.amount,2)}
})
test('Max amount caps total item units, including a partial last payout, and retries never repay',()=>{
 const made=must(createPost(world,emptySocial(),input(challenge('max_amount')))),post=made.state.posts[0]
 let state=made.state
 for(const amount of [2,2,1,0]){const request=id(),r=must(take(state,post.id,lucia.uid,POST_CLOCK,request));assert.equal(r.data.reward?.amount,amount);const retry=must(take(r.state,post.id,lucia.uid,POST_CLOCK,request));assert.equal(retry.duplicate,true);assert.equal(retry.state,r.state);state=r.state}
 assert.equal(itemBalance(world,state,lucia.uid,'arena_token'),9)
 const key=id(),sent=must(take(state,post.id,lucia.uid,POST_CLOCK,key));assert.equal(take(sent.state,post.id,rafa.uid,POST_CLOCK,key).ok,false)
})
test('recipient limit counts distinct recipients while recurring recipients can earn again',()=>{
 const c=challenge('always');c.reward!.maxPeople=1
 const made=must(createPost(world,emptySocial(),input(c))),post=made.state.posts[0],first=must(take(made.state,post.id)),second=must(take(first.state,post.id)),other=must(take(second.state,post.id,rafa.uid))
 assert.equal(second.data.reward?.amount,2);assert.equal(other.data.reward?.amount,0)
})
test('community reward unlock pays earlier participants once when distinct submissions reach the goal',()=>{
 const made=must(createPost(world,emptySocial(),input(challenge('always',{milestone:{target:2,action:'reward',itemTypeId:'arena_token'}})))),post=made.state.posts[0]
 const first=must(take(made.state,post.id));assert.equal(first.data.reward?.amount,0)
 const repeat=must(take(first.state,post.id));assert.equal(repeat.state.unlockedMilestones.length,0)
 const unlock=must(take(repeat.state,post.id,rafa.uid));assert.deepEqual(unlock.state.unlockedMilestones,[post.id]);assert.equal(unlock.state.ledger.filter(e=>e.why==='reward').length,2)
 assert.equal(itemBalance(world,unlock.state,lucia.uid,'arena_token'),6)
 assert.equal(itemBalance(world,unlock.state,rafa.uid,'arena_token'),2)
 const subsequent=must(take(unlock.state,post.id));assert.equal(subsequent.data.reward?.amount,2);assert.equal(subsequent.state.unlockedMilestones.length,1)
})
test('community item unlock uses configurable registry and makes its top-bar availability live without granting balances',()=>{
 const seed=emptySocial();seed.itemTypes['demo-badge']={id:'demo-badge',name:'Fictional orbit badges',icon:'badge:ORB',showInTopBar:false}
 const made=must(createPost(world,seed,input(challenge('once',{reward:null,milestone:{target:1,action:'item',itemTypeId:'demo-badge'}})))),post=made.state.posts[0]
 const unlocked=must(take(made.state,post.id));assert.equal(itemsFor(world,unlocked.state).find(i=>i.id==='demo-badge')?.showInTopBar,true);assert.equal(itemBalance(world,unlocked.state,lucia.uid,'demo-badge'),0)
 assert.equal(itemsFor(world,emptySocial()).some(i=>i.id==='demo-badge'),false)
})
test('milestones and reward policies reject invalid values and non-admin creation',()=>{
 for(const c of [challenge('max_amount',{reward:{itemTypeId:'arena_token',amountEach:2,maxPeople:null,frequency:'max_amount',maxAmount:1}}),challenge('once',{milestone:{target:0,action:'item',itemTypeId:'arena_token'}}),challenge('once',{reward:null,milestone:{target:2,action:'reward',itemTypeId:'arena_token'}})])assert.equal(createPost(world,emptySocial(),input(c)).ok,false)
 assert.equal(createPost(world,emptySocial(),input(challenge('once',{reward:null,milestone:{target:2,action:'item',itemTypeId:'arena_token'}}),{viewer:lucia})).ok,false)
})
test('ended challenges reject submissions without changing the ledger',()=>{
 const c=challenge();c.endsAt=new Date(POST_CLOCK+60000).toISOString();const made=must(createPost(world,emptySocial(),input(c)));assert.equal(take(made.state,made.data.ref,lucia.uid,POST_CLOCK+60000).ok,false);assert.equal(made.state.ledger.length,0)
})
test('comments on private entries retain entry access and cannot quote hidden submissions',()=>{
 const made=must(createPost(world,emptySocial(),input(challenge('once',{replies:'private'})))),post=made.state.posts[0],entry=must(take(made.state,post.id))
 const comment=must(createReply(world,entry.state,{requestId:id(),postId:post.id,viewer:ana,body:'Fictional private feedback.',photos:0,quotedReplyId:entry.data.ref}))
 assert.equal(visibleReplies(world,comment.state,post,lucia).length,2)
 assert.equal(visibleReplies(world,comment.state,post,rafa).length,0)
 assert.equal(createReply(world,comment.state,{requestId:id(),postId:post.id,viewer:rafa,body:'Hidden?',photos:0,quotedReplyId:entry.data.ref}).ok,false)
})
test('Prompt preserves poll behavior and validates simulated trivia answers, including scheduled posts',()=>{
 const made=must(createPost(world,emptySocial(),input({kind:'poll',options:['Violet','Green'],endsAt:'2026-12-08T14:00:00Z',promptType:'trivia',correctIndex:1},{scheduledFor:'2026-12-04T14:00:00Z'})))
 assert.equal(scheduledFor(made.state,ana.uid)[0].post.poll?.correctIndex,1);assert.equal(scheduledFor(made.state,lucia.uid).length,0);assert.equal(allPosts(world,made.state).some(p=>p.id===made.data.ref),false)
 assert.equal(createPost(world,emptySocial(),input({kind:'poll',options:['A','B'],endsAt:'2026-12-08T14:00:00Z',promptType:'trivia',correctIndex:3})).ok,false)
})
test('event announcement targets validate group privacy, membership, and closed groups',()=>{
 const draft={title:'Fictional event',about:'A made-up gathering.',startsAt:'2026-12-07T14:00:00Z',endsAt:'2026-12-07T15:00:00Z',kind:'official' as const,groupId:null,link:'https://event.example/meet'}
 const event=createEvent(mockData.people,mockData.groups,ana.uid,draft,id());assert.notEqual(typeof event,'string');if(typeof event==='string')return
 assert.equal(eventAnnouncement(mockData.people,mockData.groups,ana.uid,event,''),null)
 assert.ok(eventAnnouncement(mockData.people,mockData.groups,ana.uid,event,'missing'))
 const group=mockData.groups.find(g=>g.managerUid==='demo-kwame')!
 const groupEvent={...event,kind:'group' as const,groupId:group.id}
 assert.ok(eventAnnouncement(mockData.people,mockData.groups,person('kwame').uid,groupEvent,''))
 assert.equal(eventAnnouncement(mockData.people,mockData.groups,person('kwame').uid,groupEvent,group.id),null)
})
