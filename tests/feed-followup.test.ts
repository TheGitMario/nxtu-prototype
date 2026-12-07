import test from 'node:test'
import assert from 'node:assert/strict'
import {mockData} from '../src/mock/mockData.ts'
import {applyFilter,visiblePosts} from '../src/services/feedLogic.ts'
import {emptySocial,postSocial} from '../src/services/socialState.ts'
const world={...mockData,posts:[...mockData.posts,...mockData.incomingPosts]}
const viewer=mockData.people.find(p=>p.uid==='demo-lucia')!
test('Polls and retained Prompts alias include Trivia without bypassing feed privacy or hidden posts',()=>{
 const poll=mockData.posts.find(p=>p.type==='poll')!
 const trivia={...poll,id:'followup-trivia',poll:{...poll.poll!,promptType:'trivia' as const,correctIndex:0}}
 const hidden={...trivia,id:'followup-hidden'}
 const privatePoll={...trivia,id:'followup-private',groupId:'g-bookclub'}
 const visible=visiblePosts([...mockData.posts,trivia,hidden,privatePoll],mockData.groups,viewer.uid,[hidden.id])
 const polls=applyFilter(visible,'Polls')
 assert.deepEqual(polls,applyFilter(visible,'Prompts'))
 assert.ok(polls.some(p=>p.id===trivia.id))
 assert.equal(polls.some(p=>p.id===hidden.id||p.id===privatePoll.id),false)
})
test('historical closed-challenge faces use known unique fictional people and respect group access',()=>{
 const closed=mockData.posts.find(p=>p.auto?.kind==='challenge_closed')!
 const before=JSON.stringify(mockData),state=emptySocial()
 assert.deepEqual(postSocial(world,state,closed,viewer,[]).participantUids,['demo-nadia','demo-rafa','demo-teo','demo-kwame','demo-ana'])
 const edited={...closed,auto:{...closed.auto!,participantUids:['demo-nadia','unknown','demo-nadia','demo-rafa']}}
 assert.deepEqual(postSocial(world,state,edited,viewer,[]).participantUids,['demo-nadia','demo-rafa'])
 assert.deepEqual(postSocial(world,state,{...edited,groupId:'g-bookclub'},viewer,[]).participantUids,[])
 assert.equal(state.ledger.length,0);assert.deepEqual(state.counters,{})
 assert.equal(JSON.stringify(mockData),before)
})
