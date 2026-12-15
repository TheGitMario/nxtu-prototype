import test from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { canReadPost, createPost, createReply, emptySocial, inboxFor, administer, bannerInventory, bannersFor, saveShipping, saveSantaShipping } from '../src/services/socialState.ts'
import { castPollVote, DEMO_NOW, pollPercentages, sharedReactionCounts } from '../src/services/feedLogic.ts'
import { shippingDraft, validateShipping } from '../src/services/shippingDetails.ts'

const world = mockData
const lucia = world.people.find(person => person.uid === 'demo-lucia')!
const ana = world.people.find(person => person.uid === 'demo-ana')!
const lock = { itemTypeId:'candy_cane', amount:3 }
const privateGroup = world.groups.find(group => group.access === 'invite_only' && !group.memberUids.includes(lucia.uid))!
const input = {requestId:'compose', viewer:ana, body:'New activity @{demo-lucia}', photos:0, addOn:{kind:'none' as const}, scheduledFor:null}

test('thread access, quick replies, group activity and mentions follow membership and the live item balance', () => {
  const post = {...world.posts[0], id:'restricted', authorUid:ana.uid, groupId:privateGroup.id, lock, body:input.body}
  const state = {...emptySocial(), posts:[post]}
  const joined = {...world, groups:world.groups.map(g => g.id === privateGroup.id ? {...g, memberUids:[...g.memberUids,lucia.uid]} : g)}
  const unlocked = {...state, itemDelta:{[lucia.uid]:{candy_cane:1}}}
  for (const [data, session, allowed] of [[world,state,false], [world,unlocked,false], [joined,state,false], [joined,unlocked,true]] as const) {
    assert.equal(canReadPost(data,session,post,lucia.uid), allowed)
    const rows = inboxFor(data,session,lucia).filter(row => row.postId === post.id)
    assert.equal(rows.some(row => row.kind === 'group_post'), allowed)
    assert.equal(rows.some(row => row.kind === 'mention'), allowed)
    assert.equal(createReply(data,session,{requestId:'reply',viewer:lucia,postId:post.id,body:'Hello',photos:0,quotedReplyId:null}).ok, allowed)
  }
})

test('private group promotions fail before publication and previous banner records are rechecked for Feed', () => {
  const state = emptySocial()
  // December: a locked Feed post can go in the banner (a locked challenge is worth promoting); a private group post still can't.
  assert.equal(createPost(world,state,{...input,groupId:null,lock,putInBanner:true}).ok,true)
  assert.equal(createPost(world,state,{...input,groupId:privateGroup.id,lock:null,putInBanner:true}).ok,false)
  const privateEvent = world.upNext.find(e => e.groupId === privateGroup.id) ?? {...world.upNext[0], kind:'group' as const, groupId:privateGroup.id}
  const post = {...world.posts[0], id:'gated',groupId:privateGroup.id}
  const data = {...world, posts:[post], upNext:[privateEvent]}
  for (const target of [{kind:'event' as const,value:privateEvent.id},{kind:'post' as const,value:post.id}]) {
    const banner = {...world.banners[0],target}
    assert.equal(administer(data,state,ana,{kind:'save_banner',create:false,banner},'edit').ok,false)
    assert.deepEqual(bannersFor([banner],state,data),[])
  }
})

test('a private event notification follows current access, even for a directly invited person', () => {
  const event = {...world.upNext[0], kind:'group' as const, groupId:privateGroup.id, invitedUids:[lucia.uid]}
  const row = {id:'private-event', uid:lucia.uid, kind:'event' as const, eventId:event.id, actorUids:[],
    text:'Private title · private description', publishedAt:new Date(DEMO_NOW).toISOString(), needsAction:true}
  const data = {...world, upNext:[event], inbox:[row]}
  assert.ok(!inboxFor(data,emptySocial(),lucia).some(item => item.id === row.id))
  const groups = data.groups.map(group => group.id === privateGroup.id ? {...group,memberUids:[...group.memberUids,lucia.uid]} : group)
  assert.ok(inboxFor({...data,groups},emptySocial(),lucia).some(item => item.id === row.id))
})

