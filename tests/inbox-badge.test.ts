import test from 'node:test'
import assert from 'node:assert/strict'
import {inboxAttentionCount} from '../src/services/inboxBadge.ts'
import type {InboxItem} from '../src/types.ts'
const row=(id:string,extra:Partial<InboxItem>):InboxItem=>({id,uid:'demo-lucia',kind:'reply',actorUids:[],text:'Fictional notification',publishedAt:'2026-12-03T12:00:00Z',needsAction:true,...extra})
test('attention badge groups replies by post and invitations by event without hiding rows',()=>{
 const rows=[row('n1',{postId:'p04'}),row('n2',{postId:'p04'}),row('e1',{kind:'event',eventId:'e1'}),row('e2',{kind:'event',eventId:'e2'})],before=JSON.stringify(rows)
 assert.equal(inboxAttentionCount(rows,[]),3)
 assert.equal(inboxAttentionCount(rows,['n1']),3)
 assert.equal(inboxAttentionCount(rows,['n1','n2']),2)
 assert.equal(inboxAttentionCount(rows,['n1','n2','e1','e2']),0)
 assert.equal(JSON.stringify(rows),before)
})
test('attention badge ignores resolved/passive rows and keeps event, post and standalone identities distinct',()=>{
 const rows=[row('resolved',{postId:'done',needsAction:false}),row('passive',{kind:'reactions',needsAction:false}),row('p',{postId:'same'}),row('e',{kind:'event',eventId:'same',postId:'same'}),row('standalone',{})]
 assert.equal(inboxAttentionCount(rows,[]),3)
 assert.equal(inboxAttentionCount(rows,['standalone','unrelated']),2)
 assert.equal(inboxAttentionCount([],[]),0)
})
