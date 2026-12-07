import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { administer, emptySocial, allPosts, takeChallenge, itemBalance, type AdminAction, type Outcome } from '../src/services/socialState.ts'
const source=mockData.posts.find(p=>p.challenge)!
const post={...source,id:'p-overlay-fixture',reward:undefined,groupId:null,challenge:{...source.challenge!,takenCount:0},replyCount:0}
const world={...mockData,posts:[...mockData.posts,...mockData.incomingPosts,post]}
const admin=mockData.people.find(p=>p.uid==='demo-ana')!, member=mockData.people.find(p=>p.uid==='demo-lucia')!
const action:AdminAction={kind:'add_reward',postId:post.id,reward:{itemTypeId:'xcoin',amountEach:20,maxPeople:1,frequency:'once'},milestone:null}
function must<T>(r:Outcome<T>){assert.ok(r.ok,r.ok?'':r.error.message);return r}
test('post reward action verifies real admin and intent-bound retries, preserving fixture',()=>{
 const initial=emptySocial();for(const viewer of [member,{...member,roles:['admin'] as typeof member.roles}])assert.equal(administer(world,initial,viewer,action,'r').ok,false)
 const first=must(administer(world,initial,admin,action,'r'));assert.ok(must(administer(world,first.state,admin,action,'r')).duplicate)
 assert.equal(administer(world,first.state,admin,{...action,reward:{...action.reward,amountEach:21}},'r').ok,false)
 assert.equal(administer(world,first.state,{...admin,roles:['member']},action,'r').ok,false)
 assert.equal(post.reward,undefined);assert.equal(allPosts(world,first.state).find(p=>p.id===post.id)?.reward?.amountEach,20)
 assert.equal(administer(world,first.state,admin,action,'another').ok,false)
})
test('post reward rejects invalid caps, items, goals and closed groups before any change',()=>{
 for(const reward of [{...action.reward,amountEach:0},{...action.reward,itemTypeId:'missing'},{...action.reward,maxPeople:0},{...action.reward,frequency:'max_amount' as const,maxAmount:1}])assert.equal(administer(world,emptySocial(),admin,{...action,reward},'bad').ok,false)
 assert.equal(administer(world,emptySocial(),admin,{...action,milestone:{target:0,action:'reward',itemTypeId:'xcoin'}},'goal').ok,false)
 const w={...world,posts:world.posts.map(p=>p.id===post.id?{...p,groupId:world.groups[0].id}:p),groups:world.groups.map((g,i)=>i===0?{...g,status:'closed' as const}:g)}
 assert.equal(administer(w,emptySocial(),admin,action,'closed').ok,false)
})
test('new post reward reaches the existing payout, ledger and recipient cap flow',()=>{
 let state=must(administer(world,emptySocial(),admin,action,'r')).state
 const before=itemBalance(world,state,member.uid,'xcoin')
 const input={uid:member.uid,roles:member.roles,postId:post.id,text:'A fictional desk with a screen and a carefully chosen plant.',photo:true,requestId:'entry'}
 const result=must(takeChallenge(world,state,input));state=result.state
 assert.equal(itemBalance(world,state,member.uid,'xcoin'),before+20);assert.equal(state.ledger.filter(e=>e.why==='reward').length,1)
 const retry=must(takeChallenge(world,state,input));assert.equal(retry.state.ledger.length,state.ledger.length)
})
