import {test} from 'node:test'
import assert from 'node:assert/strict'
import {addLocalEmoji} from '../src/services/emojiLibrary.ts'
import {createPost,emptySocial,type PostInput,type SocialWorld} from '../src/services/socialState.ts'
import {mockData} from '../src/mock/mockData.ts'
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jN9sAAAAASUVORK5CYII='
test('any member can add X-Team emoji directly under the updated contribution rule',()=>{
 for(const isAdmin of [false,true]){
  const saved=addLocalEmoji([],isAdmin,{name:'official',image,official:true});assert.equal(saved.error,undefined);assert.equal(saved.entries[0].official,true)
 }
})
test('any member can add standard emoji; duplicate, reserved and unsafe artwork are rejected',()=>{
 const saved=addLocalEmoji([],false,{name:'community',image,official:false});assert.equal(saved.entries.length,1)
 for(const input of [{name:'community',image,official:false},{name:'xcoin',image,official:false},{name:'unsafe',image:'data:image/svg+xml;base64,PHN2Zz4=',official:false},{name:'remote',image:'https://example.com/emoji.png',official:false}]){const rejected=addLocalEmoji(saved.entries,true,input);assert.ok(rejected.error);assert.equal(rejected.entries,saved.entries)}
})
const world:SocialWorld={people:mockData.people,itemTypes:mockData.itemTypes,posts:mockData.posts,groups:mockData.groups,replies:mockData.replies,thanksJoins:mockData.thanksJoins,startingBalances:mockData.startingBalances}
const input:PostInput={requestId:'capture',viewer:mockData.people.find(p=>p.uid==='demo-lucia')!,groupId:null,body:'',photos:1,photoUrls:[image],addOn:{kind:'none'},lock:null,putInBanner:false,scheduledFor:null}
test('camera photo-only posts preserve their local attachment after publishing',()=>{
 const made=createPost(world,emptySocial(),input);assert.ok(made.ok);assert.deepEqual(made.state.posts[0].photoUrls,[image]);assert.equal(made.state.posts[0].photos,1);assert.notEqual(made.state.posts[0].photoUrls,input.photoUrls)
})
test('camera attachments reject remote/active media, mismatched counts and oversized raster data',()=>{
 for(const photoUrls of [['https://example.com/photo.jpg'],['data:image/svg+xml;base64,PHN2Zz4='],[],['data:image/png;base64,'+'A'.repeat(7*1024*1024)]]){const made=createPost(world,emptySocial(),{...input,photoUrls});assert.ok(!made.ok);assert.equal(made.error.code,'validation_failed')}
})