test('future, expired and displaced banner records remain manageable while Feed has at most three', () => {
  const state = emptySocial()
  const future = {...world.banners[0], id:'future',startsAt:new Date(DEMO_NOW+1000).toISOString()}
  const scheduled = administer(world,state,ana,{kind:'save_banner',create:true,banner:future},'future')
  assert.ok(scheduled.ok)
  const remove = administer(world,scheduled.state,ana,{kind:'remove_banner',id:'b2'},'take-down')
  assert.ok(remove.ok)
  assert.ok(bannerInventory(world.banners,remove.state).some(b => b.id === future.id))
  assert.ok(bannerInventory(world.banners,remove.state).some(b => b.id === 'b2'))
  assert.ok(!bannersFor(world.banners,remove.state,world).some(b => b.id === 'b2'))
  assert.equal(bannersFor(world.banners,remove.state,world).length,2)
  const expired = {...future, startsAt:new Date(DEMO_NOW-2000).toISOString(),endsAt:new Date(DEMO_NOW-1000).toISOString()}
  const edit = administer(world,remove.state,ana,{kind:'save_banner',create:false,banner:expired},'expire')
  assert.ok(edit.ok)
  assert.ok(bannerInventory(world.banners,edit.state).some(b => b.id === expired.id))
  assert.ok(!bannersFor(world.banners,edit.state,world).some(b => b.id === expired.id))
  assert.ok(administer(world,edit.state,ana,{kind:'remove_banner',id:expired.id},'remove-expired').ok)
  const displaced = {...state, banners:[{...world.banners[1],id:'promotion'}]}
  assert.equal(bannerInventory(world.banners,displaced).length,4)
  assert.equal(bannersFor(world.banners,displaced,world).length,3)
})

test('social totals combine per-person changes and honor a poll’s exact end instant', () => {
  const post = {id:'x',reactionCounts:{heart:2}}
  const seed = {one:{x:['heart']}}
  assert.deepEqual(sharedReactionCounts(post,seed,{one:{x:[]},two:{x:['heart','🚀']}}),{heart:2,'🚀':1})
  const poll = {...world.posts[0], poll:{options:[{label:'A',votes:0},{label:'B',votes:0}],endsAt:new Date(DEMO_NOW+1).toISOString(),endsLabel:'Closing'}}
  const one = castPollVote({},poll,'one',0)
  const two = castPollVote(one,poll,'two',1)
  const percents = (votes:typeof two) => pollPercentages(poll.poll.options,Object.values(votes).map(v=>v[poll.id]))
  assert.deepEqual(percents(two),[50,50])
  assert.deepEqual(percents(castPollVote(two,poll,'one',1)),[0,100])
  assert.equal(castPollVote(two,poll,'one',1,DEMO_NOW+1),two)
  assert.equal(castPollVote(two,poll,'one',2),two)
})

test('Vault and Secret Santa share postal, region and courier phone checks at save time', () => {
  const address = {...shippingDraft(),country:'US',name:'Demo Recipient',addressLines:'Demo St',number:'7',city:'New York',region:'NY',postalCode:'10001-1234',phone:'+1 (212) 555-0124'}
  for (const save of [saveShipping,saveSantaShipping]) {
    assert.ok(save(world,emptySocial(),lucia,address).ok)
    for (const patch of [{postalCode:'abc'},{postalCode:'1234'},{region:' '},{phone:'x2'},{phone:'x2125550124'}]) {
      assert.equal(save(world,emptySocial(),lucia,{...address,...patch}).ok,false)
    }
  }
  assert.deepEqual(validateShipping({...address,country:'CA',postalCode:'K1A 0B1',region:'ON'}).errors,{})
  assert.deepEqual(validateShipping({...address,country:'HK',postalCode:'',region:''}).errors,{})
})
