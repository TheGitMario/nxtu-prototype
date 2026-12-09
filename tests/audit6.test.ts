import test from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { balanceFor, createReply, emptySocial, inboxFor, markInboxDone, type SocialWorld } from '../src/services/socialState.ts'
const world:SocialWorld={...mockData,posts:[...mockData.posts,...mockData.incomingPosts]}
const viewer=mockData.people.find(p=>p.uid==='demo-lucia')!
test('populated Member Inbox examples point to actual fictional replies and preserve the starting economy',()=>{
 const state=emptySocial(),rows=inboxFor(world,state,viewer)
 for(const id of ['in-audit6-nadia','in-audit6-teo']){const row=rows.find(r=>r.id===id)!;assert.ok(row);const reply=mockData.replies.find(r=>r.id===row.replyId)!;assert.equal(reply.postId,row.postId);assert.equal(reply.authorUid,row.actorUids[0]);assert.equal(reply.quotedReplyId,'r11')}
 assert.equal(rows.find(r=>r.id==='in-audit6-nadia')!.needsAction,true)
 assert.equal(rows.find(r=>r.id==='in-audit6-teo')!.needsAction,false)
 assert.equal(rows.find(r=>r.id==='in-audit6-reward')!.delta,20)
 assert.equal(balanceFor(world,state,viewer.uid).xcoin,1550);assert.equal(state.ledger.length,0)
 assert.equal(mockData.people.length,28);assert.equal(mockData.profiles.find(p=>p.uid===viewer.uid)!.house,'Tachyon')
})
test('replying to the populated Nadia row retains its quote target and moves only that notification to done',()=>{
 const state=emptySocial(),row=inboxFor(world,state,viewer).find(r=>r.id==='in-audit6-nadia')!
 const result=createReply(world,state,{viewer,requestId:'audit6-reply',postId:row.postId!,quotedReplyId:row.replyId!,body:'Thanks for the snack recommendation.',photos:0})
 assert.ok(result.ok)
 if(result.ok){const next=markInboxDone(result.state,viewer.uid,[row.id]);assert.equal(inboxFor(world,next,viewer).find(r=>r.id===row.id)!.needsAction,false);assert.ok(inboxFor(world,next,viewer).some(r=>r.id==='in-reply-lucia'&&r.needsAction));assert.equal(next.replies[0].quotedReplyId,row.replyId)}
})
