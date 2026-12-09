import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData, spaceMaker } from '../src/mock/mockData.ts'
import { administer, emptySocial, itemsFor, itemBalance, balanceFor, bannersFor, directorySpaces, submissionsFor, testItemBalance, ledgerFor, createPost, giveSpaceItem, submitSpace, type AdminAction, type Outcome, type SocialWorld } from '../src/services/socialState.ts'
const world: SocialWorld = {...mockData,people:[...mockData.people,spaceMaker],posts:[...mockData.posts,...mockData.incomingPosts]}
const admin=mockData.people.find(p=>p.uid==='demo-ana')!, member=mockData.people[0]
const item={id:'orbit_badge',name:'Orbit badges',icon:'emoji:🪐',showInTopBar:true}
function must<T>(r:Outcome<T>){assert.ok(r.ok,r.ok?'':r.error.message);return r}
function err<T>(r:Outcome<T>){assert.ok(!r.ok);return r.error.code}
const run=(a:AdminAction,s=emptySocial(),key='a')=>administer(world,s,admin,a,key)
const add={kind:'save_item' as const,item,create:true}

test('all Admin tools check active and actual account roles, even on retries',()=>{
 const actions:AdminAction[]=[add,{kind:'adjust',uid:member.uid,itemId:'xcoin',delta:5,reason:'Demo'}, {kind:'reorder',ids:mockData.banners.map(b=>b.id)}, {kind:'remove_banner',id:'b1'},{kind:'save_banner',banner:mockData.banners[0],create:false},{kind:'review',id:'submission-seed-1',decision:'approved',reason:'Fictional review'}]
 for(const action of actions){for(const person of mockData.people.filter(p=>p!==admin))assert.equal(err(administer(world,emptySocial(),person,action,'x')),'forbidden');assert.equal(err(administer(world,emptySocial(),{...member,roles:['admin']},action,'x')),'forbidden');assert.equal(err(administer(world,emptySocial(),{...admin,roles:['member']},action,'x')),'forbidden')}
 const s=must(run(add)).state;assert.equal(err(administer({...world,people:world.people!.map(p=>({...p,roles:['member']}))},s,admin,add,'a')),'forbidden')
})
test('configurable items create, edit, hide X-Coins, preserve IDs, balances and registry without mutating fixture',()=>{
 let s=must(run(add)).state;assert.equal(itemsFor(world,s).length,4);assert.equal(balanceFor(world,s,member.uid)[item.id],0)
 s=must(run({kind:'save_item',item:{...item,name:'Orbit stars',icon:'badge:XP',showInTopBar:false},create:false},s,'edit')).state
 assert.equal(itemsFor(world,s).find(i=>i.id===item.id)?.name,'Orbit stars')
 s=must(run({kind:'save_item',item:{...mockData.itemTypes[0],showInTopBar:false},create:false},s,'hide')).state
 assert.equal(itemsFor(world,s).find(i=>i.id==='xcoin')?.showInTopBar,false);assert.equal(mockData.itemTypes[0].showInTopBar,true)
 assert.equal(err(run(add,s,'duplicate')),'validation_failed')
 for(const icon of ['','image:javascript:alert(1)','image:https://real.com/a.png','badge:TOOLONG'])assert.equal(err(run({...add,item:{...item,icon}},emptySocial(),'icon-'+icon)),'validation_failed')
 for(const icon of ['preset:coin','emoji:🍬','badge:KMF','image:https://art.example/icon.png'])assert.ok(run({...add,item:{...item,icon}},emptySocial(),'icon-'+icon).ok)
 assert.equal(err(run({...add,item:{...item,id:'constructor'}})),'validation_failed')
})
test('adjustments are atomic, any-item, private, signed and have reason, actor, balance after and audit',()=>{
 let s=must(run(add)).state
 s=must(run({kind:'adjust',uid:member.uid,itemId:item.id,delta:8,reason:'Demo grant'},s,'grant')).state
 assert.equal(itemBalance(world,s,member.uid,item.id),8);assert.equal(s.ledger[0].balanceAfter,8);assert.equal(s.ledger[0].otherUid,admin.uid);assert.equal(s.ledger[0].reason,'Demo grant');assert.equal(s.audit.length,2)
 s=must(run({kind:'adjust',uid:member.uid,itemId:item.id,delta:-8,reason:'Demo correction'},s,'deduct')).state
 assert.equal(itemBalance(world,s,member.uid,item.id),0);assert.equal(s.ledger.length,2)
 assert.equal(err(run({kind:'adjust',uid:member.uid,itemId:item.id,delta:-1,reason:'Demo'},s,'over')),'insufficient_balance');assert.equal(s.ledger.length,2)
 assert.equal(ledgerFor(s,admin,member.uid).length,2);assert.equal(ledgerFor(s,member,member.uid).length,2)
 for(const delta of [0,.5,NaN,Infinity,1000001])assert.equal(err(run({kind:'adjust',uid:member.uid,itemId:'xcoin',delta,reason:'Demo'},s,String(delta))),'validation_failed')
})
test('Admin request keys are actor/intent-bound and replay exactly once',()=>{
 const action:AdminAction={kind:'adjust',uid:member.uid,itemId:'xcoin',delta:50,reason:'Demo grant'}
 const first=must(run(action));const retry=must(run(action,first.state));assert.equal(retry.state.ledger.length,1);assert.ok(retry.duplicate)
 assert.equal(err(run({...action,delta:51},first.state)),'request_key_reused');assert.equal(itemBalance(world,first.state,member.uid,'xcoin'),1600)
})
test('dev tester changes active balances for every configurable item and stays consistent with ledger and spending',()=>{
 let s=must(run(add)).state
 for(const id of ['xcoin','candy_cane','arena_token',item.id]){s=must(testItemBalance(world,s,member.uid,id,12)).state;assert.equal(balanceFor(world,s,member.uid)[id],12)}
 assert.equal(s.ledger.length,4);assert.equal(err(testItemBalance(world,s,member.uid,item.id,-1)),'validation_failed')
 assert.equal(itemBalance(world,s,'demo-priya',item.id),0);assert.equal(itemBalance(world,emptySocial(),member.uid,'xcoin'),1550)
})
test('new item flows into rewards, locks and reviewed Space grants without an ID whitelist',()=>{
 let s=must(run(add)).state
 const base={viewer:admin,requestId:'post',groupId:null,body:'Fictional reward challenge',photos:0,lock:null,putInBanner:false,scheduledFor:null}
 const result=createPost(world,s,{...base,addOn:{kind:'challenge',template:'Share a fictional idea.',photoRequired:false,minWords:0,maxWords:null,replies:'public',endsAt:null,reward:{itemTypeId:item.id,amountEach:2,maxPeople:null}}});s=must(result).state
 assert.ok(createPost(world,s,{...base,requestId:'lock',addOn:{kind:'none'},lock:{itemTypeId:item.id,amount:3}}).ok)
 const w={...world,spaces:world.spaces!.map(sp=>({...sp,givePerPersonMax:5}))}
 s=must(giveSpaceItem(w,s,{viewer:member,spaceId:'vault',item:item.id,amount:2,requestId:'give'})).state;assert.equal(itemBalance(w,s,member.uid,item.id),2)
})
test('banner edit/reorder/removal is shared, capped at 3 and records editor',()=>{
 let s=must(run({kind:'save_banner',banner:{...mockData.banners[0],title:'A fictional edited hero'},create:false})).state
 assert.equal(bannersFor(mockData.banners,s)[0].title,'A fictional edited hero');assert.equal(bannersFor(mockData.banners,s)[0].lastEditedByUid,admin.uid)
 s=must(run({kind:'reorder',ids:['b3','b1','b2']},s,'order')).state;assert.deepEqual(bannersFor(mockData.banners,s).map(b=>b.id),['b3','b1','b2'])
 assert.equal(bannersFor(mockData.banners,s).length,3)
 assert.equal(err(run({kind:'save_banner',banner:{...mockData.banners[0],id:'b6'},create:true},s,'full')),'limit_reached')
 s=must(run({kind:'remove_banner',id:'b1'},s,'remove')).state;assert.equal(bannersFor(mockData.banners,s).length,2)
 s=must(run({kind:'save_banner',banner:{...mockData.banners[0],id:'b6'},create:true},s,'new')).state;assert.equal(bannersFor(mockData.banners,s).length,3)
 assert.equal(err(run({kind:'reorder',ids:['b4','b4','b2']},s,'badorder')),'validation_failed')
})
test('banner destinations, images and date ranges are validated; timed banners use demo clock',()=>{
 for(const patch of [{target:{kind:'link' as const,value:'https://real.com'}},{target:{kind:'post' as const,value:'missing'}},{image:'https://real.com/a.png'},{endsAt:'invalid'},{startsAt:'2026-12-05T12:00:00Z',endsAt:'2026-12-04T12:00:00Z'}])assert.equal(err(run({kind:'save_banner',banner:{...mockData.banners[0],...patch},create:false})),'validation_failed')
 const s=must(run({kind:'save_banner',banner:{...mockData.banners[0],startsAt:'2026-12-04T12:00:00Z'},create:false})).state;assert.equal(bannersFor(mockData.banners,s).length,2)
})
test('Space approval/rejection resolves once and changes live directory without running apps or granting data',()=>{
 let s=emptySocial();assert.equal(submissionsFor(world,s).length,2)
 s=must(run({kind:'review',id:'submission-seed-1',decision:'approved',reason:'Simulated engineer review'},s,'approve')).state
 const row=directorySpaces(world,s).find(s=>s.name==='Orbit Arcade')!;assert.ok(row);assert.equal(row.available,false);assert.equal(row.reviewed,false);assert.equal(row.permissions.items,false)
 s=must(run({kind:'review',id:'submission-seed-2',decision:'rejected',reason:'Demo changes needed'},s,'reject')).state
 assert.ok(!directorySpaces(world,s).some(s=>s.name==='Campfire Stories'));assert.equal(err(run({kind:'review',id:'submission-seed-1',decision:'rejected',reason:'Again'},s,'again')),'closed')
 assert.equal(directorySpaces(world,emptySocial()).length,mockData.spaces.length)
})
test('Hub Add a space submissions appear in Admin review and approved directory live',()=>{
 const maker=spaceMaker
 let s=must(submitSpace(world,emptySocial(),maker,{...mockData.spaceSubmissions[0],name:'Fictional live Space'},'submit')).state
 const id=s.submissions[0].id;s=must(run({kind:'review',id,decision:'approved',reason:'Demo code review complete'},s,'review')).state
 assert.ok(directorySpaces(world,s).some(s=>s.name==='Fictional live Space'))
})
