import test from 'node:test'
import assert from 'node:assert/strict'
import {addLocalEmoji,removeLocalEmoji,BUILTIN_CUSTOM_EMOJI} from '../src/services/emojiLibrary.ts'
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jN9sAAAAASUVORK5CYII='
test('custom emoji removal rejects members, including built-ins and direct retries',()=>{
 const entries=addLocalEmoji([],false,{name:'member_art',image,official:true}).entries,removed:string[]=[]
 for(const name of [...BUILTIN_CUSTOM_EMOJI,'member_art']){
  const denied=removeLocalEmoji(entries,removed,false,name);assert.match(denied.error??'',/Only admins/);assert.equal(denied.removed,removed)
 }
 const done=removeLocalEmoji(entries,removed,true,'member_art')
 const deniedRetry=removeLocalEmoji(entries,done.removed,false,'member_art');assert.match(deniedRetry.error??'',/Only admins/);assert.equal(deniedRetry.removed,done.removed)
})
test('admins remove any known custom emoji without mutating artwork or duplicating tombstones',()=>{
 const entries=addLocalEmoji([],false,{name:'member_art',image,official:true}).entries,before=JSON.stringify(entries)
 let removed:string[]=[]
 for(const name of [...BUILTIN_CUSTOM_EMOJI,'member_art']){
  const result=removeLocalEmoji(entries,removed,true,name);assert.equal(result.error,undefined);assert.ok(result.removed.includes(name));assert.ok(!removed.includes(name));removed=result.removed
  assert.equal(removeLocalEmoji(entries,removed,true,name).removed,removed)
 }
 assert.equal(JSON.stringify(entries),before);assert.equal(entries[0].image,image)
 assert.equal(removeLocalEmoji(entries,removed,true,'unknown').removed,removed);assert.match(removeLocalEmoji(entries,removed,true,'unknown').error??'',/unavailable/)
 assert.ok(addLocalEmoji(entries,false,{name:'member_art',image,official:true}).error)
})
