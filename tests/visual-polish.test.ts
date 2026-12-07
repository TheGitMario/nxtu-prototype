import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData, fictionalRoster } from '../src/mock/mockData.ts'
import { bannerArtwork, validBannerImage, bannerImage } from '../src/services/visualAssets.ts'
import { administer, bannersFor, emptySocial } from '../src/services/socialState.ts'

test('18 additional fictional profiles preserve existing personas and requested preferences',()=>{
 assert.equal(mockData.people.length,28);assert.equal(fictionalRoster.length,18)
 assert.equal(new Set(mockData.people.map(p=>p.uid)).size,28)
 for(const p of fictionalRoster){const uid=`demo-${p.key}`;const profile=mockData.profiles.find(p=>p.uid===uid)!
  assert.equal(mockData.people.find(p=>p.uid===uid)?.displayName,p.displayName)
  assert.deepEqual(profile.helpsWith,p.helpsWith);assert.equal(profile.house,p.house)
  assert.equal(mockData.seededPreferences[uid].buddyVolunteer,p.buddyVolunteer)
  assert.ok(mockData.groups.some(g=>g.memberUids.includes(uid)))
  assert.doesNotThrow(()=>new Intl.DateTimeFormat('en',{timeZone:profile.timeZone}).format())
 }
 assert.equal(mockData.people.find(p=>p.uid==='demo-diego')?.displayName,'Diego Ibarra')
 assert.equal(mockData.people.find(p=>p.uid==='demo-nadia')?.displayName,'Nadia Khan')
 for(const event of mockData.upNext){assert.equal(event.goingCount,event.attendeeUids!.length);if(event.groupId)assert.ok(event.attendeeUids!.every(uid=>mockData.groups.find(g=>g.id===event.groupId)!.memberUids.includes(uid)))}
 assert.ok(mockData.replies.filter(r=>r.entry&&r.id.startsWith('polish-')).length>=6)
})
test('banner artwork accepts bounded local raster previews and rejects active or remote media',()=>{
 for(const a of bannerArtwork)assert.ok(validBannerImage(a.value))
 assert.ok(validBannerImage('data:image/png;base64,YWJj'))
 for(const value of ['javascript:alert(1)','data:image/svg+xml;base64,YWJj','data:text/html;base64,YWJj','/etc/passwd','https://real.com/x.jpg','data:image/png;base64,!!!'])assert.equal(validBannerImage(value),false)
 assert.equal(bannerImage('https://art.example/picture.png'),bannerArtwork[1].value)
 const admin=mockData.people.find(p=>p.uid==='demo-ana')!,world={...mockData,posts:[...mockData.posts,...mockData.incomingPosts]}
 const result=administer(world,emptySocial(),admin,{kind:'save_banner',banner:{...mockData.banners[0],image:'data:image/png;base64,YWJj'},create:false},'preview')
 assert.ok(result.ok);assert.equal(bannersFor(mockData.banners,result.state)[0].image,'data:image/png;base64,YWJj')
 assert.equal(bannersFor(mockData.banners,emptySocial())[0].image,mockData.banners[0].image)
 const fourth=administer(world,emptySocial(),admin,{kind:'save_banner',banner:{...mockData.banners[0],id:'b4'},create:true},'four')
 assert.equal(fourth.ok,false);if(!fourth.ok)assert.equal(fourth.error.code,'limit_reached')
 assert.ok(validBannerImage('data:image/gif;base64,R0lGODlh'))
})
