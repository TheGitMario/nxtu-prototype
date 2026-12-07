import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { canReadGroup, canSeeEvent, changeGroup, createEvent, emptyCommunity, eventLinkVisible, eventLocal, isClosed, liveGroups, saveGroup } from '../src/services/community.ts'
import { attendanceCounts, isGoing, toggleAttendance } from '../src/services/attendance.ts'
import { canSeePost, createPost, createReply, emptySocial, recordReaction, visibleReplies, type SocialWorld } from '../src/services/socialState.ts'
import { visiblePosts, DEMO_NOW } from '../src/services/feedLogic.ts'
import { searchDemo } from '../src/services/search.ts'
import type { CalendarEvent, Group } from '../src/types.ts'
const people=mockData.people, person=(id:string)=>people.find(p=>p.uid===`demo-${id}`)!
const group=(id:string)=>structuredClone(mockData.groups.find(g=>g.id===`g-${id}`)!)
const world=(groups=mockData.groups):SocialWorld=>({...mockData,groups,posts:[...mockData.posts,...mockData.incomingPosts]})
const asGroup=(value:Group|string)=>{assert.equal(typeof value,'object',String(value));return value as Group}

test('joining and leaving updates Feed and composer access without mutating fictional fixtures',()=>{
 const before=structuredClone(mockData.groups), pixel=group('pixel'), viewer=person('priya')
 assert.equal(pixel.memberUids.includes(viewer.uid),false)
 const joined=asGroup(changeGroup(people,pixel,viewer.uid,'join'))
 assert.equal(joined.memberUids.length,pixel.memberUids.length+1)
 assert.strictEqual(changeGroup(people,joined,viewer.uid,'join'),joined)
 const w=world(mockData.groups.map(g=>g.id===joined.id?joined:g)), s=emptySocial()
 const result=createPost(w,s,{viewer,requestId:'group-post',groupId:joined.id,body:'A fictional club update.',photos:0,addOn:{kind:'none'},lock:null,putInBanner:false,scheduledFor:null})
 assert.equal(result.ok,true)
 if(result.ok){assert.ok(visiblePosts(result.state.posts,w.groups,viewer.uid).length); const left=asGroup(changeGroup(people,joined,viewer.uid,'leave'));assert.equal(visiblePosts(result.state.posts,[left],viewer.uid).length,0)}
 assert.deepEqual(mockData.groups,before)
})
test('invite-only groups reveal metadata but never posts, members or events to unauthorized viewers',()=>{
 const book=group('bookclub'), viewer=person('lucia'), post=mockData.posts.find(p=>p.groupId===book.id)!, w=world()
 assert.equal(canReadGroup(book,viewer),false);assert.equal(canSeePost(w,post,viewer.uid),false)
 assert.deepEqual(visibleReplies(w,emptySocial(),post,viewer),[])
 assert.equal(typeof changeGroup(people,book,viewer.uid,'join'),'string')
 assert.equal(searchDemo(mockData,w,emptySocial(),viewer.uid,'Night Shift',mockData.startingBalances[viewer.uid]).some(r=>r.kind==='Events'),false)
 const invited=asGroup(changeGroup(people,book,person('kwame').uid,'invite',viewer.uid)), joined=asGroup(changeGroup(people,invited,viewer.uid,'join'))
 assert.equal(canReadGroup(joined,viewer),true)
 assert.equal(canReadGroup(book,person('ana')),true)
 assert.equal(canReadGroup(group('football'),{...viewer,roles:['guest']}),false)
})
test('mute preserves membership, removes Feed posts, and clears unread only for the active persona',()=>{
 const g=asGroup(changeGroup(people,group('football'),person('lucia').uid,'join')), muted=asGroup(changeGroup(people,g,person('lucia').uid,'mute'))
 assert.equal(muted.memberUids.includes(person('lucia').uid),true)
 assert.equal(visiblePosts(mockData.posts,[muted],person('lucia').uid).some(p=>p.groupId===g.id),false)
 const read=asGroup(changeGroup(people,muted,person('lucia').uid,'read'));assert.equal(read.hasNewFor.includes(person('lucia').uid),false)
 assert.deepEqual(g.hasNewFor,['demo-lucia'])
 assert.equal(asGroup(changeGroup(people,muted,person('lucia').uid,'mute')).mutedUids?.length,0)
})
test('date and goal closure enforce read only in services, including replies and reactions',()=>{
 assert.equal(isClosed(group('coffee')),true)
 const g=asGroup(changeGroup(people,group('football'),person('lucia').uid,'join')), closed=asGroup(changeGroup(people,g,person('kwame').uid,'close')), w=world([closed]), post=mockData.posts.find(p=>p.groupId===g.id)!, s=emptySocial()
 assert.equal(createReply(w,s,{viewer:person('lucia'),requestId:'closed',postId:post.id,body:'Blocked',photos:0,quotedReplyId:null}).ok,false)
 assert.equal(createPost(w,s,{viewer:person('lucia'),requestId:'closed-post',groupId:g.id,body:'Blocked',photos:0,addOn:{kind:'none'},lock:null,putInBanner:false,scheduledFor:null}).ok,false)
 assert.strictEqual(recordReaction(w,s,person('lucia'),post.id,true),s)
 assert.equal(typeof changeGroup(people,closed,person('eugenia').uid,'join'),'string')
 assert.equal(isClosed(asGroup(changeGroup(people,group('claude'),person('priya').uid,'goal'))),true)
 assert.equal(typeof changeGroup(people,group('claude'),person('lucia').uid,'goal'),'string')
})
test('managers can invite and transfer leadership; admins alone remove groups',()=>{
 let g=asGroup(changeGroup(people,group('football'),person('lucia').uid,'join'));g=asGroup(changeGroup(people,g,person('kwame').uid,'manager',person('lucia').uid))
 assert.equal(g.managerUid,person('lucia').uid)
 g=asGroup(changeGroup(people,g,person('kwame').uid,'leave'));assert.equal(g.memberUids.includes(person('kwame').uid),false)
 assert.equal(typeof changeGroup(people,g,person('priya').uid,'remove'),'string')
 const removed=asGroup(changeGroup(people,g,person('ana').uid,'remove'))
 assert.equal(liveGroups([g],{...emptyCommunity(),groups:{[g.id]:removed}}).length,0)
})
test('create/edit group validates lifecycle and tags; spoofed roles cannot create events',()=>{
 const draft={name:'Fictional makers',about:'A fictional weekend club.',tags:['Drawing'],access:'open' as const,lifetime:'until_goal' as const,goal:'Make three sketches',endsAt:null,picture:''}
 const made=asGroup(saveGroup(people,person('lucia').uid,draft,'g-test'));assert.equal(made.managerUid,person('lucia').uid)
 assert.equal(typeof saveGroup(people,person('eugenia').uid,draft,made.id,made),'string')
 assert.equal(typeof saveGroup(people,person('lucia').uid,{...draft,tags:['a','b','c','d']},'g-bad'),'string')
 assert.equal(typeof saveGroup(people,'stranger',draft,'g-bad'),'string')
})
test('official events are admin only; group events require manager access and valid times/fictional links',()=>{
 const draft={title:'Fictional event',about:'No one is contacted.',startsAt:'2026-12-04T12:00:00Z',endsAt:'2026-12-04T13:00:00Z',kind:'official' as const,link:'https://calls.example/demo'}
 assert.equal(typeof createEvent(people,mockData.groups,person('lucia').uid,draft,'e-bad'),'string')
 assert.equal(typeof createEvent(people,mockData.groups,person('ana').uid,draft,'e-good'),'object')
 assert.equal(typeof createEvent(people,mockData.groups,person('kwame').uid,{...draft,kind:'group',groupId:'g-football'},'e-group'),'object')
 assert.equal(typeof createEvent(people,mockData.groups,person('priya').uid,{...draft,kind:'group',groupId:'g-football'},'e-bad'),'string')
 for(const bad of [{...draft,startsAt:'invalid'},{...draft,endsAt:draft.startsAt},{...draft,link:'https://real.com'}])assert.equal(typeof createEvent(people,mockData.groups,person('ana').uid,bad,'e-bad'),'string')
 const book=mockData.upNext.find(e=>e.groupId==='g-bookclub')!
 assert.equal(canSeeEvent(book,mockData.groups,person('lucia')),false);assert.equal(canSeeEvent(book,mockData.groups,person('ana')),true)
})
test('shared RSVP counts reconcile with the actual attendee list through joins, cancellation and reset',()=>{
 const event=mockData.upNext[0];let attendance=toggleAttendance(mockData.upNext,{},person('lucia').uid,event.id,true)
 attendance=toggleAttendance(mockData.upNext,attendance,person('ana').uid,event.id,false)
 assert.equal(attendanceCounts([event],attendance)[event.id],people.filter(p=>isGoing(event,attendance,p.uid)).length)
 assert.equal(isGoing(event,attendance,person('lucia').uid),true);assert.equal(isGoing(event,attendance,person('ana').uid),false)
 assert.equal(attendanceCounts([event],{})[event.id],event.attendeeUids?.length)
 assert.equal(attendance[person('lucia').uid][event.id].addedToCalendar,true)
})
test('event times honor IANA zones, date rollover, UTC and the ten-minute link boundary',()=>{
 const event:CalendarEvent={id:'clock',title:'Boundary',startsAt:new Date(DEMO_NOW+600000).toISOString(),endsAt:new Date(DEMO_NOW+3600000).toISOString(),kind:'official',goingCount:0}
 assert.equal(eventLinkVisible(event),true);assert.equal(eventLinkVisible(event,DEMO_NOW-1),false)
 assert.equal(eventLinkVisible(event,Date.parse(event.endsAt!)),false)
 assert.match(eventLocal('2026-12-04T01:00:00Z','America/Sao_Paulo'),/Dec 3/)
 assert.match(eventLocal('2026-12-04T01:00:00Z','UTC'),/Dec 4/)
})

test('Add to my calendar stays independent of joining and canceling an RSVP',()=>{
 const event=mockData.upNext[0], uid=person('lucia').uid
 let state={ [uid]:{ [event.id]:{going:false,addedToCalendar:true} } }
 assert.equal(isGoing(event,state,uid),false)
 const joined=toggleAttendance([event],state,uid,event.id,false)
 assert.equal(isGoing(event,joined,uid),true)
 assert.equal(joined[uid][event.id].addedToCalendar,true)
 const cancelled=toggleAttendance([event],joined,uid,event.id,false)
 assert.equal(isGoing(event,cancelled,uid),false)
 assert.equal(cancelled[uid][event.id].addedToCalendar,true)
 assert.equal(attendanceCounts([event],cancelled)[event.id],event.goingCount)
})
